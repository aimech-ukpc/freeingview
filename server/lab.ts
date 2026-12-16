// Laboratuvar günlük hesapları (tasarım: docs/arastirma-lab.md). Saf fonksiyonlar; veritabanı ve zamanlama main.ts'te.
// Bir UTC günü için, parite başına: veri kalitesi, akış süzgeci bilgi katsayıları (IC), spektral özet; BTC–ETH öncü-takipçi.
import { fft, samples, spearman, type Sample } from './spectral.ts';
import type { SecRow } from './recorder.ts';

export const DAY = 86400;

/* Satırlardan [from, to) aralığında saniyelik diziler. Kayıtlı dakikalar `has` ile işaretlenir; boş dakikalar 0 akış, fiyat 0. */
export function daySeries(rows: SecRow[], from: number, to: number) {
  const n = to - from, net = new Float64Array(n), cnt = new Float64Array(n), px = new Float64Array(n), has = new Uint8Array(n);
  for (const r of rows) { const o = Math.round(r.t / 1000) - from; if (o < 0 || o + 60 > n) continue;
    for (let i = 0; i < 60; i++) { net[o + i] = r.b[i] - r.s[i]; cnt[o + i] = r.n[i]; px[o + i] = r.c[i]; has[o + i] = 1; } }
  return { net, cnt, px, has };
}

/* ---------- kalite ---------- */
export function quality(has: Uint8Array, cnt: Float64Array, upto = has.length) {
  let rec = 0, trades = 0, empty = 0, runs = 0, prev = 1; for (let i = 0; i < upto; i++) { if (has[i]) { rec++; trades += cnt[i]; if (!cnt[i]) empty++; } if (!has[i] && prev) runs++; prev = has[i]; }
  return { coverage: rec / upto, recorded_s: rec, trades, empty_s: empty, gaps: runs };
}

/* ---------- spektral özet (işlem sayısı, log1p, ortalaması çıkarılmış) ---------- */
const hann = (L: number) => Float64Array.from({ length: L }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (L - 1)));
function prepSeg(x: ArrayLike<number>, s0: number, L: number) { const y = new Float64Array(L); let m = 0; for (let i = 0; i < L; i++) { y[i] = Math.log1p(x[s0 + i]); m += y[i]; } m /= L; for (let i = 0; i < L; i++) y[i] -= m; return y; }
/* Welch: yalnızca tamamı kayıtlı segmentler (eksik dakika içeren segment atlanır). P toplamı 1. */
export function welchDay(x: Float64Array, has: Uint8Array, L = 512) {
  const w = hann(L), P = new Float64Array(L / 2 + 1); let K = 0;
  for (let s0 = 0; s0 + L <= x.length; s0 += L / 2) {
    let full = true; for (let i = s0; i < s0 + L; i += 30) if (!has[i]) { full = false; break; } if (!full || !has[s0 + L - 1]) continue;
    const y = prepSeg(x, s0, L), re = new Float64Array(L), im = new Float64Array(L); for (let i = 0; i < L; i++) re[i] = y[i] * w[i]; fft(re, im);
    for (let k = 0; k <= L / 2; k++) P[k] += re[k] ** 2 + im[k] ** 2; K++;
  }
  let t = 0; for (let k = 1; k <= L / 2; k++) t += P[k]; if (t) for (let k = 0; k <= L / 2; k++) P[k] /= t; return { P, K, L };
}
/* β: log P ~ log f eğimi (2–64 sn), standart hata ve R² */
export function slopeFit(P: Float64Array, L: number, pmin = 2, pmax = 64) {
  const X: number[] = [], Y: number[] = []; for (let k = 1; k <= L / 2; k++) { const per = L / k; if (per < pmin || per > pmax || !(P[k] > 0)) continue; X.push(Math.log10(k / L)); Y.push(Math.log10(P[k])); }
  const n = X.length; if (n < 5) return null; const mx = X.reduce((a, b) => a + b, 0) / n, my = Y.reduce((a, b) => a + b, 0) / n;
  let sxx = 0, sxy = 0, syy = 0; for (let i = 0; i < n; i++) { sxx += (X[i] - mx) ** 2; sxy += (X[i] - mx) * (Y[i] - my); syy += (Y[i] - my) ** 2; }
  const b1 = sxy / sxx, sse = syy - b1 * sxy; return { beta: -b1, se: Math.sqrt(Math.max(0, sse) / (n - 2) / sxx), r2: syy ? 1 - sse / syy : NaN, n };
}
/* Spektral entropi (0–1, 1 = beyaz gürültü) ve düzlük (geometrik / aritmetik ortalama) */
export function entropyFlatness(P: Float64Array, L: number) {
  let H = 0, n = 0, lg = 0, ar = 0; for (let k = 1; k <= L / 2; k++) { const p = P[k]; if (p > 0) { H -= p * Math.log(p); lg += Math.log(p); } ar += p; n++; }
  return { entropy: H / Math.log(n), flatness: Math.exp(lg / n) / (ar / n) };
}
/* Fano: işlem sayısı varyansı / ortalaması (kayıtlı saniyeler) */
export function fano(cnt: Float64Array, has: Uint8Array) { let n = 0, s = 0, q = 0; for (let i = 0; i < cnt.length; i++) if (has[i]) { n++; s += cnt[i]; q += cnt[i] ** 2; } if (n < 2) return NaN; const m = s / n; return m ? ((q - n * m * m) / (n - 1)) / m : NaN; }
/* Ritim: kayıtlı 1024 sn'lik pencerelerde özilinti tepesi (frekans sayfasıyla aynı kural); günde kaç pencerede, hangi periyotta */
export function rhythms(cnt: Float64Array, has: Uint8Array, W = 1024, step = 512) {
  const hits = new Map<number, number>(); let wins = 0;
  for (let s0 = 0; s0 + W <= cnt.length; s0 += step) {
    let full = true; for (let i = s0; i < s0 + W; i += 30) if (!has[i]) { full = false; break; } if (!full) continue; wins++;
    const y = prepSeg(cnt, s0, W); let v = 0; for (const a of y) v += a * a; if (!v) continue;
    const maxLag = 180, r = new Float64Array(maxLag + 2); for (let L = 1; L <= maxLag + 1; L++) { let s = 0; for (let i = L; i < W; i++) s += y[i] * y[i - L]; r[L] = s / v; }
    const z = 4 / Math.sqrt(W), cand: number[] = []; for (let L = 3; L <= maxLag; L++) if (r[L] > r[L - 1] && r[L] >= r[L + 1] && r[L] > z) cand.push(L);
    if (!cand.length) continue; const mx = Math.max(...cand.map(L => r[L]));
    for (const L of cand) { if (r[L] < mx * .8) continue; const L2 = 2 * L; if (L2 <= maxLag && Math.max(r[L2 - 1], r[L2], r[L2 + 1] ?? 0) < z * .75) continue; hits.set(L, (hits.get(L) ?? 0) + 1); break; }
  }
  /* yakın periyotlar (±%6) birleşir; en sık 3 */
  const merged: { per: number; windows: number }[] = []; for (const [L, c] of [...hits].sort((a, b) => b[1] - a[1])) { const m = merged.find(x => Math.abs(x.per - L) / L < .06); if (m) m.windows += c; else merged.push({ per: L, windows: c }); }
  return { windows: wins, top: merged.sort((a, b) => b.windows - a.windows).slice(0, 3).map(x => ({ ...x, share: wins ? x.windows / wins : 0 })) };
}

/* ---------- öncü-takipçi: Δlog(1+işlem sayısı) çapraz ilintisi, 300 sn pencerelerin ortalaması (her iki parite kayıtlı) ---------- */
export function leadLag(a: Float64Array, b: Float64Array, ha: Uint8Array, hb: Uint8Array, W = 300, M = 20) {
  const acc = new Float64Array(2 * M + 1); let wins = 0;
  for (let s0 = 1; s0 + W <= a.length; s0 += W) {
    let ok = true; for (let i = s0 - 1; i < s0 + W; i += 30) if (!ha[i] || !hb[i]) { ok = false; break; } if (!ok) continue;
    const d = (x: Float64Array) => { const y = new Float64Array(W); for (let i = 0; i < W; i++) y[i] = Math.log1p(x[s0 + i]) - Math.log1p(x[s0 + i - 1]); let m = 0; for (const v of y) m += v; m /= W; let s = 0; for (let i = 0; i < W; i++) { y[i] -= m; s += y[i] ** 2; } s = Math.sqrt(s) || 1; for (let i = 0; i < W; i++) y[i] /= s; return y; };
    const x = d(a), y = d(b); for (let L = -M; L <= M; L++) { let s = 0; for (let i = 0; i < W; i++) { const j = i + L; if (j >= 0 && j < W) s += x[i] * y[j]; } acc[L + M] += s; } wins++;
  }
  if (!wins) return null; let best = 0; for (let i = 0; i < acc.length; i++) { acc[i] /= wins; if (Math.abs(acc[i]) > Math.abs(acc[best])) best = i; }
  return { lag: best - M, r: acc[best], r0: acc[M], windows: wins, n: wins * W };   // lag > 0: ikinci parite geriden
}

/* ---------- akış süzgeci: o günün örneklerinden IC (yalnızca kayıtlı saniyelerde) ---------- */
/* Diziler t0 anından başlar; yalnızca uç saniyesi (startE, endE] aralığında olan örnekler (günün içi). İleri getiri ertesi güne taşabilir. */
export function flowIC(net: Float64Array, px: Float64Array, has: Uint8Array, t0: number, startE = 512, endE = DAY) {
  const all = samples(net, px, t0, 512, 60, [300, 900]).filter(s => { const e = s.t - t0; if (e <= startE || e > endE) return false; for (let i = e - 512; i < e + 900; i += 30) if (!has[i]) return false; return true; });
  const out: Record<string, number> = { n: all.length };
  for (const f of ['raw', 'hi', 'mid', 'lo'] as const) for (const h of [300, 900]) out[`${f}@${h}`] = all.length >= 30 ? spearman(all.map(s => s[f] as number), all.map(s => s.fwd[h])) : NaN;
  return out;
}

/* ---------- 7 günlük karar (docs/akis-suzgeci.md eşikleri) ---------- */
export function verdictDays(days: { sym: string; ic: Record<string, number> }[]) {
  const by = new Map<string, number[][]>(); for (const d of days) { if (!(d.ic.n >= 30)) continue; if (!by.has(d.sym)) by.set(d.sym, []); by.get(d.sym)!.push([d.ic['lo@900'], d.ic['raw@900']]); }
  const per: Record<string, { days: number; lo: number; raw: number; t: number; pos: number; ok: boolean }> = {};
  for (const [sym, L] of by) { const n = L.length, lo = L.map(x => x[0]), m = lo.reduce((a, b) => a + b, 0) / n, raw = L.reduce((a, x) => a + x[1], 0) / n;
    const sd = n > 1 ? Math.sqrt(lo.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : NaN, t = n > 1 && sd ? m / (sd / Math.sqrt(n)) : NaN, pos = lo.filter(v => v > 0).length / n;
    per[sym] = { days: n, lo: m, raw, t, pos, ok: m >= .03 && m - raw >= .02 && t >= 2 && pos >= .65 }; }
  const syms = Object.keys(per), ok = syms.filter(s => per[s].ok), minDays = syms.length ? Math.min(...syms.map(s => per[s].days)) : 0;
  return { per, ready: minDays >= 7, pass: syms.length > 0 && ok.length >= Math.ceil(syms.length * .6), ok };
}

export type Sample_ = Sample;
