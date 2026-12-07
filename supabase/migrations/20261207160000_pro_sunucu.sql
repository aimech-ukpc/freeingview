-- Pro sunucu özellikleri (bkz. docs/sunucu-mimarisi.md): 7/24 akış alarmları, tarayıcı, günlük brifing.
-- Ekleme/etkinleştirme yalnızca Pro'ya açık (RLS). Okuma/silme kendi satırları için her zaman açık.
-- İş sunucusu service_role ile çalışır; kuralları pro_rules() ile Pro süzgecinden geçirerek okur.

-- 1) Yetki: tek yerden
create or replace function public.is_pro(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = uid and p.plan = 'pro' and (p.pro_until is null or p.pro_until > now()));
$$;
revoke all on function public.is_pro(uuid) from public;
grant execute on function public.is_pro(uuid) to authenticated, service_role;

-- 2) Akış alarmları
create table if not exists public.flow_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ex text not null check (ex in ('binancef', 'bybitl')),
  sym text not null check (sym ~ '^[A-Z0-9]{2,30}$'),
  kind text not null check (kind in ('liq', 'liq_sum', 'move', 'funding', 'oi', 'oi_regime')),
  params jsonb not null default '{}'::jsonb check (jsonb_typeof(params) = 'object' and pg_column_size(params) < 2000),
  rep boolean not null default true,
  cool_min int not null default 30 check (cool_min between 1 and 1440),
  note text check (char_length(note) <= 120),
  active boolean not null default true,
  fired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists flow_alerts_live on public.flow_alerts (ex, sym) where active;
create index if not exists flow_alerts_user on public.flow_alerts (user_id);
alter table public.flow_alerts enable row level security;
drop policy if exists "akış: oku" on public.flow_alerts;
drop policy if exists "akış: sil" on public.flow_alerts;
drop policy if exists "akış: ekle (Pro)" on public.flow_alerts;
drop policy if exists "akış: güncelle" on public.flow_alerts;
create policy "akış: oku" on public.flow_alerts for select using (auth.uid() = user_id);
create policy "akış: sil" on public.flow_alerts for delete using (auth.uid() = user_id);
create policy "akış: ekle (Pro)" on public.flow_alerts for insert with check (auth.uid() = user_id and public.is_pro());
-- güncelleme: Pro değilse yalnızca pasifleştirebilir
create policy "akış: güncelle" on public.flow_alerts for update using (auth.uid() = user_id) with check (auth.uid() = user_id and (public.is_pro() or not active));

create table if not exists public.flow_log (
  id bigserial primary key,
  alert_id uuid references public.flow_alerts on delete set null,
  user_id uuid references auth.users on delete cascade,
  at timestamptz not null default now(),
  ex text, sym text, kind text,
  detail jsonb,             -- ör. {"usd": 412000, "side": "long", "px": 68120}
  sent int not null default 0
);
create index if not exists flow_log_user_at on public.flow_log (user_id, at desc);
alter table public.flow_log enable row level security;
drop policy if exists "akış kaydı: oku" on public.flow_log;
create policy "akış kaydı: oku" on public.flow_log for select using (auth.uid() = user_id);

-- 3) Tarayıcı
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  ex text not null default 'binancef' check (ex in ('binancef', 'binance', 'bybitl', 'bybit')),
  tf text not null default '15m' check (tf in ('5m', '15m', '1h', '4h', '1d')),
  cond jsonb not null check (jsonb_typeof(cond->'when') = 'array' and jsonb_array_length(cond->'when') between 1 and 5 and pg_column_size(cond) < 4000),
  notify boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists scans_live on public.scans (ex, tf) where active;
alter table public.scans enable row level security;
drop policy if exists "tarama: oku" on public.scans;
drop policy if exists "tarama: sil" on public.scans;
drop policy if exists "tarama: ekle (Pro)" on public.scans;
drop policy if exists "tarama: güncelle" on public.scans;
create policy "tarama: oku" on public.scans for select using (auth.uid() = user_id);
create policy "tarama: sil" on public.scans for delete using (auth.uid() = user_id);
create policy "tarama: ekle (Pro)" on public.scans for insert with check (auth.uid() = user_id and public.is_pro());
create policy "tarama: güncelle" on public.scans for update using (auth.uid() = user_id) with check (auth.uid() = user_id and (public.is_pro() or not active));

create table if not exists public.scan_hits (
  id bigserial primary key,
  scan_id uuid not null references public.scans on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  sym text not null,
  bar_time timestamptz not null,       -- koşulun sağlandığı (kapanmış) mum
  px numeric,
  at timestamptz not null default now(),
  unique (scan_id, sym, bar_time)      -- aynı mum için bir kez
);
create index if not exists scan_hits_user_at on public.scan_hits (user_id, at desc);
alter table public.scan_hits enable row level security;
drop policy if exists "tarama sonucu: oku" on public.scan_hits;
create policy "tarama sonucu: oku" on public.scan_hits for select using (auth.uid() = user_id);

-- 4) Günlük brifing
create table if not exists public.brief_prefs (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  hour_tr int not null default 8 check (hour_tr between 0 and 23),   -- Türkiye saati
  syms jsonb not null default '[]'::jsonb check (jsonb_typeof(syms) = 'array' and jsonb_array_length(syms) <= 10),
  ex text not null default 'binancef' check (ex in ('binancef', 'binance', 'bybitl', 'bybit')),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.brief_prefs enable row level security;
drop policy if exists "brifing ayarı: oku" on public.brief_prefs;
drop policy if exists "brifing ayarı: sil" on public.brief_prefs;
drop policy if exists "brifing ayarı: yaz (Pro)" on public.brief_prefs;
drop policy if exists "brifing ayarı: güncelle" on public.brief_prefs;
create policy "brifing ayarı: oku" on public.brief_prefs for select using (auth.uid() = user_id);
create policy "brifing ayarı: sil" on public.brief_prefs for delete using (auth.uid() = user_id);
create policy "brifing ayarı: yaz (Pro)" on public.brief_prefs for insert with check (auth.uid() = user_id and public.is_pro());
create policy "brifing ayarı: güncelle" on public.brief_prefs for update using (auth.uid() = user_id) with check (auth.uid() = user_id and (public.is_pro() or not active));

create table if not exists public.briefs (
  id bigserial primary key,
  user_id uuid not null references auth.users on delete cascade,
  at timestamptz not null default now(),
  body text not null check (char_length(body) <= 4000),
  data jsonb,               -- hesaplanan ölçümler (modelin gördüğü)
  model text
);
create index if not exists briefs_user_at on public.briefs (user_id, at desc);
alter table public.briefs enable row level security;
drop policy if exists "brifing: oku" on public.briefs;
create policy "brifing: oku" on public.briefs for select using (auth.uid() = user_id);

-- 5) Sunucunun okuduğu Pro kurallar (yalnızca service_role)
create or replace function public.pro_rules() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'flow', coalesce((select jsonb_agg(to_jsonb(f) - 'note' - 'created_at' - 'updated_at') from public.flow_alerts f where f.active and public.is_pro(f.user_id)), '[]'::jsonb),
    'scans', coalesce((select jsonb_agg(to_jsonb(s) - 'created_at') from public.scans s where s.active and public.is_pro(s.user_id)), '[]'::jsonb),
    'briefs', coalesce((select jsonb_agg(to_jsonb(b)) from public.brief_prefs b where b.active and public.is_pro(b.user_id)), '[]'::jsonb),
    'at', now());
$$;
revoke all on function public.pro_rules() from public, anon, authenticated;
grant execute on function public.pro_rules() to service_role;

-- Tetiklenen akış alarmı: önce hak talebi (bekleme süresi dolduysa fired_at güncellenir, tek seferlikse pasifleşir, kayıt açılır) → kayıt id'si.
-- Bekleme dolmadıysa null: sunucu push göndermez. Push sonrası flow_sent ile gönderim sayısı yazılır. İki sunucu aynı anda çalışsa da tek bildirim gider.
create or replace function public.flow_fire(p_id uuid, p_detail jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare a public.flow_alerts; lid bigint;
begin
  update public.flow_alerts set fired_at = now(), updated_at = now(), active = case when rep then active else false end
    where id = p_id and active and (fired_at is null or fired_at < now() - make_interval(mins => cool_min))
    returning * into a;
  if a.id is null then return null; end if;
  insert into public.flow_log (alert_id, user_id, ex, sym, kind, detail) values (a.id, a.user_id, a.ex, a.sym, a.kind, p_detail) returning id into lid;
  return lid;
end $$;
create or replace function public.flow_sent(p_log bigint, p_sent int) returns void
language sql security definer set search_path = '' as $$ update public.flow_log set sent = p_sent where id = p_log; $$;
revoke all on function public.flow_fire(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.flow_sent(bigint, int) from public, anon, authenticated;
grant execute on function public.flow_fire(uuid, jsonb) to service_role;
grant execute on function public.flow_sent(bigint, int) to service_role;
