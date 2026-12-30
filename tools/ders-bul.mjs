// Geçici: uzun fitil ve hacim profili dersleri için gerçek veriyi doğrular. Gönderim yok.
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const tr = ms => new Date(ms + 3 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const k = async (tf, n, end) => (await get(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=${tf}&limit=${n}&endTime=${end}`)).map(x => ({ t: x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5], tb: +x[9] }));
for (const tf of ['1m', '5m', '15m', '1h']) {
  const step = { '1m': 6e4, '5m': 3e5, '15m': 9e5, '1h': 36e5 }[tf];
  const b = await k(tf, tf === '1m' ? 70 : 40, Date.parse('2026-12-22T22:59:59Z'));
  const rows = b.filter(x => x.t >= Date.parse('2026-12-22T21:45:00Z')).map(x => { const up = x.h - Math.max(x.o, x.c), body = Math.abs(x.c - x.o);
    return `${tr(x.t)} o${x.o} h${x.h} l${x.l} c${x.c} v${x.v.toFixed(0)} d${(2 * x.tb - x.v).toFixed(0)} up${up.toFixed(0)} body${body.toFixed(0)} r${(up / Math.max(body, 1)).toFixed(1)}`; });
  console.log('== ' + tf); for (const r of rows.slice(0, tf === '1m' ? 60 : 8)) console.log('  ' + r);
}
// hacim profili: 72 saat, 27 Aralık 09:00 – 30 Aralık 09:00 TR, uygulamanın algoritması (40 kademe, %70 değer alanı)
const P = await k('1h', 72, Date.parse('2026-12-30T06:00:00Z') - 1); let lo = Infinity, hi = -Infinity; for (const x of P) { lo = Math.min(lo, x.l); hi = Math.max(hi, x.h); }
const B = 40, w = (hi - lo) / B, v = Array(B).fill(0); for (const x of P) { const i0 = Math.min(B - 1, Math.floor((x.l - lo) / w)), i1 = Math.min(B - 1, Math.floor((x.h - lo) / w)); for (let j = i0; j <= i1; j++) v[j] += x.v / (i1 - i0 + 1); }
let poc = 0; for (let j = 1; j < B; j++) if (v[j] > v[poc]) poc = j; const tot = v.reduce((s, x) => s + x, 0); let l = poc, h = poc, acc = v[poc];
while (acc < tot * .7 && (l > 0 || h < B - 1)) { const dl = l > 0 ? v[l - 1] : -1, dh = h < B - 1 ? v[h + 1] : -1; if (dh >= dl) { h++; acc += v[h]; } else { l--; acc += v[l]; } }
console.log('PROFIL', JSON.stringify({ ilk: tr(P[0].t), son: tr(P.at(-1).t), lo, hi, poc: lo + (poc + .5) * w, va: [lo + l * w, lo + (h + 1) * w], tot: tot.toFixed(0), son_kapanis: P.at(-1).c, gecis: P.filter(x => x.l <= lo + (poc + 1) * w && x.h >= lo + poc * w).length }));
