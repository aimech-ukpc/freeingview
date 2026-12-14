-- Gogili şema v2: yönetim paneli, aylık Pro (bitiş tarihli), Pro ilgisi, hesap silme.
-- Supabase → SQL Editor → New query → tamamını yapıştır → Run. Tekrar çalıştırmak güvenlidir.
-- ÖNCE schema.sql çalışmış olmalı (zaten çalıştı).

-- 1) Profile yeni alanlar
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists pro_until timestamptz;          -- aylık Pro: bu tarihe kadar
alter table public.profiles add column if not exists note text;                      -- yönetici notu

-- 2) Yönetici mi? (RLS içinde kendi tablosuna takılmasın diye security definer)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- 3) Pro ilgisi: ödeme gelmeden önce talebi ölçmek için
create table if not exists public.pro_interest (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.pro_interest enable row level security;
drop policy if exists "ilgi: kendi satırı" on public.pro_interest;
create policy "ilgi: kendi satırı" on public.pro_interest for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4) AI hakkı: süresi dolan Pro otomatik ücretsize döner
create or replace function public.ai_take(uid uuid, free_limit int, pro_daily int) returns json
language plpgsql security definer set search_path = '' as $$
declare p public.profiles;
begin
  update public.profiles set plan = 'free' where id = uid and plan = 'pro' and pro_until is not null and pro_until < now();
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
revoke all on function public.ai_take(uuid, int, int) from public, anon, authenticated;
grant execute on function public.ai_take(uuid, int, int) to service_role;

-- 5) Kullanıcı: kendi hesabını siler (KVKK). Tüm tablolar auth.users'a cascade bağlı.
create or replace function public.delete_me() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'giriş yok'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;

-- 6) Yönetici: kullanıcı listesi
create or replace function public.admin_users()
returns table (id uuid, email text, provider text, created_at timestamptz, last_sign_in_at timestamptz,
               plan text, pro_until timestamptz, ai_used int, ai_day_used int, ai_30d bigint, tokens_30d bigint,
               interested boolean, is_admin boolean, note text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  return query
    select u.id, u.email::text, coalesce(u.raw_app_meta_data->>'provider', 'email'), u.created_at, u.last_sign_in_at,
           p.plan, p.pro_until, p.ai_used, case when p.ai_day = current_date then p.ai_day_used else 0 end,
           (select count(*) from public.ai_log l where l.user_id = u.id and l.at > now() - interval '30 days'),
           (select coalesce(sum(coalesce(l.tokens_in,0) + coalesce(l.tokens_out,0)), 0) from public.ai_log l where l.user_id = u.id and l.at > now() - interval '30 days'),
           exists(select 1 from public.pro_interest i where i.user_id = u.id), p.is_admin, p.note
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end $$;

-- 7) Yönetici: günlük özet (son 30 gün)
create or replace function public.admin_daily()
returns table (day date, signups bigint, ai_queries bigint, ai_users bigint, tokens bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  return query
    with d as (select generate_series(current_date - 29, current_date, interval '1 day')::date as day)
    select d.day,
      (select count(*) from auth.users u where u.created_at::date = d.day),
      (select count(*) from public.ai_log l where l.at::date = d.day),
      (select count(distinct l.user_id) from public.ai_log l where l.at::date = d.day),
      (select coalesce(sum(coalesce(l.tokens_in,0) + coalesce(l.tokens_out,0)), 0) from public.ai_log l where l.at::date = d.day)
    from d order by d.day;
end $$;

-- 8) Yönetici: plan değiştir. days > 0 → Pro'yu (varsa bitişten, yoksa bugünden) o kadar gün uzatır; days = 0 → ücretsize al.
create or replace function public.admin_set_plan(target uuid, days int, reset_ai boolean default false, new_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  if days > 0 then
    update public.profiles set plan = 'pro',
      pro_until = greatest(coalesce(pro_until, now()), now()) + make_interval(days => days)
      where id = target;
  elsif days = 0 then
    update public.profiles set plan = 'free', pro_until = null where id = target;
  end if;
  if reset_ai then update public.profiles set ai_used = 0, ai_day_used = 0 where id = target; end if;
  if new_note is not null then update public.profiles set note = nullif(new_note, '') where id = target; end if;
end $$;

revoke all on function public.admin_users() from public, anon;
revoke all on function public.admin_daily() from public, anon;
revoke all on function public.admin_set_plan(uuid, int, boolean, text) from public, anon;
grant execute on function public.admin_users() to authenticated;
grant execute on function public.admin_daily() to authenticated;
grant execute on function public.admin_set_plan(uuid, int, boolean, text) to authenticated;
-- (fonksiyonlar içeride is_admin() kontrol eder; yönetici olmayan çağırırsa "yetki yok" hatası alır)

-- 9) KENDİNİ YÖNETİCİ YAP — e-postanı yazıp bu satırı ayrıca çalıştır:
-- update public.profiles set is_admin = true where email = 'SENIN@EPOSTAN.com';
