-- Yeni üyelere ilk ay Pro hediye (kart istenmez).
-- Hesap ilk kez açılırken 30 gün Pro verilir; süre bitince ücretsiz plana düşer, hiçbir ücret alınmaz.
-- Hediye e-posta (Google hesabı) başına bir kez: hesap silinip aynı e-postayla yeniden açılsa da tekrar verilmez.
-- trial_claims e-postanın kendisini değil, yalnızca tek yönlü özetini (sha256) tutar.
-- Mevcut üyelere dokunmaz: yalnızca bu dosya uygulandıktan sonra açılan hesaplar hediye alır.

alter table public.profiles add column if not exists pro_trial boolean not null default false;

create table if not exists public.trial_claims (
  email_hash text primary key,
  at timestamptz not null default now()
);
alter table public.trial_claims enable row level security;   -- politika yok: yalnızca aşağıdaki fonksiyon yazar
revoke all on public.trial_claims from anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  -- Hediye: bir hata olursa kaydı asla engellemez, yalnızca hediye verilmez.
  begin
    if coalesce(new.email, '') <> '' then
      insert into public.trial_claims (email_hash)
        values (encode(sha256(convert_to(lower(trim(new.email)), 'UTF8')), 'hex'))
        on conflict do nothing;
      if found then
        update public.profiles set plan = 'pro', pro_trial = true, pro_until = now() + interval '30 days'
          where id = new.id and plan = 'free';
      end if;
    end if;
  exception when others then null;
  end;
  return new;
end $$;

-- AI hakkı: hediye Pro'da günlük sınır trial_daily. Süresi biten Pro ücretsize düşer ve
-- ücretsiz 5 soru baştan başlar (Pro'dayken sorulanlar ücretsiz hakkı yemesin).
create or replace function public.ai_take(uid uuid, free_limit integer, pro_daily integer, trial_daily integer)
returns json language plpgsql security definer set search_path = '' as $$
declare p public.profiles; lim int;
begin
  update public.profiles set plan = 'free', pro_trial = false, ai_used = 0
    where id = uid and plan = 'pro' and pro_until is not null and pro_until < now();
  update public.profiles set ai_day = current_date, ai_day_used = 0 where id = uid and ai_day is distinct from current_date;
  update public.profiles set ai_used = ai_used + 1, ai_day_used = ai_day_used + 1
    where id = uid and ((plan = 'free' and ai_used < free_limit)
      or (plan = 'pro' and ai_day_used < case when pro_trial then trial_daily else pro_daily end))
    returning * into p;
  if not found then
    select * into p from public.profiles where id = uid;
    return json_build_object('ok', false, 'plan', coalesce(p.plan, 'free'), 'trial', coalesce(p.pro_trial, false), 'remaining', 0);
  end if;
  lim := case when p.pro_trial then trial_daily else pro_daily end;
  return json_build_object('ok', true, 'plan', p.plan, 'trial', p.pro_trial,
    'remaining', case when p.plan = 'free' then free_limit - p.ai_used else lim - p.ai_day_used end);
end $$;
revoke all on function public.ai_take(uuid, int, int, int) from public, anon, authenticated;
grant execute on function public.ai_take(uuid, int, int, int) to service_role;

-- Eski çağrı (3 değer) yeni fonksiyona yönlenir: dağıtım sırasında eski Edge Function da çalışır.
create or replace function public.ai_take(uid uuid, free_limit integer, pro_daily integer)
returns json language sql security definer set search_path = '' as $$
  select public.ai_take(uid, free_limit, pro_daily, pro_daily);
$$;
revoke all on function public.ai_take(uuid, int, int) from public, anon, authenticated;
grant execute on function public.ai_take(uuid, int, int) to service_role;

-- Yönetici Pro verirse tam Pro olur (hediye sınırı kalkar); ücretsize alırsa hediye işareti de silinir.
create or replace function public.admin_set_plan(target uuid, days integer, reset_ai boolean default false, new_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  if days > 0 then
    update public.profiles set plan = 'pro', pro_trial = false,
      pro_until = greatest(coalesce(pro_until, now()), now()) + make_interval(days => days)
      where id = target;
  elsif days = 0 then
    update public.profiles set plan = 'free', pro_trial = false, pro_until = null where id = target;
  end if;
  if reset_ai then update public.profiles set ai_used = 0, ai_day_used = 0 where id = target; end if;
  if new_note is not null then update public.profiles set note = nullif(new_note, '') where id = target; end if;
end $$;
