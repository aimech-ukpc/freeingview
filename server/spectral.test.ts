import { assert, assertAlmostEquals, assertEquals } from 'jsr:@std/assert@1';
import { fft, decompose, coherence, samples, icReport, spearman } from './spectral.ts';
import { SecFlow, toSeries } from './recorder.ts';
import { verdict, analyse } from './akis-dogrula.ts';

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

Deno.test('FFT ileri + geri = kendisi', () => {
  const re = Float64Array.from({ length: 64 }, (_, i) => Math.sin(i) + i % 3), im = new Float64Array(64), c = re.slice();
  fft(re, im); fft(re, im, true); for (let i = 0; i < 64; i++) assertAlmostEquals(re[i], c[i], 1e-9);
});

Deno.test('bant ayrımı: 5 sn gürültüye, 30 sn algoritmaya, 6 dk kalıcıya düşer', () => {
  const W = 512, wave = (per: number) => Float64Array.from({ length: W }, (_, i) => Math.sin(2 * Math.PI * i / per));
  assert(decompose(wave(5)).share.hi > .9); assert(decompose(wave(30)).share.mid > .9); assert(decompose(wave(360)).share.lo > .9);
  // sabit net alış: tamamı kalıcı bantta ve "şimdi" değeri o sabit
  const d = decompose(new Float64Array(W).fill(1000)); assertAlmostEquals(d.now.lo, 1000, 1); assertAlmostEquals(d.now.hi, 0, 1);
});

Deno.test('koherans: yalnızca algoritma bandında ilişkili iki seri', () => {
  const r = rng(3), n = 4096, x = new Float64Array(n), y = new Float64Array(n);
  for (let i = 0; i < n; i++) { const s = Math.sin(2 * Math.PI * i / 40) * 3; x[i] = s + gauss(r); y[i] = s + gauss(r); }
  const c = coherence(x, y, 256); assert(c.mid > c.hi + .1, JSON.stringify(c));
});

/* sahte piyasa: net akış = yavaş, kalıcı bileşen (AR, yarı ömür ~2 dk) + hızlı gürültü (+ isteğe bağlı ~70 sn'lik algoritma ritmi);
   drive ise fiyat yalnızca kalıcı bileşenle sürüklenir. Ritim fiyatı taşımaz. */
function market(seed: number, drive: boolean, rhythm = 0, days = 3) {
  const r = rng(seed), n = days * 86400, net = new Float64Array(n), px = new Float64Array(n), slow = new Float64Array(n); let s = 0, p = 100, ph = 0;
  for (let i = 0; i < n; i++) { s = .995 * s + gauss(r) * 30; slow[i] = s; ph += 2 * Math.PI / (70 + 6 * Math.sin(i / 5000)); net[i] = s + gauss(r) * 6000 + rhythm * Math.sin(ph);
    p *= Math.exp((drive ? s * 3e-8 : 0) + gauss(r) * 2e-4); px[i] = p; }
  return { net, px, slow };
}
const ic = (m: ReturnType<typeof market>, f: 'raw' | 'lo' | 'hi' | 'mid') => icReport(samples(m.net, m.px, 0, 512, 60, [300, 900]), f, 900).all;
/* takip: o anki gerçek kalıcı bileşenle ilinti (Fourier "lo" ve son 120 / 300 sn toplamı) */
function track(m: ReturnType<typeof market>) {
  const T: number[] = [], L: number[] = [], A: number[] = [], B: number[] = [];
  for (let e = 1100; e < 86400; e += 60) { T.push(m.slow[e - 1]); L.push(decompose(m.net.subarray(e - 512, e)).now.lo);
    let a = 0, b = 0; for (let i = e - 300; i < e; i++){ a += m.net[i]; if (i >= e - 120) b += m.net[i]; } A.push(a); B.push(b); }
  const c = (x: number[]) => { const n = x.length, mx = x.reduce((p, q) => p + q, 0) / n, mt = T.reduce((p, q) => p + q, 0) / n; let s = 0, vx = 0, vt = 0; for (let i = 0; i < n; i++){ s += (x[i] - mx) * (T[i] - mt); vx += (x[i] - mx) ** 2; vt += (T[i] - mt) ** 2; } return s / Math.sqrt(vx * vt); };
  return { lo: c(L), s300: c(A), s120: c(B) };
}

Deno.test('doğrulama: rastgele akışta hiçbir özellik fiyatı açıklamaz', () => {
  const z = market(12, false); assert(Math.abs(ic(z, 'lo')) < .06); assert(Math.abs(ic(z, 'raw')) < .06);
});
Deno.test('doğrulama: fiyatı kalıcı akış sürüyorsa hem kalıcı bant hem ham akış bunu yakalar, gürültü bandı yakalamaz', () => {
  const m = market(11, true); assert(ic(m, 'lo') > .03 && ic(m, 'raw') > .03); assert(Math.abs(ic(m, 'hi')) < .03);
});
Deno.test('takip: ritim yokken Fourier bandı basit toplamla aynı düzeyde; ritim varken ikisini de geçer', () => {
  const a = track(market(11, false, 0, 1)); assert(Math.abs(a.lo - Math.max(a.s120, a.s300)) < .05, JSON.stringify(a));
  const b = track(market(11, false, 10000, 1)); assert(b.lo > b.s300 && b.lo > b.s120 + .05, JSON.stringify(b));   // fark küçük: Fourier'in üstünlüğü ancak ritim güçlüyse belirgin
});

Deno.test('karar: eşikler', () => {
  const g = (ic: number, t = 3, pos = .8) => ({ days: 7, ic, t, pos, all: ic });
  assertEquals(verdict({ A: { 'lo@900': g(.06), 'raw@900': g(.02) }, B: { 'lo@900': g(.05), 'raw@900': g(.01) } }).pass, true);
  assertEquals(verdict({ A: { 'lo@900': g(.03), 'raw@900': g(.025) } }).pass, false);   // ham akıştan farkı yok
  assertEquals(verdict({ A: { 'lo@900': g(.06, 1.2) } , }).pass, false);                // ham yok / anlamsız
  assertAlmostEquals(spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1, 1e-12);
});

Deno.test('saniyelik kayıt: dakika satırı, boş saniyede fiyat taşınır, sıralı seriye dönüşür', () => {
  const f = new SecFlow(), m0 = 1797066000000;
  f.add({ sym: 'BTCUSDT', t: m0 + 1500, px: 100, usd: 500, buy: true });
  f.add({ sym: 'BTCUSDT', t: m0 + 1700, px: 101, usd: 200, buy: false });
  f.add({ sym: 'BTCUSDT', t: m0 + 30000, px: 102, usd: 50, buy: true });
  f.tick(m0 + 61000); assertEquals(f.out.length, 0);   // dakika bitti ama 2 sn pay
  f.tick(m0 + 62500); const [r] = f.take();
  assertEquals([r.b[1], r.s[1], r.n[1], r.c[0], r.c[1], r.c[29], r.c[30], r.c[59]], [500, 200, 2, 0, 101, 101, 102, 102]);
  f.add({ sym: 'BTCUSDT', t: m0 + 120000 + 5000, px: 103, usd: 10, buy: false }); f.tick(m0 + 183000); const [r2] = f.take();
  assertEquals(r2.c[0], 102);   // önceki dakikanın fiyatı taşındı
  const s = toSeries([r2, r]); assertEquals(s.net.length, 180); assertEquals(s.net[1], 300); assertEquals(s.px[90], 0);   // aradaki boş dakika
  assertEquals(analyse([r, r2]).n, 0);   // az veri: örnek yok, hata yok
});
