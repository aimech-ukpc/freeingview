import { assert, assertEquals, assertRejects } from 'jsr:@std/assert@1';
import { adaylar, ekListe, mumlar, saatlik, Sicak, SINIR } from './sicak.ts';
const H = 3600e3, N = 500000 * H + 13 * 60e3, yan = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s });
const tik = (symbol: string, h: number) => ({ symbol, highPrice: String(h), lowPrice: '1' });

Deno.test('adaylar: oranı aşan USDT pariteleri, en hareketli önce; ek liste temizlenir', () => {
  assertEquals(adaylar([tik('AUSDT', 1.1), tik('BBUSDT', 1.3), tik('CCUSDT', 2), tik('CCUSDC', 3), { symbol: 'ZZUSDT', highPrice: '1', lowPrice: '0' }]), ['CCUSDT', 'BBUSDT']);
  assertEquals(ekListe('homeusdt,HOMEUSDT,../x,BTC&y=1,DIAUSDT'), ['HOMEUSDT', 'DIAUSDT']);
  assertEquals(ekListe([...Array(99)].map((_, i) => `A${i}BUSDT`).join()).length, SINIR.ek);
});
Deno.test('oluşan mum verilmez; saatlik değer kapanıştan 5 dk öncesi', () => {
  const s = Math.floor(N / H) * H; assertEquals(mumlar([[s - H, 1, 2, 1, 2, 9, 0, 50, 4, 9, 20], [s, 1, 2, 1, 2, 9, 0, 50, 4, 9, 20]], N), [[s - H, 1, 2, 1, 2, 50, 4, 20]]);
  const a = new Map([[s - 300e3, 5], [s, 9]]), b = new Map([[s - 900e3, 7]]);
  assertEquals(saatlik([a, b], N), [[s, 5, 7]]);   // s anındaki 9 gelecekten: kullanılmaz
});
const sahte = (log: string[], dur = 200) => (p: string) => { log.push(p);
  if (p.includes('ticker')) return Promise.resolve(yan([tik('HOTUSDT', 1.5)]));
  if (p.includes('klines')) return Promise.resolve(dur === 200 ? yan([[Math.floor(N / H) * H - H, 1, 2, 1, 2, 9, 0, 50, 4, 9, 20]]) : yan({}, dur));
  if (p.includes('fundingRate')) return Promise.resolve(yan([{ fundingTime: 1, fundingRate: '0.01' }]));
  return Promise.resolve(yan([{ timestamp: Math.floor(N / H) * H - 300e3, sumOpenInterest: '3', longShortRatio: '1.5', buySellRatio: '0.9' }])); };
Deno.test('saatte bir çekilir, aynı anda gelen çağrılar isteği katlamaz', async () => {
  const log: string[] = [], S = new Sicak(sahte(log), () => N); const [a, b] = await Promise.all([S.oku(['DIAUSDT']), S.oku([])]);
  assertEquals(Object.keys(a.coin).sort(), ['BTCUSDT', 'DIAUSDT', 'HOTUSDT']); assertEquals(a.coin.HOTUSDT.p, [[Math.floor(N / H) * H, 3, 1.5, 1.5, .9]]); assert(b.coin.HOTUSDT);
  assertEquals(log.length, 1 + 3 * 6);
});
Deno.test('hız sınırında 10 dk istek atılmaz; REST kapalıysa hata döner', async () => {
  const log: string[] = [], S = new Sicak(sahte(log, 429), () => N); assertEquals((await S.oku([])).coin, {}); const n = log.length; await S.oku([]); assertEquals(log.length, n);
  await assertRejects(() => new Sicak(() => Promise.resolve(null), () => N).oku([]));
});
Deno.test('dakika: 45 sn bellek, parite ve istek sınırı, hatalı parite atlanır', async () => {
  let t = N; const log: string[] = [], S = new Sicak(p => { log.push(p); return Promise.resolve(p.includes('KOTUUSDT') ? yan({}, 400) : yan([[t, '1', '2', '1', '1.5', 9, 0, '50', 4, 9, 20]])); }, () => t);
  const d = await S.dakika(['AAUSDT', 'KOTUUSDT']); assertEquals(d.coin, { AAUSDT: [[t, 1, 2, 1, 1.5, 50]] }); await S.dakika(['AAUSDT']); assertEquals(log.length, 2);
  t += 46e3; await S.dakika(['AAUSDT']); assertEquals(log.length, 3);
  const cok = [...Array(60)].map((_, i) => `B${i}BUSDT`); t += 60e3; const n = log.length; assertEquals(Object.keys((await S.dakika(cok)).coin).length, SINIR.dakikaCoin);
  for (let i = 1; i < 5; i++) await S.dakika(cok.slice(i * 12)); assertEquals(log.length - n, SINIR.dakikalik);
});
