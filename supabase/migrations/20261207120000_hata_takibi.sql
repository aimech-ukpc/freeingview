-- İstemci hata takibi: tarayıcıda yakalanan JavaScript hataları. Üçüncü taraf servis yok.
-- Yazma yalnızca log_client_error ile (girişsiz de çağrılabilir; boyut ve genel hız sınırı içeride).
-- Okuma yalnızca yöneticiler: admin_errors (gruplanmış). 30 günden eski kayıtlar her gece silinir.

create table if not exists public.client_errors (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_id uuid references auth.users on delete set null,
  msg text not null,
  src text,
  line int,
  stack text,
  page text,
  ua text
);
create index if not exists client_errors_at on public.client_errors (at desc);
alter table public.client_errors enable row level security;   -- politika yok: doğrudan erişim kapalı

create or replace function public.log_client_error(p_msg text, p_src text default null, p_line int default null, p_stack text default null, p_page text default null, p_ua text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_msg), '') = '' then return false; end if;
  -- genel taşma koruması: son 1 dakikada 300'den fazla kayıt varsa sessizce bırak
  if (select count(*) from public.client_errors where at > now() - interval '1 minute') >= 300 then return false; end if;
  insert into public.client_errors (user_id, msg, src, line, stack, page, ua)
  values (auth.uid(), left(p_msg, 500), left(p_src, 300), p_line, left(p_stack, 2000), left(p_page, 200), left(p_ua, 200));
  return true;
end $$;
revoke all on function public.log_client_error(text, text, int, text, text, text) from public;
grant execute on function public.log_client_error(text, text, int, text, text, text) to anon, authenticated;

-- Son N gün, aynı mesaj + dosya + satır gruplanır
create or replace function public.admin_errors(days int default 7)
returns table (msg text, src text, line int, n bigint, users bigint, first_at timestamptz, last_at timestamptz, stack text, page text, ua text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'yetki yok'; end if;
  return query
    select e.msg, e.src, e.line, count(*), count(distinct e.user_id), min(e.at), max(e.at),
           (array_agg(e.stack order by e.at desc))[1], (array_agg(e.page order by e.at desc))[1], (array_agg(e.ua order by e.at desc))[1]
    from public.client_errors e
    where e.at > now() - make_interval(days => greatest(1, least(days, 30)))
    group by e.msg, e.src, e.line
    order by max(e.at) desc
    limit 100;
end $$;
revoke all on function public.admin_errors(int) from public;
grant execute on function public.admin_errors(int) to authenticated;

-- Temizlik: her gece 03:17 UTC
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tfa-errors-clean';
    perform cron.schedule('tfa-errors-clean', '17 3 * * *', $c$delete from public.client_errors where at < now() - interval '30 days'$c$);
  end if;
end $$;
