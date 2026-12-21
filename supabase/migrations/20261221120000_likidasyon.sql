-- Frekans askıda, yer likidasyon kaydına (21 Ara, ürün sahibinin kararı).
-- 1) Saniyelik akış verisi silinir; tablo, yazma/okuma fonksiyonları ve hesap kodu kalır (yeniden açmak için sunucuda FLOW1S=1).
-- 2) liq_log incelir: id ve qty yok (qty = usd / px), 100 $ altı yazılmaz (satırların ~%37'si, toplam değerin ~%0,3'ü), 30 gün saklanır.
-- 3) Diğer kayıtların saklama süresi kısalır: flow_1m 3 gün (saatlik özet son 3 saati okur), big_trades 7 gün, flow_1h 60 gün.
-- 4) Ayrı likidasyon ekranı (likidasyon.html) için herkese açık okuma: liq_view.

/* 1) saniyelik akış */
truncate public.flow_1s;

/* 2) liq_log yeniden kurulur (sıkışık dosya; eski 4 dizin yerine 2). Yalnızca eski biçimdeyse (qty sütunu varsa). */
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'liq_log' and column_name = 'qty') then
    create table public.liq_log_yeni (
      ex text not null, sym text not null, t timestamptz not null,
      side text not null check (side in ('long', 'short')), px numeric not null, usd numeric not null
    );
    insert into public.liq_log_yeni (ex, sym, t, side, px, usd)
      select ex, sym, t, side, px, usd from public.liq_log where usd >= 100 and t >= now() - interval '30 days' order by sym, t;
    drop table public.liq_log;
    alter table public.liq_log_yeni rename to liq_log;
    create index liq_log_sym_t on public.liq_log (sym, t);
    create index liq_log_t on public.liq_log using brin (t);
    alter table public.liq_log enable row level security;
    revoke all on public.liq_log from anon, authenticated;
  end if;
end $$;

/* yazma: likidasyon satırlarında 100 $ eşiği ve qty yok; geri kalanı aynı */
create or replace function public.rec_write(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nf int := 0; nl int := 0; nb int := 0;
begin
  insert into public.flow_1m (ex, sym, t, o, h, l, c, vol, quote_usd, buy_usd, trades)
  select distinct on (r->>'ex', r->>'sym', r->>'t')
         r->>'ex', r->>'sym', to_timestamp((r->>'t')::bigint / 1000.0), (r->>'o')::numeric, (r->>'h')::numeric, (r->>'l')::numeric, (r->>'c')::numeric,
         (r->>'vol')::numeric, (r->>'q')::numeric, (r->>'b')::numeric, (r->>'n')::int
  from jsonb_array_elements(coalesce(p->'flow', '[]')) with ordinality as x(r, i)
  order by r->>'ex', r->>'sym', r->>'t', i desc
  on conflict (ex, sym, t) do update set o = excluded.o, h = excluded.h, l = excluded.l, c = excluded.c, vol = excluded.vol,
    quote_usd = excluded.quote_usd, buy_usd = excluded.buy_usd, trades = excluded.trades;
  get diagnostics nf = row_count;
  insert into public.liq_log (ex, sym, t, side, px, usd)
  select r->>'ex', r->>'sym', to_timestamp((r->>'t')::bigint / 1000.0), r->>'side', (r->>'px')::numeric, (r->>'usd')::numeric
  from jsonb_array_elements(coalesce(p->'liq', '[]')) r
  where (r->>'usd')::numeric >= 100 and (r->>'px')::numeric > 0 and r->>'side' in ('long', 'short');
  get diagnostics nl = row_count;
  insert into public.big_trades (ex, sym, t, side, px, qty, usd)
  select r->>'ex', r->>'sym', to_timestamp((r->>'t')::bigint / 1000.0), r->>'side', (r->>'px')::numeric, (r->>'qty')::numeric, (r->>'usd')::numeric
  from jsonb_array_elements(coalesce(p->'big', '[]')) r on conflict do nothing;
  get diagnostics nb = row_count;
  return jsonb_build_object('flow', nf, 'liq', nl, 'big', nb);
end $$;
revoke all on function public.rec_write(jsonb) from public, anon, authenticated;
grant execute on function public.rec_write(jsonb) to service_role;

/* 3) saklama: hemen uygula. Boşalan yer yeni kayıtlarla dolar (CLUSTER denendi, 2 dk sınırını aştı: 21 Ara) */
delete from public.flow_1m where t < now() - interval '3 days';
delete from public.big_trades where t < now() - interval '7 days';
delete from public.flow_1h where t < now() - interval '60 days';

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('tfa-rec-clean', 'tfa-flow1s-clean');
    perform cron.schedule('tfa-rec-clean', '37 3 * * *', $c$
      delete from public.flow_1m where t < now() - interval '3 days';
      delete from public.big_trades where t < now() - interval '7 days';
      delete from public.liq_log where t < now() - interval '30 days';
      delete from public.flow_1h where t < now() - interval '60 days';
      delete from public.flow_1s where t < now() - interval '14 days';
    $c$);
  end if;
end $$;

/* 4) likidasyon ekranı: tek çağrı, en çok 30 gün.
   p_sym boş → tüm piyasa (fiyat seviyesi haritası yok). p_ex boş → iki borsa.
   Dönen: zaman kutuları (borsa ayrı), fiyat seviyeleri, en büyük 15 olay, son 24 saatin en çok likidasyon olan 30 paritesi. */
create or replace function public.liq_view(p_sym text default null, p_hours int default 24, p_ex text default null, p_bucket_min int default 0, p_bins int default 48)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  h int := least(greatest(coalesce(p_hours, 24), 1), 720);
  bm int := greatest(coalesce(p_bucket_min, 0), 1, ceil(h * 60 / 240.0)::int);   -- en çok ~240 kutu
  nb int := least(greatest(coalesce(p_bins, 48), 10), 120);
  s text := nullif(upper(trim(coalesce(p_sym, ''))), '');
  e text := case when p_ex in ('binancef', 'bybitl') then p_ex end;
  t0 timestamptz := now() - make_interval(hours => h);
  out jsonb; lo numeric; hi numeric;
begin
  if s is not null and s !~ '^[A-Z0-9]{2,24}$' then return jsonb_build_object('error', 'parite'); end if;
  out := jsonb_build_object('from', extract(epoch from t0)::bigint, 'to', extract(epoch from now())::bigint, 'bucket_min', bm, 'sym', s, 'ex', e);
  out := out || jsonb_build_object('series', coalesce((
    select jsonb_agg(jsonb_build_array(extract(epoch from b)::bigint, ex, round(l), round(sh), n) order by b, ex) from (
      select date_bin(make_interval(mins => bm), t, timestamptz '2026-01-01') b, ex,
        coalesce(sum(usd) filter (where side = 'long'), 0) l, coalesce(sum(usd) filter (where side = 'short'), 0) sh, count(*) n
      from liq_log where t >= t0 and (s is null or sym = s) and (e is null or ex = e) group by 1, 2) q), '[]'));
  out := out || jsonb_build_object('big', coalesce((
    select jsonb_agg(jsonb_build_array(extract(epoch from t)::bigint, ex, sym, side, px, round(usd)) order by usd desc) from (
      select * from liq_log where t >= t0 and (s is null or sym = s) and (e is null or ex = e) order by usd desc limit 15) q), '[]'));
  if s is not null then
    select percentile_cont(0.005) within group (order by px), percentile_cont(0.995) within group (order by px) into lo, hi
      from liq_log where t >= t0 and sym = s and (e is null or ex = e);
    if lo is not null and hi > lo then
      out := out || jsonb_build_object('levels', jsonb_build_object('lo', lo, 'hi', hi, 'bins', nb, 'rows', coalesce((
        select jsonb_agg(jsonb_build_array(k, round(l), round(sh), n) order by k) from (
          select least(greatest(width_bucket(px, lo, hi, nb), 1), nb) k,
            coalesce(sum(usd) filter (where side = 'long'), 0) l, coalesce(sum(usd) filter (where side = 'short'), 0) sh, count(*) n
          from liq_log where t >= t0 and sym = s and (e is null or ex = e) group by 1) q), '[]')));
    end if;
  end if;
  out := out || jsonb_build_object('top', coalesce((
    select jsonb_agg(jsonb_build_array(sym, round(l), round(sh), n) order by l + sh desc) from (
      select sym, coalesce(sum(usd) filter (where side = 'long'), 0) l, coalesce(sum(usd) filter (where side = 'short'), 0) sh, count(*) n
      from liq_log where t >= now() - interval '24 hours' and (e is null or ex = e) group by sym order by sum(usd) desc limit 30) q), '[]'));
  return out;
end $$;
revoke all on function public.liq_view(text, int, text, int, int) from public;
grant execute on function public.liq_view(text, int, text, int, int) to anon, authenticated, service_role;
