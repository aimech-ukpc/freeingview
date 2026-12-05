-- Alarmlar (aşama 2: sunucu fiyat alarmları)
-- alerts: kullanıcının fiyat alarmları (sunucu dakikada bir kontrol eder)
-- push_subs: Web Push abonelikleri (cihaz başına)
-- alert_log: tetiklenen alarmların kaydı
-- app_kv: sunucu iç verisi (VAPID anahtarı, son çalışma zamanı); yalnızca service_role erişir
-- Zamanlayıcı: pg_cron her dakika alerts-run fonksiyonunu çağırır (pg_net)

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ex text not null check (ex in ('binance', 'binancef', 'bybit', 'bybitl')),
  sym text not null check (sym ~ '^[A-Z0-9]{2,30}$'),
  cond text not null check (cond in ('above', 'below')),
  price numeric not null check (price > 0),
  rep boolean not null default false,                       -- true: tekrarlı (bekleme süresiyle), false: tek sefer
  cool_min int not null default 15 check (cool_min between 1 and 1440),
  note text check (char_length(note) <= 120),
  active boolean not null default true,
  last_px numeric,                                          -- son görülen fiyat (kesişim tespiti için)
  fired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists alerts_live on public.alerts (ex, sym) where active;
create index if not exists alerts_user on public.alerts (user_id);
alter table public.alerts enable row level security;
drop policy if exists "alarm: kendi satırları" on public.alerts;
create policy "alarm: kendi satırları" on public.alerts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Etkin alarm sınırı: ücretsiz 3, Pro 50
create or replace function public.alerts_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int; lim int;
begin
  if not new.active then return new; end if;
  if tg_op = 'UPDATE' and old.active then return new; end if;
  select case when p.plan = 'pro' and (p.pro_until is null or p.pro_until > now()) then 50 else 3 end into lim
    from public.profiles p where p.id = new.user_id;
  select count(*) into n from public.alerts a where a.user_id = new.user_id and a.active and a.id <> new.id;
  if n >= coalesce(lim, 3) then raise exception 'alarm sınırı: en fazla % etkin alarm', coalesce(lim, 3) using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists alerts_limit on public.alerts;
create trigger alerts_limit before insert or update of active on public.alerts for each row execute function public.alerts_limit();

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user on public.push_subs (user_id);
alter table public.push_subs enable row level security;
drop policy if exists "push: kendi satırları" on public.push_subs;
create policy "push: kendi satırları" on public.push_subs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.alert_log (
  id bigserial primary key,
  alert_id uuid references public.alerts on delete set null,
  user_id uuid references auth.users on delete cascade,
  at timestamptz not null default now(),
  sym text, price numeric, px numeric,
  sent int not null default 0,      -- başarılı push sayısı
  mail boolean not null default false
);
create index if not exists alert_log_user_at on public.alert_log (user_id, at desc);
alter table public.alert_log enable row level security;
drop policy if exists "alarm kaydı: kendi satırları" on public.alert_log;
create policy "alarm kaydı: kendi satırları" on public.alert_log for select using (auth.uid() = user_id);

create table if not exists public.app_kv (
  k text primary key,
  v jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_kv enable row level security;   -- politika yok: yalnızca service_role

-- Toplu güncelleme: [{id, px, hit}] → last_px; hit ise fired_at ve (tek seferlikse) pasif
create or replace function public.alerts_apply(rows jsonb) returns void
language sql security definer set search_path = '' as $$
  update public.alerts a set
    last_px  = (r->>'px')::numeric,
    fired_at = case when (r->>'hit')::boolean then now() else a.fired_at end,
    active   = case when (r->>'hit')::boolean and not a.rep then false else a.active end,
    updated_at = case when (r->>'hit')::boolean then now() else a.updated_at end
  from jsonb_array_elements(rows) r
  where a.id = (r->>'id')::uuid;
$$;
revoke all on function public.alerts_apply(jsonb) from public, anon, authenticated;
grant execute on function public.alerts_apply(jsonb) to service_role;

-- Çalışma kilidi: son çalışmadan bu yana en az `gap_sec` geçtiyse true döner ve zamanı günceller (aynı anda iki çalışmayı önler)
create or replace function public.alerts_lock(gap_sec int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  insert into public.app_kv (k, v, updated_at) values ('alerts_run', '{}'::jsonb, now() - interval '1 day') on conflict (k) do nothing;
  update public.app_kv set updated_at = now() where k = 'alerts_run' and updated_at < now() - make_interval(secs => gap_sec) returning true into ok;
  return coalesce(ok, false);
end $$;
revoke all on function public.alerts_lock(int) from public, anon, authenticated;
grant execute on function public.alerts_lock(int) to service_role;

-- Zamanlayıcı (Supabase'te pg_cron ve pg_net hazır gelir)
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'tfa-alerts';
select cron.schedule('tfa-alerts', '* * * * *', $cron$
  select net.http_post(
    url := 'https://txzokjwyouzwyomntxse.supabase.co/functions/v1/alerts-run',
    body := '{"cron":true}'::jsonb,
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 25000);
$cron$);
