-- Gogili veritabanı şeması. Supabase → SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- Tekrar çalıştırmak güvenlidir (if not exists / or replace).

-- 1) Kullanıcı profili: plan ve AI kullanım sayaçları. Kullanıcı kendi satırını OKUYABİLİR ama DEĞİŞTİREMEZ
--    (plan/kota yalnızca sunucu fonksiyonu ve sen panelden değiştirirsin).
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free','pro')),
  ai_used int not null default 0,          -- toplam (ücretsiz hak bununla sayılır)
  ai_day date,
  ai_day_used int not null default 0,      -- günlük (pro sınırı bununla sayılır)
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profil: kendi satırını oku" on public.profiles;
create policy "profil: kendi satırını oku" on public.profiles for select using (auth.uid() = id);

-- 2) Kullanıcının ekran durumu (ayarlar, göstergeler, çizimler) — cihazlar arası senkron.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;
drop policy if exists "durum: kendi satırı" on public.user_state;
create policy "durum: kendi satırı" on public.user_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3) AI kullanım kaydı (maliyet takibi). Kullanıcılara kapalı; yalnızca sunucu yazar.
create table if not exists public.ai_log (
  id bigserial primary key,
  user_id uuid references auth.users on delete cascade,
  at timestamptz not null default now(),
  model text, tokens_in int, tokens_out int
);
alter table public.ai_log enable row level security;

-- 4) Yeni kayıt olan herkese otomatik profil.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- 5) AI hakkı düş (atomik). Hak yoksa ok=false döner. Yalnızca sunucu (service_role) çağırabilir.
create or replace function public.ai_take(uid uuid, free_limit int, pro_daily int) returns json
language plpgsql security definer set search_path = '' as $$
declare p public.profiles;
begin
  update public.profiles set ai_day = current_date, ai_day_used = 0 where id = uid and ai_day is distinct from current_date;
  update public.profiles set ai_used = ai_used + 1, ai_day_used = ai_day_used + 1
    where id = uid and ((plan = 'free' and ai_used < free_limit) or (plan = 'pro' and ai_day_used < pro_daily))
    returning * into p;
  if not found then
    select * into p from public.profiles where id = uid;
    return json_build_object('ok', false, 'plan', coalesce(p.plan, 'free'), 'remaining', 0);
  end if;
  return json_build_object('ok', true, 'plan', p.plan,
    'remaining', case when p.plan = 'free' then free_limit - p.ai_used else pro_daily - p.ai_day_used end);
end $$;

-- 6) Model hata verirse hakkı geri ver.
create or replace function public.ai_refund(uid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set ai_used = greatest(0, ai_used - 1), ai_day_used = greatest(0, ai_day_used - 1) where id = uid;
$$;

revoke all on function public.ai_take(uuid, int, int) from public, anon, authenticated;
revoke all on function public.ai_refund(uuid) from public, anon, authenticated;
grant execute on function public.ai_take(uuid, int, int) to service_role;
grant execute on function public.ai_refund(uuid) to service_role;

-- Bir kullanıcıyı Pro yapmak için (ödeme sistemi gelene kadar elle):
-- update public.profiles set plan = 'pro' where email = 'ornek@mail.com';
