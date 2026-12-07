import { assert, assertEquals } from 'jsr:@std/assert@1';
import { evalScan, runScans, type Bar, type Scan } from './scan.ts';
import { metrics, metricLine } from './brief.ts';

const mk = (closes: number[], vol = (i: number) => 100): Bar[] => closes.map((c, i) => ({ time: i * 900, open: closes[i - 1] ?? c, high: c * 1.001, low: c * .999, close: c, volume: vol(i), tb: vol(i) / 2 }));
const S = (when: Scan['cond']['when']): Scan => ({ id: 's', user_id: 'u', title: 't', ex: 'binancef', tf: '15m', cond: { when }, notify: true });

Deno.test('uygulamayla aynı motor: RSI, SMA, işaret koşulları', () => {
  const X = (globalThis as any).TFAExpr.create(() => ({ bars: mk([...Array(40)].map((_, i) => 100 + i)) }));
  const r = X.evalSeries('rsi(14)', new Map()); assertEquals(r[39], 100);   // sürekli yükselişte RSI 100
  const s = X.evalSeries('sma(close,5)', new Map()); assertEquals(s[39], 137);
});

Deno.test('tarama yalnızca son KAPANMIŞ mumda eşleşir', () => {
  // 40 mum yatay, sonra 41. mum (kapanmış) hacim patlaması, 42. mum oluşuyor
  const bars = mk([...Array(42)].map(() => 100), i => i === 40 ? 500 : 100);
  assert(evalScan(S([{ a: 'volume', op: '>', b: 'sma(volume,20)', k: 2 }]), bars));
  bars[40].volume = 100; bars[41].volume = 900;   // patlama oluşan mumda: sayılmaz
  assert(!evalScan(S([{ a: 'volume', op: '>', b: 'sma(volume,20)', k: 2 }]), bars));
});

Deno.test('cross_up ve hatalı ifade', () => {
  const up = mk([...Array(30)].map(() => 100).concat([90, 95, 101, 101]));   // son kapanmış mumda close SMA5'i yukarı kesiyor
  const hits = runScans([S([{ a: 'close', op: 'cross_up', b: 'sma(close,5)' }]), S([{ a: 'rsii(14)', op: '>', b: 50 }])], new Map([['BTCUSDT', up]]));
  assertEquals(hits.length, 1); assertEquals(hits[0].sym, 'BTCUSDT'); assertEquals(hits[0].px, 101);
});

Deno.test('brifing ölçümleri: 24s değişim, eğilim, en yakın dönüş noktaları', () => {
  const h1 = mk([...Array(200)].map((_, i) => 100 + 5 * Math.sin(i / 6)));
  const h4 = mk([...Array(200)].map((_, i) => 100 + i * .5));
  const m = metrics('BTCUSDT', h1, h4, { funding: 0.0001 });
  assertEquals(m.trend4h, 'yükseliş'); assert(m.near_up == null || m.near_up > m.px); assert(m.near_dn == null || m.near_dn < m.px);
  assertEquals(m.buy3, 50);
  assert(metricLine(m).includes('fonlama +%0,01'));
});
