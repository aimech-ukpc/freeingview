-- Alış/satış ve likidasyon kaydı (tasarım: docs/veri-kaydi.md). Yazan: iş sunucusu (service_role).
-- Doğrudan erişim kapalı (RLS açık, politika yok); okuma ileride get_flow fonksiyonuyla.

-- 1 dakikalık akış: Binance kline_1m kapanmış mum. buy_usd = agresif alış (taker buy quote), sell_usd = quote_usd − buy_usd
create table if not exists public.flow_1m (
  ex text not null, sym text not null, t timestamptz not null,
  o numeric not null, h numeric not null, l numeric not null, c numeric not null,
  vol numeric not null, quote_usd numeric not null, buy_usd numeric not null, trades int,
  primary key (ex, sym, t)
);
alter table public.flow_1m enable row level security;
create index if not exists flow_1m_t on public.flow_1m (t);

-- saatlik özet (süresiz saklanır)
create table if not exists public.flow_1h (
  ex text not null, sym text not null, t timestamptz not null,
  o numeric, h numeric, l numeric, c numeric, vol numeric, quote_usd numeric, buy_usd numeric, trades bigint,
  liq_long_usd numeric not null default 0, liq_short_usd numeric not null default 0, liq_n int not null default 0,
  big_buy_usd numeric not null default 0, big_sell_usd numeric not null default 0, big_n int not null default 0,
  primary key (ex, sym, t)
);
alter table public.flow_1h enable row level security;

-- likidasyonlar: side = zorla kapanan pozisyon (long → piyasaya satış)
create table if not exists public.liq_log (
  id bigserial primary key, ex text not null, sym text not null, t timestamptz not null,
  side text not null check (side in ('long', 'short')), px numeric not null, qty numeric not null, usd numeric not null
);
create unique index if not exists liq_log_uq on public.liq_log (ex, sym, t, side, px, qty);   -- aynı olay iki kez gelirse tek satır
create index if not exists liq_log_sym_t on public.liq_log (ex, sym, t desc);
create index if not exists liq_log_t on public.liq_log (t);
alter table public.liq_log enable row level security;

-- eşik üstü işlemler: side = agresif taraf (buy = alıcı piyasa emri)
create table if not exists public.big_trades (
  id bigserial primary key, ex text not null, sym text not null, t timestamptz not null,
  side text not null check (side in ('buy', 'sell')), px numeric not null, qty numeric not null, usd numeric not null
);
create unique index if not exists big_trades_uq on public.big_trades (ex, sym, t, side, px, qty);
create index if not exists big_trades_sym_t on public.big_trades (ex, sym, t desc);
create index if not exists big_trades_t on public.big_trades (t);
alter table public.big_trades enable row level security;

-- toplu yazma (sunucu tek çağrıda): {flow:[...], liq:[...], big:[...]} → yazılan satır sayıları
create or replace function public.rec_write(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nf int := 0; nl int := 0; nb int := 0;
begin
  insert into public.flow_1m (ex, sym, t, o, h, l, c, vol, quote_usd, buy_usd, trades)
  select distinct on (r->>'ex', r->>'sym', r->>'t')   -- aynı toplu yazmada aynı mum birden çok kez gelirse son gelen kazanır
         r->>'ex', r->>'sym', to_timestamp((r->>'t')::bigint / 1000.0), (r->>'o')::numeric, (r->>'h')::numeric, (r->>'l')::numeric, (r->>'c')::numeric,
         (r->>'vol')::numeric, (r->>'q')::numeric, (r->>'b')::numeric, (r->>'n')::int
  from jsonb_array_elements(coalesce(p->'flow', '[]')) with ordinality as x(r, i)
  order by r->>'ex', r->>'sym', r->>'t', i desc
  on conflict (ex, sym, t) do update set o = excluded.o, h = excluded.h, l = excluded.l, c = excluded.c, vol = excluded.vol,
    quote_usd = excluded.quote_usd, buy_usd = excluded.buy_usd, trades = excluded.trades;
  get diagnostics nf = row_count;
  insert into public.liq_log (ex, sym, t, side, px, qty, usd)
  select r->>'ex', r->>'sym', to_timestamp((r->>'t')::bigint / 1000.0), r->>'side', (r->>'px')::numeric, (r->>'qty')::numeric, (r->>'usd')::numeric
  from jsonb_array_elements(coalesce(p->'liq', '[]')) r on conflict do nothing;
  get diagnostics nl = row_count;
  insert into public.big_trades (ex, sym, t, side, px, qty, usd)
  select r->>'ex', r->>'sym', to_timestamp((r->>'t')::bigint / 1000.0), r->>'side', (r->>'px')::numeric, (r->>'qty')::numeric, (r->>'usd')::numeric
  from jsonb_array_elements(coalesce(p->'big', '[]')) r on conflict do nothing;
  get diagnostics nb = row_count;
  return jsonb_build_object('flow', nf, 'liq', nl, 'big', nb);
end $$;
revoke all on function public.rec_write(jsonb) from public, anon, authenticated;
grant execute on function public.rec_write(jsonb) to service_role;

-- saatlik özet: son `hours` saati yeniden hesaplar (geç gelen satırlar için tekrar çalıştırılabilir)
create or replace function public.flow_rollup(hours int default 3) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with f as (
    select ex, sym, date_trunc('hour', t) as h,
      (array_agg(o order by t))[1] as o, max(h) as hi, min(l) as lo, (array_agg(c order by t desc))[1] as c,
      sum(vol) as vol, sum(quote_usd) as q, sum(buy_usd) as b, sum(trades) as n
    from public.flow_1m where t >= date_trunc('hour', now()) - make_interval(hours => hours) group by 1, 2, 3
  ), lq as (
    select ex, sym, date_trunc('hour', t) as h, sum(usd) filter (where side = 'long') as ll, sum(usd) filter (where side = 'short') as ls, count(*) as ln
    from public.liq_log where t >= date_trunc('hour', now()) - make_interval(hours => hours) group by 1, 2, 3
  ), bg as (
    select ex, sym, date_trunc('hour', t) as h, sum(usd) filter (where side = 'buy') as bb, sum(usd) filter (where side = 'sell') as bs, count(*) as bn
    from public.big_trades where t >= date_trunc('hour', now()) - make_interval(hours => hours) group by 1, 2, 3
  ), k as (select ex, sym, h from f union select ex, sym, h from lq union select ex, sym, h from bg)
  insert into public.flow_1h (ex, sym, t, o, h, l, c, vol, quote_usd, buy_usd, trades, liq_long_usd, liq_short_usd, liq_n, big_buy_usd, big_sell_usd, big_n)
  select k.ex, k.sym, k.h, f.o, f.hi, f.lo, f.c, f.vol, f.q, f.b, f.n,
         coalesce(lq.ll, 0), coalesce(lq.ls, 0), coalesce(lq.ln, 0), coalesce(bg.bb, 0), coalesce(bg.bs, 0), coalesce(bg.bn, 0)
  from k left join f using (ex, sym, h) left join lq using (ex, sym, h) left join bg using (ex, sym, h)
  on conflict (ex, sym, t) do update set o = excluded.o, h = excluded.h, l = excluded.l, c = excluded.c, vol = excluded.vol, quote_usd = excluded.quote_usd,
    buy_usd = excluded.buy_usd, trades = excluded.trades, liq_long_usd = excluded.liq_long_usd, liq_short_usd = excluded.liq_short_usd, liq_n = excluded.liq_n,
    big_buy_usd = excluded.big_buy_usd, big_sell_usd = excluded.big_sell_usd, big_n = excluded.big_n;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.flow_rollup(int) from public, anon, authenticated;
grant execute on function public.flow_rollup(int) to service_role;

-- zamanlayıcı: saatlik özet (saat başı +2 dk) ve gece saklama temizliği
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('tfa-flow-rollup', 'tfa-rec-clean');
    perform cron.schedule('tfa-flow-rollup', '2 * * * *', $c$select public.flow_rollup(3)$c$);
    perform cron.schedule('tfa-rec-clean', '37 3 * * *', $c$
      delete from public.flow_1m where t < now() - interval '30 days';
      delete from public.big_trades where t < now() - interval '180 days';
      delete from public.liq_log where t < now() - interval '365 days';
    $c$);
  end if;
end $$;
