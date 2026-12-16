// Borsa mesajlarını tek biçime çevirir. Saf fonksiyonlar: test edilir, ağ yok.
// Yön kuralı uygulamayla aynı: Binance S=SELL / Bybit S=Buy → long pozisyon zorla kapandı.

export type Ex = 'binancef' | 'bybitl';
export type Ev =
  | { t: 'liq'; ex: Ex; sym: string; side: 'long' | 'short'; usd: number; px: number; ts: number }
  | { t: 'px'; ex: Ex; sym: string; px: number; ts: number }
  | { t: 'fund'; ex: Ex; sym: string; rate: number; ts: number }          // rate: 8 saatlik oran, kesir (0.0001 = %0,01)
  | { t: 'oi'; ex: Ex; sym: string; oi: number; px: number; ts: number }; // oi: kontrat adedi (fiyat etkisini ayırmak için)

// wss://fstream.binance.com/market/stream?streams=!forceOrder@arr/!miniTicker@arr/!markPrice@arr@1s
export const BINANCE_ALL = 'wss://fstream.binance.com/market/stream?streams=!forceOrder@arr/!miniTicker@arr/!markPrice@arr@1s';

// Coin-margined (BTCUSD_PERP, ETHUSD_260327 …): q kontrat adedidir, kontrat dolar cinsindendir (BTC 100 $, diğerleri 10 $).
// USDT-margined (BTCUSDT …): q coin adedidir.
export const coinM = (sym: string) => /USD_(PERP|\d{6})$/.test(sym);
export const liqUsd = (sym: string, px: number, q: number) => coinM(sym) ? q * (sym.startsWith('BTCUSD_') ? 100 : 10) : px * q;

export function parseBinance(raw: string): Ev[] {
  let m: any; try { m = JSON.parse(raw); } catch { return []; }
  const d = m?.data ?? m; const out: Ev[] = [];
  const one = (x: any) => {
    if (x?.e === 'forceOrder' && x.o) { const o = x.o, px = +o.ap || +o.p, q = +o.z || +o.q;
      if (px > 0 && q > 0) out.push({ t: 'liq', ex: 'binancef', sym: o.s, side: o.S === 'SELL' ? 'long' : 'short', usd: liqUsd(o.s, px, q), px, ts: +o.T || +x.E }); }
    else if (x?.e === '24hrMiniTicker' && +x.c > 0) out.push({ t: 'px', ex: 'binancef', sym: x.s, px: +x.c, ts: +x.E });
    else if (x?.e === 'markPriceUpdate' && x.r !== '' && x.r != null) out.push({ t: 'fund', ex: 'binancef', sym: x.s, rate: +x.r, ts: +x.E });
  };
  Array.isArray(d) ? d.forEach(one) : one(d);
  return out;
}

// wss://stream.bybit.com/v5/public/linear  — abonelik: allLiquidation.{SYM}, tickers.{SYM}
export const BYBIT_LINEAR = 'wss://stream.bybit.com/v5/public/linear';
const byLast = new Map<string, { px?: number; oi?: number }>();   // tickers akışı fark (delta) gönderir; son değerler tutulur
export function parseBybit(raw: string): Ev[] {
  let m: any; try { m = JSON.parse(raw); } catch { return []; }
  const topic: string = m?.topic ?? ''; const out: Ev[] = [];
  if (topic.startsWith('allLiquidation.')) for (const d of m.data ?? []) {
    const px = +d.p, q = +d.v; if (px > 0 && q > 0) out.push({ t: 'liq', ex: 'bybitl', sym: d.s, side: d.S === 'Buy' ? 'long' : 'short', usd: px * q, px, ts: +d.T });
  }
  else if (topic.startsWith('tickers.')) { const d = m.data ?? {}, sym = d.symbol ?? topic.slice(8), ts = +m.ts || Date.now(), L = byLast.get(sym) ?? {};
    if (d.lastPrice) { L.px = +d.lastPrice; out.push({ t: 'px', ex: 'bybitl', sym, px: L.px, ts }); }
    if (d.fundingRate !== undefined && d.fundingRate !== '') out.push({ t: 'fund', ex: 'bybitl', sym, rate: +d.fundingRate, ts });
    if (d.openInterest) { L.oi = +d.openInterest; if (L.px) out.push({ t: 'oi', ex: 'bybitl', sym, oi: L.oi, px: L.px, ts }); }
    byLast.set(sym, L); }
  return out;
}

// Binance OI geçmişi (REST, 5 dk): /futures/data/openInterestHist?symbol=X&period=5m&limit=2
export function parseBinanceOI(sym: string, rows: any[], px: number): Ev[] {
  return (rows ?? []).map(r => ({ t: 'oi' as const, ex: 'binancef' as const, sym, oi: +r.sumOpenInterest, px, ts: +r.timestamp })).filter(e => e.oi > 0);
}
