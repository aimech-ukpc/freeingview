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

/* ---- Binance Vadeli veri (REST) ---- */
const F = 'https://fapi.binance.com';
export async function topSymbols(n = 150): Promise<string[]> {
  const r = await fetch(F + '/fapi/v1/ticker/24hr', { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error('ticker ' + r.status);
  const j: any[] = await r.json();
  return j.filter(t => t.symbol.endsWith('USDT') && /^[A-Z0-9]+$/.test(t.symbol)).sort((a, b) => +b.quoteVolume - +a.quoteVolume).slice(0, n).map(t => t.symbol);
}
export async function klines(sym: string, tf: string, limit = 300): Promise<Bar[]> {
  const r = await fetch(`${F}/fapi/v1/klines?symbol=${sym}&interval=${tf}&limit=${limit}`, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(sym + ' klines ' + r.status);
  return (await r.json()).map((k: any[]) => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5], tb: +k[9] }));
}
/* sınırlı eşzamanlılıkla çek (Binance ağırlık sınırının çok altında kalır) */
export async function fetchMany(syms: string[], tf: string, conc = 8): Promise<Map<string, Bar[]>> {
  const out = new Map<string, Bar[]>(); let i = 0;
  await Promise.all(Array.from({ length: conc }, async () => { while (i < syms.length) { const s = syms[i++]; try { out.set(s, await klines(s, tf)); } catch { /* tek parite hatası taramayı durdurmaz */ } } }));
  return out;
}
