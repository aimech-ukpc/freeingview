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

/* ---- Binance REST bölge engeli (451) → yedek kaynaklar ---- */
import { pickTop, pickBybitTop, parseBybitKlines, parseBybitOI, klines, openInterest, binanceRestOk, src } from './scan.ts';

Deno.test('pickTop: yalnızca USDT pariteleri, hacme göre', () => {
  assertEquals(pickTop([{ s: 'ETHUSDT', q: 5 }, { s: 'BTCUSDT', q: 9 }, { s: 'BTCUSDC', q: 99 }, { s: 'XYZUSDT_260327', q: 50 }, { s: 'SOLUSDT', q: 1 }], 2), ['BTCUSDT', 'ETHUSDT']);
});

Deno.test('Bybit mum ve OI biçimi Binance sırasına çevrilir', () => {
  const b = parseBybitKlines([['1700000060000', '2', '3', '1', '2.5', '10', '25'], ['1700000000000', '1', '2', '0.5', '2', '8', '16']]);
  assertEquals(b.map(x => x.time), [1700000000, 1700000060]); assertEquals(b[1], { time: 1700000060, open: 2, high: 3, low: 1, close: 2.5, volume: 10, tb: null });
  assertEquals(parseBybitOI([{ openInterest: '200', timestamp: '1700000300000' }, { openInterest: '100', timestamp: '1700000000000' }]), [{ sumOpenInterest: '100', timestamp: 1700000000000 }, { sumOpenInterest: '200', timestamp: 1700000300000 }]);
});

Deno.test('451 gelince Binance bir saat denenmez, mum ve OI Bybit\'ten gelir', async () => {
  const real = globalThis.fetch, calls: string[] = [];
  globalThis.fetch = (async (u: string) => { calls.push(String(u));
    if (String(u).includes('binance')) return new Response('restricted', { status: 451 });
    if (String(u).includes('/kline')) return Response.json({ retCode: 0, result: { list: [['1700000060000', '2', '3', '1', '2.5', '10', '25'], ['1700000000000', '1', '2', '0.5', '2', '8', '16']] } });
    return Response.json({ retCode: 0, result: { list: [{ openInterest: '200', timestamp: '1700000300000' }, { openInterest: '100', timestamp: '1700000000000' }] } });
  }) as typeof fetch;
  try {
    const b = await klines('BTCUSDT', '4h', 200);
    assertEquals(b.length, 2); assertEquals(src.binance_rest, 'engelli'); assert(!binanceRestOk());
    assert(calls[1].includes('api.bybit.com/v5/market/kline?category=linear&symbol=BTCUSDT&interval=240&limit=200'));
    await klines('ETHUSDT', '1h');   // engel hatırlanır: Binance'e ikinci istek gitmez
    assertEquals(calls.filter(u => u.includes('binance')).length, 1);
    assertEquals((await openInterest('BTCUSDT')).map(x => x.sumOpenInterest), ['100', '200']);
  } finally { globalThis.fetch = real; src.blocked_at = 0; src.binance_rest = 'deneniyor'; }
});
Deno.test('pickBybitTop: Bybit listesi, USDT sürekli vadeli, hacme göre; tarihli ve USDC hariç', () => {
  const list = [{ symbol: 'ETHUSDT', turnover24h: '5' }, { symbol: 'BTCUSDT', turnover24h: '9' }, { symbol: 'BTCPERP', turnover24h: '99' }, { symbol: 'BTCUSDT-26DEC26', turnover24h: '50' }, { symbol: 'SOLUSDT', turnover24h: '' }];
  assertEquals(pickBybitTop(list, 3), ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']);
  assertEquals(pickBybitTop(undefined as any, 3), []);
});
