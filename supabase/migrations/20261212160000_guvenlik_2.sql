-- Güvenlik 2 (12 Ara 2026)
-- 1) track_event: girişsiz herkes çağırabildiği için 'mode' olayının m değeri ve davet ref değeri yönetim sayfasında
--    HTML olarak çizilebiliyordu (yonetim.html'de de kaçışlandı). Burada da yalnızca güvenli karakterler kabul edilir.
-- 2) Yönetim ve tetikleyici fonksiyonları girişsiz (anon) rol çağıramasın. Fonksiyonlar zaten is_admin() kontrolü yapıyor;
--    bu, gereksiz açık kapıyı kapatır. Tetikleyiciler (handle_new_user, alerts_limit, rls_auto_enable) bundan etkilenmez.

create or replace function public.track_event(p_aid uuid, p_name text, p_props jsonb default null::jsonb)
returns boolean language plpgsql security definer set search_path to 'public' as $function$
begin
  if p_aid is null or p_name not in ('open', 'ai_ask', 'ai_draw', 'alert_add', 'login', 'onb_step', 'onb_done', 'onb_skip', 'mode', 'pro_interest', 'share', 'feedback') then return false; end if;
  if p_props is not null and (jsonb_typeof(p_props) <> 'object' or pg_column_size(p_props) > 500) then p_props := null; end if;
  if p_props ? 'm' and coalesce(p_props->>'m', '') !~ '^[a-z0-9_-]{1,24}$' then p_props := p_props - 'm'; end if;
  if p_props ? 'ref' and coalesce(p_props->>'ref', '') !~ '^[a-z0-9_-]{1,32}$' then p_props := p_props - 'ref'; end if;
  if (select count(*) from public.events where at > now() - interval '1 minute') >= 1000 then return false; end if;
  if (select count(*) from public.events where aid = p_aid and at >= date_trunc('day', now())) >= 300 then return false; end if;
  if (select count(*) from public.events where at >= date_trunc('day', now())) >= 200000 then return false; end if;
  if p_name = 'open' and exists (select 1 from public.events where aid = p_aid and name = 'open' and at >= date_trunc('day', now())) then return true; end if;
  insert into public.events (aid, user_id, name, props) values (p_aid, auth.uid(), p_name, p_props);
  return true;
end $function$;

revoke execute on function public.admin_errors(integer) from public, anon;
revoke execute on function public.admin_daily() from public, anon;
revoke execute on function public.admin_feedback(integer) from public, anon;
revoke execute on function public.admin_feedback_mark(bigint, text) from public, anon;
revoke execute on function public.admin_metrics(integer) from public, anon;
revoke execute on function public.admin_refs(integer) from public, anon;
revoke execute on function public.admin_set_plan(uuid, integer, boolean, text) from public, anon;
revoke execute on function public.admin_users() from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.alerts_limit() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
