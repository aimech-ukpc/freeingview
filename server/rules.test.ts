import { assert, assertEquals } from 'jsr:@std/assert@1';
import { Engine, type Rule } from './rules.ts';
import { parseBinance, parseBybit } from './events.ts';

const R = (o: Partial<Rule>): Rule => ({ id: 'r' + Math.random(), user_id: 'u', ex: 'binancef', sym: 'BTCUSDT', kind: 'liq', params: {}, cool_min: 1, ...o });
const clock = { t: 1_000_000 }; const E = () => new Engine(() => clock.t);

Deno.test('Binance mesajları: likidasyon yönü, fiyat, fonlama', () => {
  const liq = parseBinance(JSON.stringify({ stream: '!forceOrder@arr', data: { e: 'forceOrder', E: 5, o: { s: 'BTCUSDT', S: 'SELL', ap: '60000', p: '59990', z: '5', q: '5', T: 7 } } }));
  assertEquals(liq, [{ t: 'liq', ex: 'binancef', sym: 'BTCUSDT', side: 'long', usd: 300000, px: 60000, ts: 7 }]);
  const mt = parseBinance(JSON.stringify({ stream: '!miniTicker@arr', data: [{ e: '24hrMiniTicker', E: 9, s: 'ETHUSDT', c: '3000.5' }] }));
  assertEquals(mt[0], { t: 'px', ex: 'binancef', sym: 'ETHUSDT', px: 3000.5, ts: 9 });
  const mp = parseBinance(JSON.stringify({ data: [{ e: 'markPriceUpdate', E: 1, s: 'X', r: '0.00075' }, { e: 'markPriceUpdate', E: 1, s: 'Y', r: '' }] }));
  assertEquals(mp.length, 1); assertEquals(mp[0].t, 'fund');
  assertEquals(parseBinance('bozuk'), []);
});

Deno.test('Bybit: likidasyon Buy = long kapandı; tickers farkından OI olayı', () => {
  const l = parseBybit(JSON.stringify({ topic: 'allLiquidation.SOLUSDT', data: [{ s: 'SOLUSDT', S: 'Buy', p: '150', v: '1000', T: 3 }] }));
  assertEquals(l[0], { t: 'liq', ex: 'bybitl', sym: 'SOLUSDT', side: 'long', usd: 150000, px: 150, ts: 3 });
  parseBybit(JSON.stringify({ topic: 'tickers.SOLUSDT', ts: 10, data: { symbol: 'SOLUSDT', lastPrice: '150' } }));
  const t = parseBybit(JSON.stringify({ topic: 'tickers.SOLUSDT', ts: 11, data: { symbol: 'SOLUSDT', openInterest: '5000' } }));
  assertEquals(t.find(e => e.t === 'oi'), { t: 'oi', ex: 'bybitl', sym: 'SOLUSDT', oi: 5000, px: 150, ts: 11 });
});

Deno.test('liq: eşik ve yön; yerel fren tekrar tetiği önler', () => {
  const e = E(); e.setRules([R({ kind: 'liq', params: { min_usd: 250000, side: 'long' } })]);
  const ev = (usd: number, side: 'long' | 'short') => ({ t: 'liq' as const, ex: 'binancef' as const, sym: 'BTCUSDT', side, usd, px: 60000, ts: clock.t });
  assertEquals(e.on(ev(100000, 'long')).length, 0);
  assertEquals(e.on(ev(300000, 'short')).length, 0);
  const h = e.on(ev(300000, 'long')); assertEquals(h.length, 1); assert(h[0].title.includes('$300 bin'));
  assertEquals(e.on(ev(900000, 'long')).length, 0);             // bekleme
  clock.t += 61_000; assertEquals(e.on(ev(900000, 'long')).length, 1);
});

Deno.test('liq_sum: pencere içindeki toplam', () => {
  const e = E(); e.setRules([R({ kind: 'liq_sum', params: { min_usd: 1e6, win_sec: 60 } })]);
  const at = (dt: number, usd: number) => e.on({ t: 'liq', ex: 'binancef', sym: 'BTCUSDT', side: 'long', usd, px: 1, ts: clock.t + dt });
  assertEquals(at(0, 400000).length, 0);
  assertEquals(at(70_000, 400000).length, 0);   // ilki pencere dışında kaldı
  assertEquals(at(80_000, 700000).length, 1);   // 400k + 700k
});

Deno.test('move: pencerede yüzde değişim, pencerenin yarısı dolmadan tetik yok', () => {
  const e = E(); e.setRules([R({ kind: 'move', params: { pct: 1, win_sec: 60 } })]); const t0 = clock.t;
  const px = (dt: number, p: number) => e.on({ t: 'px', ex: 'binancef', sym: 'BTCUSDT', px: p, ts: t0 + dt });
  assertEquals(px(0, 100).length, 0);
  assertEquals(px(10_000, 102).length, 0);      // 10 sn: yarım pencere dolmadı
  assertEquals(px(40_000, 100.5).length, 0);    // %0,5
  const h = px(45_000, 98.9); assertEquals(h.length, 1); assert(h[0].title.includes('−%1,10'));
});

Deno.test('funding: mutlak eşik', () => {
  const e = E(); e.setRules([R({ kind: 'funding', params: { abs_pct: 0.05 } })]);
  assertEquals(e.on({ t: 'fund', ex: 'binancef', sym: 'BTCUSDT', rate: 0.0001, ts: clock.t }).length, 0);
  assertEquals(e.on({ t: 'fund', ex: 'binancef', sym: 'BTCUSDT', rate: -0.0008, ts: clock.t }).length, 1);
});

Deno.test('oi ve oi_regime', () => {
  const e = E(); e.setRules([R({ id: 'a', kind: 'oi', params: { pct: 2, win_min: 10 } }), R({ id: 'b', kind: 'oi_regime' })]); const t0 = clock.t;
  const oi = (min: number, o: number, p: number) => e.on({ t: 'oi', ex: 'binancef', sym: 'BTCUSDT', oi: o, px: p, ts: t0 + min * 60e3 });
  oi(0, 1000, 100); oi(5, 1010, 101);                       // fiyat ↑ OI ↑ : long girişi (ilk rejim, bildirim yok)
  const h1 = oi(6, 1025, 101.5); assert(h1.some(h => h.rule.id === 'a'));   // %2,5
  const h2 = oi(12, 990, 102); assert(h2.some(h => h.rule.id === 'b' && h.title.includes('short kapanışı')));
});

Deno.test('kurala bağlı olmayan pariteler yok sayılır, symsFor süzer', () => {
  const e = E(); e.setRules([R({ sym: 'ETHUSDT', kind: 'oi' }), R({ ex: 'bybitl', sym: 'SOLUSDT', kind: 'liq' })]);
  assertEquals(e.on({ t: 'liq', ex: 'binancef', sym: 'XRPUSDT', side: 'long', usd: 1e9, px: 1, ts: 0 }).length, 0);
  assertEquals(e.symsFor('binancef', ['oi', 'oi_regime']), ['ETHUSDT']);
  assertEquals(e.symsFor('bybitl'), ['SOLUSDT']);
});

Deno.test('coin-margined likidasyon: kontrat adedi dolar kontrat büyüklüğüyle çarpılır', () => {
  const ev = (s: string, z: string) => parseBinance(JSON.stringify({ data: { e: 'forceOrder', E: 5, o: { s, S: 'SELL', ap: '43414.3', z, T: 7 } } }))[0] as { usd: number };
  assertEquals(ev('BTCUSD_PERP', '7039').usd, 703_900);
  assertEquals(ev('ETHUSD_PERP', '50').usd, 500);
  assertEquals(ev('BTCUSD_260327', '3').usd, 300);
  assertEquals(Math.round(ev('BTCUSDT', '2').usd), 86_829);
});
