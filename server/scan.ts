// Tarayıcı: kayıtlı koşulları (uygulamadaki işaret biçimi) hacme göre ilk N paritenin son KAPANMIŞ mumunda değerlendirir.
// Gösterge dili uygulamayla aynı dosyadan gelir (../expr.js).
import '../expr.js';
const TFAExpr = (globalThis as any).TFAExpr;

export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number; tb?: number | null };
export type Scan = { id: string; user_id: string; title: string; ex: string; tf: string; cond: { when: { a: string; op: string; b: string | number; k?: number }[] }; notify: boolean };
export type ScanHit = { scan: Scan; sym: string; bar_time: number; px: number };

/* bir parite: son kapanmış mum (sondan bir önceki; son mum hâlâ oluşuyor) koşulu sağlıyor mu */
export function evalScan(scan: Scan, bars: Bar[]): boolean {
  if (bars.length < 30) return false;
  const closed = bars.slice(0, -1), X = TFAExpr.create(() => ({ bars: closed, hasD: false }));
  try { const m: number[] = X.marks(scan.cond.when, new Map()); return m.length > 0 && m[m.length - 1] === closed.length - 1; }
  catch { return false; }   // hatalı ifade: o tarama sessizce atlanır (uygulama kaydederken zaten doğrular)
}

/* aynı borsa + zaman dilimindeki tüm taramalar aynı mumlar üzerinde: kullanıcı sayısı veri isteğini artırmaz */
export function runScans(scans: Scan[], barsBySym: Map<string, Bar[]>): ScanHit[] {
  const out: ScanHit[] = [];
  for (const [sym, bars] of barsBySym) for (const s of scans) if (evalScan(s, bars)) { const b = bars[bars.length - 2]; out.push({ scan: s, sym, bar_time: b.time, px: b.close }); }
  return out;
}

/* ---- Binance Vadeli veri ----
   Binance REST bazı bulut IP'lerini bölge engeliyle reddeder (HTTP 451; Fly'da böyle), canlı akış (WS) ise çalışır.
   Engel görülünce REST 1 saat denenmez: parite listesi Binance'in canlı akışından, mumlar ve OI Bybit'ten gelir. */
const F = 'https://fapi.binance.com', BYBIT = 'https://api.bybit.com', TICKERS_WS = 'wss://fstream.binance.com/market/stream?streams=!ticker@arr';
export const src = { binance_rest: 'deneniyor' as 'deneniyor' | 'açık' | 'engelli', blocked_at: 0, fallback: 0 };
export const binanceRestOk = () => Date.now() - src.blocked_at > 3600e3;
/* Binance REST: engelliyse null (çağıran yedeğe geçer); diğer hatalar olduğu gibi döner */
export async function binanceGet(path: string, ms = 10000): Promise<Response | null> {
  if (!binanceRestOk()) return null;
  const r = await fetch(F + path, { signal: AbortSignal.timeout(ms) });
  if (r.status === 451 || r.status === 403) { await r.body?.cancel(); src.binance_rest = 'engelli'; src.blocked_at = Date.now(); return null; }
  src.binance_rest = 'açık'; return r;
}

export const pickTop = (rows: { s: string; q: number }[], n: number) =>
  rows.filter(t => t.s.endsWith('USDT') && /^[A-Z0-9]+$/.test(t.s)).sort((a, b) => b.q - a.q).slice(0, n).map(t => t.s);
export async function topSymbols(n = 150): Promise<string[]> {
  const r = await binanceGet('/fapi/v1/ticker/24hr');
  if (r?.ok) return pickTop((await r.json() as any[]).map(t => ({ s: t.symbol, q: +t.quoteVolume })), n);
  await r?.body?.cancel(); src.fallback++;
  try { return pickTop(await wsTickers(), n); }
  catch (e) { throw new Error(`pariteler: REST ${r?.status ?? 'engelli'}, akış ${e}`); }
}
/* Binance canlı 24s özet akışı: birkaç saniye dinle, her paritenin son 24s işlem hacmini (USDT) topla.
   Akış her saniye yalnızca değişen pariteleri yollar; hacimli pariteler ilk saniyelerde gelir. */
export function wsTickers(ms = 5000, url = TICKERS_WS): Promise<{ s: string; q: number }[]> {
  return new Promise((ok, no) => {
    const seen = new Map<string, number>(), ws = new WebSocket(url);
    const done = () => { clearTimeout(t); try { ws.close(); } catch { /* zaten kapalı */ }
      if (seen.size) ok([...seen].map(([s, q]) => ({ s, q }))); else no(new Error('24s özet akışı boş')); };
    const t = setTimeout(done, ms);
    ws.onmessage = e => { try { const j = JSON.parse(String(e.data)); for (const x of (j.data ?? j)) if (x?.s) seen.set(x.s, +x.q); } catch { /* bozuk mesaj atlanır */ } };
    ws.onerror = done;
  });
}

export async function klines(sym: string, tf: string, limit = 300): Promise<Bar[]> {
  const r = await binanceGet(`/fapi/v1/klines?symbol=${sym}&interval=${tf}&limit=${limit}`);
  if (r?.ok) return (await r.json()).map((k: any[]) => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5], tb: +k[9] }));
  if (r) { await r.body?.cancel(); throw new Error(sym + ' klines ' + r.status); }
  return bybitKlines(sym, tf, limit);
}
/* Bybit yedeği: aynı parite adı (USDT vadeli). Bybit mumunda alıcı hacmi yok, tb boş kalır. */
const BYBIT_TF: Record<string, string> = { '1m': '1', '3m': '3', '5m': '5', '15m': '15', '30m': '30', '1h': '60', '2h': '120', '4h': '240', '6h': '360', '12h': '720', '1d': 'D', '1w': 'W', '1M': 'M' };
export const parseBybitKlines = (list: string[][]): Bar[] =>   // Bybit yeniden eskiye sıralar
  list.map(k => ({ time: Math.floor(+k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5], tb: null })).reverse();
async function bybitGet(path: string): Promise<any> {
  const r = await fetch(BYBIT + path, { signal: AbortSignal.timeout(10000) }); if (!r.ok) { await r.body?.cancel(); throw new Error('bybit ' + r.status); }
  const j = await r.json(); if (j.retCode !== 0) throw new Error('bybit ' + j.retMsg); return j.result;
}
async function bybitKlines(sym: string, tf: string, limit: number): Promise<Bar[]> {
  const iv = BYBIT_TF[tf]; if (!iv) throw new Error(tf + ': Bybit aralığı yok');
  return parseBybitKlines((await bybitGet(`/v5/market/kline?category=linear&symbol=${sym}&interval=${iv}&limit=${Math.min(limit, 1000)}`)).list);
}
/* Bybit USDT vadeli: 24 saatlik işlem hacmine göre ilk n (likidasyon kaydı için). Vadeli (tarihli) kontratlar ve USDC hariç. */
export const pickBybitTop = (list: { symbol: string; turnover24h: string }[], n: number) =>
  pickTop((list ?? []).map(t => ({ s: t.symbol, q: +t.turnover24h || 0 })), n);
export async function bybitTop(n: number): Promise<string[]> { return pickBybitTop((await bybitGet('/v5/market/tickers?category=linear')).list, n); }
/* açık pozisyon (OI), son 2 × 5 dk; Binance biçiminde (eskiden yeniye, sumOpenInterest) */
export async function openInterest(sym: string): Promise<{ sumOpenInterest: string; timestamp: number }[]> {
  const r = await binanceGet(`/futures/data/openInterestHist?symbol=${sym}&period=5m&limit=2`, 8000);
  if (r?.ok) return r.json();
  if (r) { await r.body?.cancel(); throw new Error(sym + ' oi ' + r.status); }
  return parseBybitOI((await bybitGet(`/v5/market/open-interest?category=linear&symbol=${sym}&intervalTime=5min&limit=2`)).list);
}
export const parseBybitOI = (list: { openInterest: string; timestamp: string }[]) =>
  list.map(x => ({ sumOpenInterest: x.openInterest, timestamp: +x.timestamp })).reverse();
/* sınırlı eşzamanlılıkla çek (Binance ağırlık sınırının çok altında kalır) */
export async function fetchMany(syms: string[], tf: string, conc = 8): Promise<Map<string, Bar[]>> {
  const out = new Map<string, Bar[]>(); let i = 0;
  await Promise.all(Array.from({ length: conc }, async () => { while (i < syms.length) { const s = syms[i++]; try { out.set(s, await klines(s, tf)); } catch { /* tek parite hatası taramayı durdurmaz */ } } }));
  return out;
}
