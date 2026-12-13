import { assertEquals } from 'jsr:@std/assert@1';
import { parseRss, parseBsky, parseX, parseBinanceAnn, extractSyms, candleOf, clean, feedReq, Seen, parse, due, type Src } from './news.ts';

const R: Src = { id: 'cd', kind: 'rss', handle: 'https://ornek/rss', name: 'CoinDesk' };
const KNOWN = new Set(['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', '1000PEPEUSDT', 'ENAUSDT', 'XAUUSDT', 'OPUSDT']);

Deno.test('RSS ve Atom: başlık, bağlantı, zaman, kimlik; HTML ve CDATA temizlenir', () => {
  const xml = `<rss><channel><item><title><![CDATA[Bitcoin &amp; <b>ETH</b> rally]]></title><link>https://x/a</link><guid>g1</guid><pubDate>Fri, 12 Dec 2026 10:15:00 GMT</pubDate></item>
    <item><title>tarihsiz</title><link>https://x/b</link></item></channel></rss>
    <feed><entry><title>Atom başlık</title><link href="https://x/c"/><id>tag:c</id><updated>2026-12-12T11:00:00Z</updated></entry></feed>`;
  const it = parseRss(xml, R);
  assertEquals(it.length, 2);   // tarihsiz atlanır
  assertEquals(it[0], { src: 'cd', ext_id: 'g1', url: 'https://x/a', author: 'CoinDesk', title: 'Bitcoin & ETH rally', published_at: '2026-12-12T10:15:00.000Z', syms: [] });
  assertEquals([it[1].url, it[1].ext_id, it[1].published_at], ['https://x/c', 'tag:c', '2026-12-12T11:00:00.000Z']);
});

Deno.test('Bluesky: yeniden paylaşım atlanır, bağlantı kurulur', () => {
  const j = { feed: [
    { post: { uri: 'at://did:plc:1/app.bsky.feed.post/3abc', author: { handle: 'ali.bsky.social' }, record: { text: '$SOL kırdı', createdAt: '2026-12-12T09:00:00Z' } } },
    { reason: { $type: 'repost' }, post: { uri: 'at://x/y/z', author: { handle: 'b' }, record: { text: 'rp', createdAt: '2026-12-12T09:00:00Z' } } }] };
  const it = parseBsky(j, { id: 'b1', kind: 'bsky', handle: 'ali.bsky.social', name: 'Ali' });
  assertEquals(it.length, 1);
  assertEquals(it[0].url, 'https://bsky.app/profile/ali.bsky.social/post/3abc');
  assertEquals(it[0].author, '@ali.bsky.social');
});

Deno.test('X API v2 ve Binance duyuruları', () => {
  const x = parseX({ data: [{ id: '19', text: 'BTC ETF onaylandı', created_at: '2026-12-12T08:00:00.000Z' }, { id: '20', text: 'zamansız' }] }, { id: 'x1', kind: 'x', handle: '44196397', name: '@ornek' });
  assertEquals(x.length, 1); assertEquals(x[0].url, 'https://x.com/i/web/status/19');
  const b = parseBinanceAnn({ data: { catalogs: [{ articles: [{ code: 'abc', title: 'Binance Will List ENA', releaseDate: 1797066000000 }] }] } }, { id: 'bn', kind: 'binance', handle: '', name: 'Binance' });
  assertEquals(b[0].title, 'Binance Will List ENA'); assertEquals(b[0].published_at, new Date(1797066000000).toISOString());
  assertEquals(parse({ id: 'x1', kind: 'x', handle: '1', name: 'x' }, 'bozuk json'), []);
});

Deno.test('parite bulma: etiket, ad, kısaltma; yaygın sözcükler ve bilinmeyenler atlanır', () => {
  assertEquals(extractSyms('$btc ve #ETH yükseldi', KNOWN), ['BTCUSDT', 'ETHUSDT']);
  assertEquals(extractSyms('Solana ağında kesinti, Bitcoin sakin', KNOWN).sort(), ['BTCUSDT', 'SOLUSDT']);
  assertEquals(extractSyms('Altın rekor kırdı', KNOWN), ['XAUUSDT']);
  assertEquals(extractSyms('Binance will list ENA', KNOWN), ['ENAUSDT']);
  assertEquals(extractSyms('THE SEC ETF NEW ONE', KNOWN), []);
  assertEquals(extractSyms('$PEPE uçtu', KNOWN), ['1000PEPEUSDT']);
  assertEquals(extractSyms('opsiyon piyasası OPS', KNOWN), []);   // "op" sözcük içinde, OPS bilinmiyor
});

Deno.test('mum: paylaşım zamanı → mum açılışı', () => {
  assertEquals(candleOf('2026-12-12T10:14:59Z', 900), Date.parse('2026-12-12T10:00:00Z') / 1000);
  assertEquals(candleOf('2026-12-12T10:15:00Z', 900), Date.parse('2026-12-12T10:15:00Z') / 1000);
  assertEquals(candleOf('2026-12-12T10:59:00Z', 3600), Date.parse('2026-12-12T10:00:00Z') / 1000);
});

Deno.test('istek: X jetonsuz atlanır; metin kısaltılır; tekrar süzgeci', () => {
  assertEquals(feedReq({ id: 'x', kind: 'x', handle: '1', name: 'x' }), null);
  assertEquals(feedReq({ id: 'x', kind: 'x', handle: '1', name: 'x' }, 'T')!.headers.authorization, 'Bearer T');
  assertEquals(clean('a'.repeat(400)).length, 280);
  const s = new Seen(2), it = (id: string) => ({ src: 's', ext_id: id, url: '', author: '', title: 't', published_at: 'x', syms: [] });
  assertEquals(s.fresh([it('1'), it('2'), it('1')]).length, 2);
  assertEquals(s.fresh([it('3')]).length, 1);
  assertEquals(s.fresh([it('1')]).length, 1);   // kapasite 2: en eski unutuldu
});

Deno.test('Google Haberler: asıl yayıncı yazar olur, başlıktaki " - Yayıncı" kırpılır', () => {
  const xml = `<rss><channel><item><title>Bitcoin 100 bin doları aştı - Dünya</title><link>https://news.google.com/x</link><guid>gn1</guid><pubDate>Sat, 13 Dec 2026 08:00:00 GMT</pubDate><source url="https://dunya.com">Dünya</source></item></channel></rss>`;
  const it = parseRss(xml, { id: 'gn', kind: 'rss', handle: '', name: 'Google Haberler' });
  assertEquals([it[0].author, it[0].title], ['Dünya', 'Bitcoin 100 bin doları aştı']);
});

Deno.test('sıra: süresi dolan kaynaklar, en uzun bekleyen önce', () => {
  const now = Date.parse('2026-12-13T10:00:00Z'), ago = (m: number) => new Date(now - m * 60e3).toISOString();
  const srcs = [
    { id: 'r1', kind: 'rss' as const, handle: '', name: '', last_at: ago(2) },      // 5 dk dolmadı
    { id: 'r2', kind: 'rss' as const, handle: '', name: '', last_at: ago(6) },
    { id: 'b1', kind: 'bsky' as const, handle: '', name: '', last_at: ago(3) },
    { id: 'n1', kind: 'rss' as const, handle: '', name: '', last_at: null },        // hiç okunmadı
  ];
  assertEquals(due(srcs, now).map(s => s.id), ['n1', 'r2', 'b1']);
  assertEquals(due(srcs, now, 1).map(s => s.id), ['n1']);
});

Deno.test('gerçek veriden çıkan hatalar: Binance borsa adı, ARK Invest, Bitcoin Cash; tahmin sayfaları atlanır', () => {
  const K = new Set([...KNOWN, 'BNBUSDT', 'ARKUSDT', 'BCHUSDT']);
  assertEquals(extractSyms('Why Does Trump Media Keep Sending Bitcoin to Binance?', K), ['BTCUSDT']);
  assertEquals(extractSyms('ARK Invest flags Bitcoin’s drop', K), ['BTCUSDT']);
  assertEquals(extractSyms('Bitcoin Cash (USD - BCH) jumps', K), ['BCHUSDT']);
  assertEquals(extractSyms('BNB zinciri güncellendi', K), ['BNBUSDT']);
  const xml = (t: string) => `<rss><item><title>${t}</title><link>https://x</link><guid>${t}</guid><pubDate>Sat, 13 Dec 2026 08:00:00 GMT</pubDate></item></rss>`;
  const R2: Src = { id: 'g', kind: 'rss', handle: '', name: 'g' };
  assertEquals(parse(R2, xml('BTC price range on Dec 13, 2026 at 3pm EST Crypto Prediction Market')).length, 0);
  assertEquals(parse(R2, xml('United States dollar - Bitcoin Cash (USD - BCH) price chart')).length, 0);
  assertEquals(parse(R2, xml('Bitcoin hits two-year low')).length, 1);
});
