-- Davet bağlantıları (?ref=ad): her davet kodu için kaç cihaz geldi, kaçı AI'a soru sordu, alarm kurdu, giriş yaptı.
-- Kaynak: events.props->>'ref' (uygulama ilk gelişte saklar, her olaya ekler). Yalnızca yönetici.
create or replace function public.admin_refs(days int default 60)
returns table (ref text, devices bigint, ai_users bigint, ai_asks bigint, alert_users bigint, logins bigint, first_at timestamptz, last_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  return query
    with e as (select aid, user_id, name, at, props->>'ref' as r from public.events
               where props ? 'ref' and at > now() - make_interval(days => greatest(1, least(days, 365))))
    select e.r, count(distinct e.aid), count(distinct e.aid) filter (where e.name = 'ai_ask'), count(*) filter (where e.name = 'ai_ask'),
           count(distinct e.aid) filter (where e.name = 'alert_add'), count(distinct coalesce(e.user_id::text, null)), min(e.at), max(e.at)
    from e group by e.r order by max(e.at) desc;
end $$;
revoke all on function public.admin_refs(int) from public, anon;
grant execute on function public.admin_refs(int) to authenticated;
