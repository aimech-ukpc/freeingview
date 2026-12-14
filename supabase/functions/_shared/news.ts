// Haber / paylaşım takibi (tasarım: docs/haber-modulu.md). news-run (Supabase) ve iş sunucusu ortak kullanır.
// Saf kısım (kaynak adresleri, ayrıştırıcılar, parite bulma, mum hesabı) test edilir; ağ ve veritabanı main.ts'te.

export type Kind = 'rss' | 'bsky' | 'x' | 'binance';
export type Src = { id: string; kind: Kind; handle: string; name: string; lang?: string };
export type Item = { src: string; ext_id: string; url: string; author: string; title: string; published_at: string; syms: string[] };

/* Kaynak türüne göre istek. X resmî API'si ücretli: jeton yoksa X kaynakları atlanır (null). handle: X'te sayısal kullanıcı kimliği. */
export function feedReq(s: Src, xBearer = ''): { url: string; headers: Record<string, string> } | null {
  const ua = { 'user-agent': 'Gogili-news/1.0' };
  switch (s.kind) {
    case 'rss': return { url: s.handle, headers: ua };
    case 'bsky': return { url: `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(s.handle)}&limit=30&filter=posts_no_replies`, headers: ua };
    case 'x': return xBearer ? { url: `https://api.x.com/2/users/${encodeURIComponent(s.handle)}/tweets?max_results=20&exclude=replies,retweets&tweet.fields=created_at`, headers: { ...ua, authorization: 'Bearer ' + xBearer } } : null;
    case 'binance': return { url: 'https://www.binance.com/bapi/composite/v1/public/cms/article/list/query?type=1&pageNo=1&pageSize=20', headers: ua };
  }
}
/* yoklama sıklığı (ms): X ücretli olduğu için seyrek */
export const pollEvery = (k: Kind) => ({ rss: 5, bsky: 2, x: 15, binance: 3 }[k]) * 60e3;

/* ---------- metin ---------- */
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function clean(s: string, max = 280): string {
  const t = String(s ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
}
const iso = (v: unknown) => { const d = new Date(typeof v === 'number' ? v : String(v ?? '')); return isNaN(+d) ? '' : d.toISOString(); };
const tag = (x: string, name: string) => { const m = x.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')); return m ? m[1] : ''; };

/* ---------- ayrıştırıcılar: her biri Item[] döner (syms boş; parite bulma ayrı) ---------- */
/* RSS 2.0 <item> ve Atom <entry>. Yalnızca başlık + bağlantı saklanır (içerik telifli olabilir). */
export function parseRss(xml: string, s: Src): Item[] {
  const out: Item[] = [];
  for (const blk of String(xml).match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? []) {
    const title = clean(tag(blk, 'title'), 300);
    const link = clean(tag(blk, 'link')) || (blk.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '');
    const when = iso(clean(tag(blk, 'pubDate') || tag(blk, 'published') || tag(blk, 'updated') || tag(blk, 'dc:date')));
    const id = clean(tag(blk, 'guid') || tag(blk, 'id')) || link;
    const via = clean(tag(blk, 'source'), 80);   // Google Haberler: asıl yayıncı
    if (title && when && id) out.push({ src: s.id, ext_id: id.slice(0, 300), url: link, author: via || s.name, title: via && title.endsWith(' - ' + via) ? title.slice(0, -via.length - 3) : title, published_at: when, syms: [] });
  }
  return out;
}
/* Bluesky getAuthorFeed: yeniden paylaşımlar (reason) atlanır */
export function parseBsky(j: any, s: Src): Item[] {
  return (j?.feed ?? []).filter((f: any) => !f.reason && f.post?.record?.text).map((f: any) => {
    const p = f.post, rkey = String(p.uri).split('/').pop();
    return { src: s.id, ext_id: String(p.uri), url: `https://bsky.app/profile/${p.author?.handle ?? s.handle}/post/${rkey}`, author: '@' + (p.author?.handle ?? s.handle),
      title: clean(p.record.text), published_at: iso(p.record.createdAt || p.indexedAt), syms: [] };
  }).filter((x: Item) => x.published_at);
}
/* X API v2 /users/:id/tweets */
export function parseX(j: any, s: Src): Item[] {
  return (j?.data ?? []).filter((t: any) => t.id && t.text && t.created_at).map((t: any) => ({ src: s.id, ext_id: String(t.id), url: `https://x.com/i/web/status/${t.id}`,
    author: s.name, title: clean(t.text), published_at: iso(t.created_at), syms: [] }));
}
/* Binance duyuruları (resmî olmayan uç; yapısı değişebilir) */
export function parseBinanceAnn(j: any, s: Src): Item[] {
  const arts = (j?.data?.catalogs ?? []).flatMap((c: any) => c.articles ?? []);
  return arts.filter((a: any) => a.code && a.title && a.releaseDate).map((a: any) => ({ src: s.id, ext_id: String(a.code),
    url: `https://www.binance.com/tr/support/announcement/${a.code}`, author: 'Binance', title: clean(a.title, 300), published_at: iso(+a.releaseDate), syms: [] }));
}
/* otomatik üretilen fiyat/tahmin sayfaları haber değildir */
export const NOISE = /prediction market|price (chart|today|prediction)\b|\bprice range on\b|fiyat tahmini/i;
export function parse(s: Src, body: string): Item[] { return parseAll(s, body).filter(i => !NOISE.test(i.title)); }
function parseAll(s: Src, body: string): Item[] {
  if (s.kind === 'rss') return parseRss(body, s);
  let j: any; try { j = JSON.parse(body); } catch { return []; }
  return s.kind === 'bsky' ? parseBsky(j, s) : s.kind === 'x' ? parseX(j, s) : parseBinanceAnn(j, s);
}

/* ---------- parite bulma ----------
   1) $BTC / #ETH etiketleri  2) adlar (bitcoin, ethereum, …)  3) büyük harfle yazılmış 3+ harfli kısaltmalar (yalnızca bilinen parite listesinde ve yasak sözcüklerde değilse).
   known: Binance Vadeli USDT pariteleri (BTCUSDT…). Sonuç: parite adları, en fazla 5. */
const NAMES: Record<string, string> = { bitcoin: 'BTC', btc: 'BTC', ethereum: 'ETH', ether: 'ETH', solana: 'SOL', ripple: 'XRP', dogecoin: 'DOGE', cardano: 'ADA', avalanche: 'AVAX',
  chainlink: 'LINK', polkadot: 'DOT', litecoin: 'LTC', toncoin: 'TON', tron: 'TRX', bnb: 'BNB', 'bitcoin cash': 'BCH', sui: 'SUI', pepe: '1000PEPE', shiba: '1000SHIB', altın: 'XAU', gold: 'XAU', gümüş: 'XAG', silver: 'XAG' };
const STOP = new Set(['THE', 'AND', 'FOR', 'NOT', 'ALL', 'NEW', 'NOW', 'ONE', 'TOP', 'CEO', 'SEC', 'ETF', 'USD', 'USA', 'API', 'NFT', 'DAO', 'FED', 'CPI', 'GDP', 'ATH', 'BUY', 'OUT', 'BIG', 'WIN', 'ANY', 'HIGH', 'LOW', 'TL', 'AI', 'ARK']);   // ARK: çoğunlukla ARK Invest
export function extractSyms(text: string, known: Set<string>): string[] {
  const out: string[] = [], add = (b: string) => { for (const sym of [b + 'USDT', '1000' + b + 'USDT']) if (known.has(sym) && !out.includes(sym)) { out.push(sym); return; } };
  for (const m of text.matchAll(/[$#]([A-Za-z][A-Za-z0-9]{1,9})\b/g)) add(m[1].toUpperCase());
  const low = text.toLocaleLowerCase('tr'), noCash = low.replace(/bitcoin cash/g, ' ');   // Bitcoin Cash, BTC değil
  for (const [w, b] of Object.entries(NAMES)) if (new RegExp(`(^|[^a-zçğıöşü])${w}([^a-zçğıöşü]|$)`).test(w === 'bitcoin cash' ? low : noCash)) { const k = b + 'USDT'; if (known.has(k) && !out.includes(k)) out.push(k); }
  for (const m of text.matchAll(/\b([A-Z][A-Z0-9]{2,9})\b/g)) if (!STOP.has(m[1])) add(m[1]);
  return out.slice(0, 5);
}

/* ---------- mum ---------- */
/* Paylaşımın düştüğü mumun açılış zamanı (sn). Grafik bu zamanla eşleştirir; tf saniye cinsinden (60, 900, 3600 …). */
export const candleOf = (iso: string, tfSec: number) => Math.floor(Date.parse(iso) / 1000 / tfSec) * tfSec;

/* ---------- tekrar süzgeci: son 5000 kimlik (veritabanı da (src, ext_id) ile tekrar yazmaz) ---------- */
export class Seen {
  private s = new Set<string>(); private q: string[] = [];
  constructor(private cap = 5000) {}
  fresh(items: Item[]): Item[] {
    return items.filter(i => { const k = i.src + '|' + i.ext_id; if (this.s.has(k)) return false; this.s.add(k); this.q.push(k); if (this.q.length > this.cap) this.s.delete(this.q.shift()!); return true; });
  }
}

/* Sırası gelen kaynaklar: son okumadan bu yana pollEvery geçmiş olanlar (en fazla n tane, en uzun bekleyen önce) */
export function due<T extends Src & { last_at?: string | null }>(srcs: T[], now = Date.now(), n = 12): T[] {
  const wait = (s: T) => now - (s.last_at ? Date.parse(s.last_at) : 0);
  return srcs.filter(s => wait(s) >= pollEvery(s.kind) - 20e3).sort((a, b) => wait(b) - wait(a)).slice(0, n);
}
