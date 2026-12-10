import { assert, assertEquals } from 'jsr:@std/assert@1';
import { parseKline, restKline, parseAggTrade, liqRow, Recorder, klineUrls, bigThr, type FlowRow } from './recorder.ts';

const kl = (x: boolean) => JSON.stringify({ stream: 'btcusdt@kline_1m', data: { e: 'kline', s: 'BTCUSDT', k: { t: 60000, o: '100', h: '110', l: '95', c: '105', v: '10', q: '1000000', Q: '600000', n: 500, x } } });

Deno.test('kline: yalnızca kapanmış mum kaydedilir; alış $ = taker buy quote', () => {
  assertEquals(parseKline(kl(false)), null);
  const r = parseKline(kl(true))!; assertEquals(r.q, 1_000_000); assertEquals(r.b, 600_000); assertEquals(r.sym, 'BTCUSDT'); assertEquals(r.t, 60000);
  assertEquals(parseKline('bozuk'), null);
  assertEquals(parseKline(JSON.stringify({ data: { e: 'kline', s: 'X', k: { x: true, q: '10', Q: '50' } } })), null);   // alış toplamdan büyük olamaz
});

Deno.test('REST kline satırı (boşluk doldurma)', () => {
  const r = restKline('ETHUSDT', [60000, '1', '2', '0.5', '1.5', '100', 119999, '150', 42, '60', '90']);
  assertEquals([r.q, r.b, r.n, r.vol], [150, 90, 42, 100]);
});

Deno.test('aggTrade: eşik ve yön (m=true → agresif satış)', () => {
  const t = (s: string, p: number, q: number, m: boolean) => JSON.stringify({ data: { e: 'aggTrade', s, p: String(p), q: String(q), T: 5, m } });
  assertEquals(parseAggTrade(t('BTCUSDT', 60000, 2, false)), null);                 // 120 bin $ < BTC eşiği
  assertEquals(parseAggTrade(t('BTCUSDT', 60000, 5, false))!.side, 'buy');          // 300 bin $
  assertEquals(parseAggTrade(t('SOLUSDT', 150, 800, true))!.side, 'sell');          // 120 bin $ ≥ 100 bin
  assertEquals(bigThr('ETHUSDT'), 250_000);
});

Deno.test('likidasyon olayından satır: adet = $ / fiyat', () => {
  const r = liqRow({ t: 'liq', ex: 'binancef', sym: 'BTCUSDT', side: 'long', usd: 300000, px: 60000, ts: 9 });
  assertEquals([r.qty, r.side, r.t], [5, 'long', 9]);
});

Deno.test('tampon: yazınca boşalır; hata olursa kalır ve tekrar denenir', async () => {
  let fail = true; const got: number[] = [];
  const rec = new Recorder(async p => { if (fail) throw new Error('ağ'); got.push(p.flow.length + p.liq.length + p.big.length); });
  const f = (t: number): FlowRow => ({ ex: 'binancef', sym: 'X', t, o: 1, h: 1, l: 1, c: 1, vol: 1, q: 1, b: 0, n: 1 });
  rec.addFlow(f(1)); rec.addFlow(f(2)); rec.addLiq({ ex: 'binancef', sym: 'X', t: 3, side: 'long', px: 1, qty: 1, usd: 1 });
  await rec.flush(); assertEquals(rec.size, 3); assertEquals(rec.stat.fails, 1);
  fail = false; await rec.flush(); assertEquals(rec.size, 0); assertEquals(got, [3]); assertEquals(rec.stat.written.flow, 2);
});

Deno.test('tampon taşarsa en eski satırlar düşer', () => {
  const rec = new Recorder(async () => {}, 5);
  for (let t = 1; t <= 8; t++) rec.addFlow({ ex: 'binancef', sym: 'X', t, o: 1, h: 1, l: 1, c: 1, vol: 1, q: 1, b: 0, n: 1 });
  assertEquals(rec.size, 5); assertEquals(rec.stat.dropped, 3); assertEquals(rec.flow[0].t, 4);
});

Deno.test('akış adresleri: bağlantı başına en fazla 180 akış', () => {
  const syms = Array.from({ length: 250 }, (_, i) => 'S' + i + 'USDT'), u = klineUrls(syms);
  assertEquals(u.length, 2); assert(u[0].includes('s0usdt@kline_1m')); assertEquals(u[1].split('/').length - u[1].split('streams=')[0].split('/').length + 1, 70);
});
