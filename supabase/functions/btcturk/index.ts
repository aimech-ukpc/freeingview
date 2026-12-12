// BtcTurk açık piyasa verisi için dar bir aktarıcı (vekil).
// Neden: BtcTurk'ün REST adresleri tarayıcıya CORS izni vermiyor; github.io'dan doğrudan fetch "Failed to fetch" ile düşüyor.
// Yalnızca üç herkese açık GET adresini aktarır (mum, fiyat listesi, emir defteri). Anahtar, oturum, kullanıcı verisi yok.
// Kullanım: /functions/v1/btcturk?p=klines&symbol=BTCTRY&resolution=60&from=..&to=..
//           /functions/v1/btcturk?p=ticker[&pairSymbol=USDTTRY]
//           /functions/v1/btcturk?p=orderbook&pairSymbol=BTCTRY&limit=100

const H = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};
const SYM = /^[A-Z0-9]{2,20}$/;
const RES = new Set(['1', '5', '15', '30', '60', '120', '240', '360', '720', '1D', '1W', '1M', '1440', '10080', '43200']);
// Tarayıcı önbelleği (sn): aynı istek kısa sürede tekrar gelirse BtcTurk'e yeniden gitmez
const TTL: Record<string, number> = { klines: 15, ticker: 5, orderbook: 2 };

const out = (status: number, body: string, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { ...H, 'Content-Type': 'application/json; charset=utf-8', ...extra } });
const bad = (msg: string) => out(400, JSON.stringify({ error: msg }));

/** İstekten BtcTurk adresini kurar; geçersizse hata metni döner. Testler için dışa açık. */
export function target(q: URLSearchParams): { url: string; ttl: number } | string {
  const p = q.get('p') || '';
  if (p === 'klines') {
    const s = q.get('symbol') || '', r = q.get('resolution') || '', f = q.get('from') || '', t = q.get('to') || '';
    if (!SYM.test(s)) return 'symbol geçersiz';
    if (!RES.has(r)) return 'resolution geçersiz';
    if (!/^\d{9,11}$/.test(f) || !/^\d{9,11}$/.test(t) || +f >= +t) return 'from/to geçersiz';
    return { url: `https://graph-api.btcturk.com/v1/klines/history?symbol=${s}&resolution=${r}&from=${f}&to=${t}`, ttl: TTL.klines };
  }
  if (p === 'ticker') {
    const s = q.get('pairSymbol');
    if (s != null && !SYM.test(s)) return 'pairSymbol geçersiz';
    return { url: 'https://api.btcturk.com/api/v2/ticker' + (s ? `?pairSymbol=${s}` : ''), ttl: TTL.ticker };
  }
  if (p === 'orderbook') {
    const s = q.get('pairSymbol') || '', n = Math.min(100, Math.max(1, +(q.get('limit') || 100) | 0));
    if (!SYM.test(s)) return 'pairSymbol geçersiz';
    return { url: `https://api.btcturk.com/api/v2/orderbook?pairSymbol=${s}&limit=${n}`, ttl: TTL.orderbook };
  }
  return 'p: klines | ticker | orderbook';
}

if (import.meta.main) Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method !== 'GET') return out(405, JSON.stringify({ error: 'yalnızca GET' }));
  const t = target(new URL(req.url).searchParams);
  if (typeof t === 'string') return bad(t);
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(t.url, { signal: ac.signal, headers: { Accept: 'application/json' } });
    const body = await r.text();
    if (!r.ok) return out(502, JSON.stringify({ error: 'BtcTurk HTTP ' + r.status }));
    return out(200, body, { 'Cache-Control': `public, max-age=${t.ttl}` });
  } catch (e) {
    return out(504, JSON.stringify({ error: (e as Error).name === 'AbortError' ? 'BtcTurk zaman aşımı' : 'BtcTurk ulaşılamadı' }));
  } finally { clearTimeout(timer); }
});
