-- Gogili şema v3: ölçek hazırlığı (schema.sql ve schema_v2.sql'den sonra çalıştırılır; tekrar çalıştırılabilir)
-- 1) ai_log indeksleri  2) yönetici sorguları tek geçişte  3) AI hız sınırı (kullanıcı başına dakikalık)

-- 1) İndeksler: kullanıcı başına son kayıtlar ve tarih aralığı sorguları
create index if not exists ai_log_user_at on public.ai_log (user_id, at desc);
create index if not exists ai_log_at on public.ai_log (at);

-- 2a) Yönetici: kullanıcı listesi. İmza v2 ile aynı; ai_log her kullanıcı için ayrı ayrı değil, bir kez toplanır.
create or replace function public.admin_users()
returns table (id uuid, email text, provider text, created_at timestamptz, last_sign_in_at timestamptz,
               plan text, pro_until timestamptz, ai_used int, ai_day_used int, ai_30d bigint, tokens_30d bigint,
               interested boolean, is_admin boolean, note text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  return query
    with l as (
      select x.user_id, count(*)::bigint as n, coalesce(sum(coalesce(x.tokens_in,0) + coalesce(x.tokens_out,0)), 0)::bigint as tk
      from public.ai_log x where x.at > now() - interval '30 days' group by x.user_id)
    select u.id, u.email::text, coalesce(u.raw_app_meta_data->>'provider', 'email'), u.created_at, u.last_sign_in_at,
           p.plan, p.pro_until, p.ai_used, case when p.ai_day = current_date then p.ai_day_used else 0 end,
           coalesce(l.n, 0)::bigint, coalesce(l.tk, 0)::bigint,
           (i.user_id is not null), p.is_admin, p.note
    from auth.users u
      left join public.profiles p on p.id = u.id
      left join l on l.user_id = u.id
      left join public.pro_interest i on i.user_id = u.id
    order by u.created_at desc;
end $$;

-- 2b) Yönetici: günlük özet. Önce son 30 günlük aralık süzülür (indeks kullanılır), sonra günlere gruplanır.
create or replace function public.admin_daily()
returns table (day date, signups bigint, ai_queries bigint, ai_users bigint, tokens bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  return query
    with d as (select generate_series(current_date - 29, current_date, interval '1 day')::date as day),
         s as (select u.created_at::date as day, count(*)::bigint as n from auth.users u
               where u.created_at >= (current_date - 29)::timestamptz group by 1),
         a as (select x.at::date as day, count(*)::bigint as q, count(distinct x.user_id)::bigint as us,
                      coalesce(sum(coalesce(x.tokens_in,0) + coalesce(x.tokens_out,0)), 0)::bigint as tk
               from public.ai_log x where x.at >= (current_date - 29)::timestamptz group by 1)
    select d.day, coalesce(s.n, 0), coalesce(a.q, 0), coalesce(a.us, 0), coalesce(a.tk, 0)
    from d left join s on s.day = d.day left join a on a.day = d.day
    order by d.day;
end $$;

-- 3) AI hız sınırı: kullanıcı başına 1 dakikalık pencere. Yalnızca sunucu (service_role) çağırır.
--    Ortak OpenRouter anahtarını tek kullanıcının art arda istekleriyle tüketmesini önler.
alter table public.profiles add column if not exists ai_win timestamptz;
alter table public.profiles add column if not exists ai_win_n int not null default 0;

create or replace function public.ai_rate(uid uuid, per_min int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  update public.profiles set
    ai_win_n = case when ai_win is null or ai_win < now() - interval '1 minute' then 1 else ai_win_n + 1 end,
    ai_win   = case when ai_win is null or ai_win < now() - interval '1 minute' then now() else ai_win end
  where id = uid
  returning ai_win_n <= per_min into ok;
  return coalesce(ok, false);
end $$;
revoke all on function public.ai_rate(uuid, int) from public, anon, authenticated;
grant execute on function public.ai_rate(uuid, int) to service_role;
