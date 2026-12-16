import { assert, assertEquals, assertAlmostEquals } from 'jsr:@std/assert@1';
import { daySeries, quality, welchDay, slopeFit, entropyFlatness, fano, rhythms, leadLag, flowIC, verdictDays } from './lab.ts';
import type { SecRow } from './recorder.ts';

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function poisson(r: () => number, lam: number) { let k = 0, p = 1; const L = Math.exp(-lam); do { k++; p *= r(); } while (p > L); return k - 1; }
const T0 = Date.parse('2026-12-15T00:00:00Z') / 1000;
const all = (n: number) => new Uint8Array(n).fill(1);

Deno.test('günlük seri ve kalite: kayıtlı dakikalar, boşluk sayısı', () => {
  const row = (m: number): SecRow => ({ sym: 'BTCUSDT', t: (T0 + m * 60) * 1000, b: Array(60).fill(10), s: Array(60).fill(4), n: Array(60).fill(2), c: Array(60).fill(100) });
  const d = daySeries([row(0), row(1), row(5)], T0, T0 + 600);
  assertEquals([d.net[0], d.cnt[61], d.px[300], d.has[120]], [6, 2, 100, 0]);
  const q = quality(d.has, d.cnt); assertEquals([q.recorded_s, q.trades, q.gaps], [180, 360, 2]); assertAlmostEquals(q.coverage, .3, 1e-9);
});

Deno.test('spektral: Poisson akışta β ≈ 0, entropi ≈ 1, Fano ≈ 1; kalıcı akışta β > 0,8', () => {
  const r = rng(5), n = 20000, x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = poisson(r, 4);
  const w = welchDay(x, all(n)), s = slopeFit(w.P, w.L)!; assert(Math.abs(s.beta) < .2, 'β ' + s.beta); assert(w.K > 50);
  assert(entropyFlatness(w.P, w.L).entropy > .95); assertAlmostEquals(fano(x, all(n)), 1, .1);
  const y = new Float64Array(n); let a = 0; for (let i = 0; i < n; i++) { a = .995 * a + (r() - .5); y[i] = poisson(r, Math.exp(1.5 + a)); }
  const s2 = slopeFit(welchDay(y, all(n)).P, 512)!; assert(s2.beta > .8, 'β ' + s2.beta);
  assert(fano(y, all(n)) > 2);
});

Deno.test('eksik dakika içeren segment spektruma girmez', () => {
  const r = rng(6), n = 4096, x = new Float64Array(n), h = all(n); for (let i = 0; i < n; i++) x[i] = poisson(r, 3); for (let i = 1000; i < 1060; i++) h[i] = 0;
  assert(welchDay(x, h).K < welchDay(x, all(n)).K);
});

Deno.test('ritim: 20 sn patlamaları pencerelerin çoğunda bulunur; rastgelede bulunmaz', () => {
  const r = rng(7), n = 8192, x = new Float64Array(n), z = new Float64Array(n); for (let i = 0; i < n; i++) { x[i] = poisson(r, 3) + (i % 20 === 0 ? 25 : 0); z[i] = poisson(r, 3); }
  const a = rhythms(x, all(n)); assertEquals(a.top[0].per, 20); assert(a.top[0].share > .8, JSON.stringify(a));
  const b = rhythms(z, all(n)); assert(!b.top.length || b.top[0].share < .2, JSON.stringify(b));
});

Deno.test('öncü-takipçi: ikinci parite 3 sn geriden', () => {
  const r = rng(8), n = 6000, a = new Float64Array(n), b = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = poisson(r, 5 + 4 * Math.sin(i / 7) ** 2);
  for (let i = 3; i < n; i++) b[i] = a[i - 3] + poisson(r, 1);
  const L = leadLag(a, b, all(n), all(n))!; assertEquals(L.lag, 3); assert(L.r > .3);
});

Deno.test('akış süzgeci IC: kayıtlı örnek sayısı ve alanlar; eksik kayıtta örnek düşer', () => {
  const r = rng(9), n = 86400 + 1200, net = new Float64Array(n), px = new Float64Array(n); let p = 100; for (let i = 0; i < n; i++) { net[i] = (r() - .5) * 1000; p *= 1 + (r() - .5) * 1e-4; px[i] = p; }
  const full = flowIC(net, px, all(n), T0); assert(full.n > 1300 && Number.isFinite(full['lo@900']), JSON.stringify(full));
  const h = all(n); for (let i = 0; i < 43200; i++) h[i] = 0; assert(flowIC(net, px, h, T0).n < full.n * .55);
});

Deno.test('karar: 7 gün dolmadan hazır değil; eşikler', () => {
  const day = (sym: string, lo: number, raw: number) => ({ sym, ic: { n: 1000, 'lo@900': lo, 'raw@900': raw } });
  const six = Array.from({ length: 6 }, (_, i) => day('BTCUSDT', .05 + i * .002, .01)); assertEquals(verdictDays(six).ready, false);
  const v = verdictDays([...six, day('BTCUSDT', .06, .01)]); assertEquals([v.ready, v.pass], [true, true]);
  const w = verdictDays(Array.from({ length: 7 }, (_, i) => day('ETHUSDT', i % 2 ? .05 : -.04, .0))); assertEquals(w.pass, false);
});
