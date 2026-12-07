-- Ürün ölçümü (aktivasyon, tutunma, dönüşüm). Üçüncü taraf yok, kişisel veri yok:
-- cihaz başına rastgele anonim kimlik (tarayıcıda üretilir), girişliyse kullanıcı id'si. IP, e-posta, içerik tutulmaz.
-- Yazma yalnızca track_event ile (ad listesi, boyut ve genel hız sınırı). Okuma yalnızca yönetici: admin_metrics. 180 gün sonra silinir.

create table if not exists public.events (
  id bigserial primary key,
  at timestamptz not null default now(),
  aid uuid not null,                                   -- anonim cihaz kimliği
  user_id uuid references auth.users on delete set null,
  name text not null,
  props jsonb
);
create index if not exists events_at on public.events (at);
create index if not exists events_aid_at on public.events (aid, at);
create index if not exists events_name_at on public.events (name, at);
alter table public.events enable row level security;   -- politika yok: doğrudan erişim kapalı

create or replace function public.track_event(p_aid uuid, p_name text, p_props jsonb default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_aid is null or p_name not in ('open', 'ai_ask', 'ai_draw', 'alert_add', 'login', 'onb_step', 'onb_done', 'onb_skip', 'mode', 'pro_interest', 'share') then return false; end if;
  if p_props is not null and (jsonb_typeof(p_props) <> 'object' or pg_column_size(p_props) > 500) then p_props := null; end if;
  if (select count(*) from public.events where at > now() - interval '1 minute') >= 3000 then return false; end if;
  -- 'open' cihaz başına günde bir kez
  if p_name = 'open' and exists (select 1 from public.events where aid = p_aid and name = 'open' and at >= date_trunc('day', now())) then return true; end if;
  insert into public.events (aid, user_id, name, props) values (p_aid, auth.uid(), p_name, p_props);
  return true;
end $$;
revoke all on function public.track_event(uuid, text, jsonb) from public;
grant execute on function public.track_event(uuid, text, jsonb) to anon, authenticated;

-- Yönetici özeti: son `days` günün yeni cihaz kohortları (Türkiye günü), aktivasyon, ertesi gün ve 2. hafta tutunma, girişe dönüşüm; günlük aktif.
create or replace function public.admin_metrics(days int default 28) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d int := greatest(7, least(days, 90)); res jsonb;
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  with first as (
    select aid, min(at) as t0, (min(at) at time zone 'Europe/Istanbul')::date as day from public.events where name = 'open' group by aid
  ), coh as (
    select f.day, f.aid, f.t0,
      exists (select 1 from public.events e where e.aid = f.aid and e.name in ('ai_ask', 'ai_draw', 'alert_add') and e.at < f.t0 + interval '24 hours') as act,
      exists (select 1 from public.events e where e.aid = f.aid and e.name = 'open' and (e.at at time zone 'Europe/Istanbul')::date = f.day + 1) as d1,
      exists (select 1 from public.events e where e.aid = f.aid and e.name = 'open' and (e.at at time zone 'Europe/Istanbul')::date between f.day + 7 and f.day + 13) as w2,
      exists (select 1 from public.events e where e.aid = f.aid and e.user_id is not null) as login
    from first f where f.day > (now() at time zone 'Europe/Istanbul')::date - d
  ), daily as (
    select (at at time zone 'Europe/Istanbul')::date as day, count(distinct aid) as dau,
      count(*) filter (where name = 'ai_ask') as ai, count(*) filter (where name = 'alert_add') as alerts
    from public.events where at > now() - make_interval(days => d) group by 1
  )
  select jsonb_build_object(
    'cohorts', coalesce((select jsonb_agg(x order by x.day) from (
        select day, count(*) as new, count(*) filter (where act) as act, count(*) filter (where d1) as d1,
               count(*) filter (where w2) as w2, count(*) filter (where login) as login,
               (day + 1 <= (now() at time zone 'Europe/Istanbul')::date) as d1_ready, (day + 13 <= (now() at time zone 'Europe/Istanbul')::date) as w2_ready
        from coh group by day) x), '[]'::jsonb),
    'daily', coalesce((select jsonb_agg(y order by y.day) from daily y), '[]'::jsonb),
    'onb', (select jsonb_build_object('shown', count(distinct aid) filter (where name = 'onb_step'), 'done', count(distinct aid) filter (where name = 'onb_done'), 'skip', count(distinct aid) filter (where name = 'onb_skip'))
            from public.events where at > now() - make_interval(days => d)),
    'modes', (select jsonb_object_agg(m, n) from (select props->>'m' as m, count(*) as n from public.events where name = 'mode' and at > now() - make_interval(days => d) group by 1) z),
    'pro', (select count(*) from public.profiles p where p.plan = 'pro' and (p.pro_until is null or p.pro_until > now()))
  ) into res;
  return res;
end $$;
revoke all on function public.admin_metrics(int) from public, anon;
grant execute on function public.admin_metrics(int) to authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tfa-events-clean';
    perform cron.schedule('tfa-events-clean', '27 3 * * *', $c$delete from public.events where at < now() - interval '180 days'$c$);
  end if;
end $$;
