// Alış/satış ve likidasyon kaydı (tasarım: docs/veri-kaydi.md).
// Saf kısım (ayrıştırıcılar + tampon) test edilir; ağ ve veritabanı main.ts'te.
import type { Ev, Ex } from './events.ts';

export type FlowRow = { ex: Ex; sym: string; t: number; o: number; h: number; l: number; c: number; vol: number; q: number; b: number; n: number };
export type LiqRow = { ex: Ex; sym: string; t: number; side: 'long' | 'short'; px: number; qty: number; usd: number };
export type BigRow = { ex: Ex; sym: string; t: number; side: 'buy' | 'sell'; px: number; qty: number; usd: number };

/* Binance kline_1m: yalnızca kapanmış mum (k.x). Agresif alış $ = k.Q (taker buy quote), toplam $ = k.q */
export function parseKline(raw: string): FlowRow | null {
  let m: any; try { m = JSON.parse(raw); } catch { return null; }
  const d = m?.data ?? m, k = d?.k; if (d?.e !== 'kline' || !k || !k.x) return null;
  const r: FlowRow = { ex: 'binancef', sym: d.s, t: +k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, vol: +k.v, q: +k.q, b: +k.Q, n: +k.n };
  return r.q >= 0 && r.b >= 0 && r.b <= r.q * 1.000001 ? r : null;
}
/* REST /fapi/v1/klines satırı → FlowRow (boşluk doldurma). [t,o,h,l,c,v,closeT,q,n,V,Q,…] */
export const restKline = (sym: string, k: any[]): FlowRow => ({ ex: 'binancef', sym, t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], vol: +k[5], q: +k[7], b: +k[10], n: +k[8] });

/* eşik: BTC/ETH 250 bin $, diğerleri 100 bin $ (ilk sürüm; ileride parite başına dinamik) */
export const bigThr = (sym: string) => /^(BTC|ETH)USDT$/.test(sym) ? 250_000 : 100_000;
/* Binance aggTrade: m=true → alıcı pasif (maker) → agresif taraf satıcı */
export function parseAggTrade(raw: string, thr = bigThr): BigRow | null {
  let m: any; try { m = JSON.parse(raw); } catch { return null; }
  const d = m?.data ?? m; if (d?.e !== 'aggTrade') return null;
  const px = +d.p, qty = +d.q, usd = px * qty; if (!(usd >= thr(d.s))) return null;
  return { ex: 'binancef', sym: d.s, t: +d.T, side: d.m ? 'sell' : 'buy', px, qty, usd };
}
/* events.ts'teki likidasyon olayından kayıt satırı */
export const liqRow = (e: Extract<Ev, { t: 'liq' }>): LiqRow => ({ ex: e.ex, sym: e.sym, t: e.ts, side: e.side, px: e.px, qty: e.px ? e.usd / e.px : 0, usd: e.usd });

/* Tampon: 5 sn'de bir ya da 500 satırda toplu yazma; hata olursa tutulur ve tekrar denenir; 20 bin satırı aşarsa en eskiler düşer */
export type Writer = (p: { flow: FlowRow[]; liq: LiqRow[]; big: BigRow[] }) => Promise<void>;
export class Recorder {
  flow: FlowRow[] = []; liq: LiqRow[] = []; big: BigRow[] = [];
  stat = { written: { flow: 0, liq: 0, big: 0 }, dropped: 0, fails: 0, lastOk: 0, lastErr: '' };
  private busy = false;
  constructor(private write: Writer, private cap = 20_000, private batch = 500) {}
  get size() { return this.flow.length + this.liq.length + this.big.length; }
  addFlow(r: FlowRow) { this.flow.push(r); this.trim(); }
  addLiq(r: LiqRow) { this.liq.push(r); this.trim(); }
  addBig(r: BigRow) { this.big.push(r); this.trim(); }
  due() { return this.size >= this.batch; }
  private trim() { while (this.size > this.cap) { const a = [this.flow, this.liq, this.big].sort((x, y) => (x[0]?.t ?? Infinity) - (y[0]?.t ?? Infinity))[0]; a.shift(); this.stat.dropped++; } }
  async flush(now = Date.now()) {
    if (this.busy || !this.size) return; this.busy = true;
    const p = { flow: this.flow.slice(0, 2000), liq: this.liq.slice(0, 2000), big: this.big.slice(0, 2000) };
    try {
      await this.write(p);
      this.flow.splice(0, p.flow.length); this.liq.splice(0, p.liq.length); this.big.splice(0, p.big.length);
      this.stat.written.flow += p.flow.length; this.stat.written.liq += p.liq.length; this.stat.written.big += p.big.length; this.stat.lastOk = now;
    } catch (e) { this.stat.fails++; this.stat.lastErr = String(e).slice(0, 200); }   // tamponda kalır, sonraki turda yeniden denenir
    finally { this.busy = false; }
  }
}

/* akış adresleri: Binance birleşik akışta bağlantı başına en fazla 200 akış */
export const klineUrls = (syms: string[]) => { const out: string[] = []; for (let i = 0; i < syms.length; i += 180) out.push('wss://fstream.binance.com/market/stream?streams=' + syms.slice(i, i + 180).map(s => s.toLowerCase() + '@kline_1m').join('/')); return out; };
export const aggUrl = (syms: string[]) => 'wss://fstream.binance.com/market/stream?streams=' + syms.map(s => s.toLowerCase() + '@aggTrade').join('/');
