-- 1) Kötüye kullanım sınırları (lansman açık tespiti Y1): ölçüm ve hata kayıtları veritabanını dolduramasın.
-- 2) Geri bildirim: uygulama içinden "sorun bildir / öneri"; yönetim panelinde liste.

-- 1a) Ölçüm: cihaz başına günde 300 olay, genel dakikada 1000, genel günde 200 bin
create or replace function public.track_event(p_aid uuid, p_name text, p_props jsonb default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_aid is null or p_name not in ('open', 'ai_ask', 'ai_draw', 'alert_add', 'login', 'onb_step', 'onb_done', 'onb_skip', 'mode', 'pro_interest', 'share', 'feedback') then return false; end if;
  if p_props is not null and (jsonb_typeof(p_props) <> 'object' or pg_column_size(p_props) > 500) then p_props := null; end if;
  if (select count(*) from public.events where at > now() - interval '1 minute') >= 1000 then return false; end if;
  if (select count(*) from public.events where aid = p_aid and at >= date_trunc('day', now())) >= 300 then return false; end if;
  if (select count(*) from public.events where at >= date_trunc('day', now())) >= 200000 then return false; end if;
  if p_name = 'open' and exists (select 1 from public.events where aid = p_aid and name = 'open' and at >= date_trunc('day', now())) then return true; end if;
  insert into public.events (aid, user_id, name, props) values (p_aid, auth.uid(), p_name, p_props);
  return true;
end $$;

-- 1b) Hata kaydı: aynı hata (mesaj + dosya) saatte en fazla 50 kez, genel dakikada 100, genel günde 20 bin
create index if not exists client_errors_msg_at on public.client_errors (msg, at desc);
create or replace function public.log_client_error(p_msg text, p_src text default null, p_line int default null, p_stack text default null, p_page text default null, p_ua text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare m text := left(p_msg, 500);
begin
  if coalesce(trim(p_msg), '') = '' then return false; end if;
  if (select count(*) from public.client_errors where at > now() - interval '1 minute') >= 100 then return false; end if;
  if (select count(*) from public.client_errors where msg = m and coalesce(src, '') = coalesce(left(p_src, 300), '') and at > now() - interval '1 hour') >= 50 then return false; end if;
  if (select count(*) from public.client_errors where at >= date_trunc('day', now())) >= 20000 then return false; end if;
  insert into public.client_errors (user_id, msg, src, line, stack, page, ua)
  values (auth.uid(), m, left(p_src, 300), p_line, left(p_stack, 2000), left(p_page, 200), left(p_ua, 200));
  return true;
end $$;

-- 2) Geri bildirim
create table if not exists public.feedback (
  id bigserial primary key,
  at timestamptz not null default now(),
  aid uuid,                                             -- anonim cihaz kimliği (girişsiz de gönderilebilir)
  user_id uuid references auth.users on delete set null,
  kind text not null check (kind in ('hata', 'oneri', 'diger')),
  msg text not null check (char_length(msg) between 3 and 2000),
  contact text check (char_length(contact) <= 120),     -- isteğe bağlı: cevap için e-posta
  page text, ua text, ctx jsonb,                        -- ctx: parite, zaman dilimi, mod, sürüm
  status text not null default 'yeni' check (status in ('yeni', 'okundu', 'cozuldu'))
);
create index if not exists feedback_at on public.feedback (at desc);
alter table public.feedback enable row level security;   -- politika yok: doğrudan erişim kapalı

create or replace function public.send_feedback(p_aid uuid, p_kind text, p_msg text, p_contact text default null, p_page text default null, p_ua text default null, p_ctx jsonb default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_kind not in ('hata', 'oneri', 'diger') or char_length(coalesce(trim(p_msg), '')) < 3 then return false; end if;
  if p_aid is not null and (select count(*) from public.feedback where aid = p_aid and at >= date_trunc('day', now())) >= 10 then return false; end if;
  if (select count(*) from public.feedback where at > now() - interval '1 hour') >= 200 then return false; end if;
  if p_ctx is not null and (jsonb_typeof(p_ctx) <> 'object' or pg_column_size(p_ctx) > 1000) then p_ctx := null; end if;
  insert into public.feedback (aid, user_id, kind, msg, contact, page, ua, ctx)
  values (p_aid, auth.uid(), p_kind, left(trim(p_msg), 2000), nullif(left(trim(coalesce(p_contact, '')), 120), ''), left(p_page, 200), left(p_ua, 200), p_ctx);
  return true;
end $$;
revoke all on function public.send_feedback(uuid, text, text, text, text, text, jsonb) from public;
grant execute on function public.send_feedback(uuid, text, text, text, text, text, jsonb) to anon, authenticated;

create or replace function public.admin_feedback(days int default 30)
returns table (id bigint, at timestamptz, kind text, msg text, contact text, email text, page text, ua text, ctx jsonb, status text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  return query select f.id, f.at, f.kind, f.msg, f.contact, u.email::text, f.page, f.ua, f.ctx, f.status
    from public.feedback f left join auth.users u on u.id = f.user_id
    where f.at > now() - make_interval(days => greatest(1, least(days, 365))) order by f.at desc limit 300;
end $$;
revoke all on function public.admin_feedback(int) from public, anon;
grant execute on function public.admin_feedback(int) to authenticated;

create or replace function public.admin_feedback_mark(p_id bigint, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  update public.feedback set status = p_status where id = p_id;
end $$;
revoke all on function public.admin_feedback_mark(bigint, text) from public, anon;
grant execute on function public.admin_feedback_mark(bigint, text) to authenticated;
