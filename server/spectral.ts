// Akış süzgeci: saniyelik net akışın (alış $ − satış $) Fourier ile zaman ölçeklerine ayrılması. Tasarım: docs/akis-suzgeci.md
// Her şey nedensel (yalnızca geçmiş veri): pencere, o anın son W saniyesidir; doğrulamada geleceğe bakma hatası olmasın diye.

/* ---------- FFT (radix-2, yerinde) ---------- */
export function fft(re: Float64Array, im: Float64Array, inv = false) {
  const n = re.length; if (n & (n - 1)) throw new Error('uzunluk 2nin kuvveti olmalı');
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) { const p = i + k, q = p + h, vr = re[q] * cr - im[q] * ci, vi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - vr; im[q] = im[p] - vi; re[p] += vr; im[p] += vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/* ---------- bantlar (periyot, saniye) ---------- */
export type Band = { id: string; name: string; min: number; max: number };
export const BANDS: Band[] = [
  { id: 'hi', name: 'gürültü', min: 2, max: 10 },        // 10 sn altı: robotların al-sat gürültüsü
  { id: 'mid', name: 'algoritma', min: 10, max: 120 },   // 10 sn – 2 dk: bölünmüş emirler
  { id: 'lo', name: 'kalıcı', min: 120, max: Infinity }, // 2 dk üstü (ortalama dahil): süreğen baskı
];

/* Son W saniyelik net akışı bantlara ayırır. Kenar etkisini azaltmak için seri aynalanarak 2W'ye uzatılır (sağ kenar bozulmaz);
   her bandın ters dönüşümünden "şimdi" değeri = son `tail` saniyenin ortalaması (120 sn: sağ kenardaki dalgalanmayı bastırır). Ayrıca bant gücü payları (toplam 1). */
export function decompose(x: ArrayLike<number>, tail = 120): { now: Record<string, number>; share: Record<string, number> } {
  const W = x.length, N = 2 * W; if (N & (N - 1)) throw new Error('pencere 2nin kuvveti / 2 olmalı');
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < W; i++) { re[i] = x[i]; re[N - 1 - i] = x[i]; }   // ayna: sürekli kenar
  fft(re, im);
  const now: Record<string, number> = {}, share: Record<string, number> = {}; let tot = 0;
  for (const b of BANDS) {
    const r2 = new Float64Array(N), i2 = new Float64Array(N); let pw = 0;
    for (let k = 0; k < N; k++) { const kk = Math.min(k, N - k), per = kk ? N / kk : Infinity; if (per >= b.min && (per < b.max || b.max === Infinity)) { r2[k] = re[k]; i2[k] = im[k]; if (kk) pw += re[k] * re[k] + im[k] * im[k]; } }
    fft(r2, i2, true); let s = 0; for (let i = W - tail; i < W; i++) s += r2[i]; now[b.id] = s / tail; share[b.id] = pw; tot += pw;
  }
  for (const b of BANDS) share[b.id] = tot ? share[b.id] / tot : 0;
  return { now, share };
}

/* Koherans: iki serinin frekans başına doğrusal ilişkisi (0–1), Welch ortalamasıyla. Bant bant ortalama döner. */
export function coherence(x: ArrayLike<number>, y: ArrayLike<number>, L = 256): Record<string, number> {
  const n = Math.min(x.length, y.length), w = Float64Array.from({ length: L }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (L - 1)));
  const Sxx = new Float64Array(L / 2 + 1), Syy = new Float64Array(L / 2 + 1), Cr = new Float64Array(L / 2 + 1), Ci = new Float64Array(L / 2 + 1);
  for (let s0 = 0; s0 + L <= n; s0 += L / 2) {
    const xr = new Float64Array(L), xi = new Float64Array(L), yr = new Float64Array(L), yi = new Float64Array(L); let mx = 0, my = 0;
    for (let i = 0; i < L; i++) { mx += x[s0 + i]; my += y[s0 + i]; } mx /= L; my /= L;
    for (let i = 0; i < L; i++) { xr[i] = (x[s0 + i] - mx) * w[i]; yr[i] = (y[s0 + i] - my) * w[i]; }
    fft(xr, xi); fft(yr, yi);
    for (let k = 0; k <= L / 2; k++) { Sxx[k] += xr[k] ** 2 + xi[k] ** 2; Syy[k] += yr[k] ** 2 + yi[k] ** 2; Cr[k] += xr[k] * yr[k] + xi[k] * yi[k]; Ci[k] += xi[k] * yr[k] - xr[k] * yi[k]; }
  }
  const out: Record<string, number> = {};
  for (const b of BANDS) { let s = 0, c = 0; for (let k = 1; k <= L / 2; k++) { const per = L / k; if (per >= b.min && per < b.max && Sxx[k] && Syy[k]) { s += (Cr[k] ** 2 + Ci[k] ** 2) / (Sxx[k] * Syy[k]); c++; } } out[b.id] = c ? s / c : NaN; }
  return out;
}

/* ---------- doğrulama ölçüleri ---------- */
export function spearman(a: number[], b: number[]): number {
  const rk = (v: number[]) => { const o = v.map((x, i) => [x, i] as const).sort((p, q) => p[0] - q[0]), r = new Array(v.length);
    for (let i = 0; i < o.length;) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2; i = j + 1; } return r; };
  const ra = rk(a), rb = rk(b), n = a.length; if (n < 3) return NaN; const ma = (n - 1) / 2; let s = 0, sa = 0, sb = 0;
  for (let i = 0; i < n; i++) { s += (ra[i] - ma) * (rb[i] - ma); sa += (ra[i] - ma) ** 2; sb += (rb[i] - ma) ** 2; } return s / Math.sqrt(sa * sb);
}

/* Bir paritenin saniyelik serisinden örnekler: her `step` saniyede bir, o ana kadarki W saniyeyle özellikler; hedef, sonraki h saniyenin log getirisi.
   Özellikler: ham (son 5 dk net akış toplamı), bant değerleri (decompose.now). Fiyat eksik (0) olan noktalar atlanır. */
export type Sample = { t: number; raw: number; hi: number; mid: number; lo: number; fwd: Record<number, number> };
export function samples(net: Float64Array, px: Float64Array, t0: number, W = 512, step = 60, horizons = [300, 900]): Sample[] {
  const out: Sample[] = [], H = Math.max(...horizons);
  for (let e = W; e + H < net.length; e += step) {
    if (!(px[e - 1] > 0)) continue; const fwd: Record<number, number> = {}; let ok = true;
    for (const h of horizons) { const p2 = px[e - 1 + h]; if (!(p2 > 0)) { ok = false; break; } fwd[h] = Math.log(p2 / px[e - 1]); } if (!ok) continue;
    let raw = 0; for (let i = e - 300; i < e; i++) raw += net[i];
    const d = decompose(net.subarray(e - W, e));
    out.push({ t: t0 + e, raw, hi: d.now.hi, mid: d.now.mid, lo: d.now.lo, fwd });
  }
  return out;
}
/* Bilgi katsayısı (IC): özellik ile ileri getiri arasındaki sıra ilintisi; günlere bölünerek ortalama, t değeri ve pozitif gün oranı */
export function icReport(S: Sample[], feat: keyof Sample, h: number, day = 86400) {
  const byDay = new Map<number, Sample[]>(); for (const s of S) { const d = Math.floor(s.t / day); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d)!.push(s); }
  const ics: number[] = []; for (const L of byDay.values()) if (L.length >= 30) { const v = spearman(L.map(s => s[feat] as number), L.map(s => s.fwd[h])); if (isFinite(v)) ics.push(v); }
  const n = ics.length, m = n ? ics.reduce((a, b) => a + b, 0) / n : NaN, sd = n > 1 ? Math.sqrt(ics.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : NaN;
  return { days: n, ic: m, t: n > 1 && sd ? m / (sd / Math.sqrt(n)) : NaN, pos: n ? ics.filter(v => v > 0).length / n : NaN, all: spearman(S.map(s => s[feat] as number), S.map(s => s.fwd[h])) };
}
