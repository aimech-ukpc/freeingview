-- Frekans ekranı (frekans.html) açılır açılmaz iş sunucusunun yazdığı saniyelik akışı gösterebilsin diye dar bir okuma kapısı.
-- flow_1s tablosu kapalı kalır (politika yok); bu fonksiyon yalnızca tek paritenin en fazla son 20 dakikasını,
-- fiyat sütunu olmadan (alış $, satış $, işlem sayısı) döndürür. Girişsiz ziyaretçi de çağırabilir: sayfa girişsiz açılıyor.
create or replace function public.flow1s_recent(p_sym text, p_min int default 20)
returns table (t timestamptz, b real[], s real[], n int[])
language sql stable security definer set search_path = '' as $$
  select f.t, f.b, f.s, f.n from public.flow_1s f
  where f.sym = upper(left(coalesce(p_sym, ''), 24))
    and f.t >= date_trunc('minute', now()) - make_interval(mins => least(greatest(coalesce(p_min, 20), 1), 20))
  order by f.t
  limit 21
$$;
revoke all on function public.flow1s_recent(text, int) from public;
grant execute on function public.flow1s_recent(text, int) to anon, authenticated, service_role;
