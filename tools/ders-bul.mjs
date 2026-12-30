// Geçici: "Sen de dene" için uygulamanın trend çizgisi algoritmasının (app.html AN.trendline) temiz çizgi bulduğu gerçek anları arar. Gönderim yok.
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const tr = ms => new Date(ms + 3 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const all = (await get('https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=1000')).map(x => ({ time: x[0], open: +x[1], high: +x[2], low: +x[3], close: +x[4] }));
const out = [];
for (let e = all.length - 1; e >= 450; e -= 3) {
  const bars = all.slice(e - 399, e + 1), n = bars.length;
  const atrN = (m = 14) => { let s = 0, c = 0; for (let i = Math.max(1, n - m); i < n; i++) { const b = bars[i], p = bars[i - 1].close; s += Math.max(b.high - b.low, Math.abs(b.high - p), Math.abs(b.low - p)); c++; } return s / c; };
  const pivots = (a, k) => { const H = [], L = []; for (let i = Math.max(a, k); i <= n - 3; i++) { const r = Math.min(n - 1, i + k); let hi = true, lo = true;
    for (let j = i - k; j <= r && (hi || lo); j++) { if (j === i) continue; if (bars[j].high > bars[i].high) hi = false; if (bars[j].low < bars[i].low) lo = false; } if (hi) H.push(i); if (lo) L.push(i); } return { H, L }; };
  for (const nb of [72, 100]) {
    const a = n - nb, k = n - a > 250 ? 5 : n - a > 120 ? 4 : 3, { H, L } = pivots(a, k), tol = atrN() * .35;
    for (const dir of ['up', 'down']) {
      const P = dir === 'up' ? L : H, src = i => dir === 'up' ? bars[i].low : bars[i].high; let best = null;
      for (let x = 0; x < P.length; x++) for (let y = x + 1; y < P.length; y++) { const i = P[x], j = P[y]; if (j - i < 5) continue; const pi = src(i), pj = src(j); if (dir === 'up' ? pj <= pi : pj >= pi) continue;
        const m = (pj - pi) / (j - i); let ok = true; for (let t = i; t < n; t++) { const lv = pi + m * (t - i); if (dir === 'up' ? bars[t].close < lv - tol : bars[t].close > lv + tol) { ok = false; break; } } if (!ok) continue;
        let touch = 0; for (const q of P) if (q >= i && Math.abs(src(q) - (pi + m * (q - i))) <= tol) touch++;
        const sc = touch * 2 + (j - i) / (n - a) + j / n; if (!best || sc > best.sc) best = { i, j, touch, sc, span: n - 1 - i }; }
      if (best && best.touch >= 3 && best.span >= nb * .6) out.push({ son: tr(bars[n - 1].time), nb, dir, touch: best.touch, span: best.span, ilk: tr(bars[best.i].time), ikinci: tr(bars[best.j].time), age: all.length - 1 - e });
    }
  }
}
out.sort((x, y) => y.touch - x.touch || x.age - y.age);
for (const o of out.slice(0, 25)) console.log('  ' + JSON.stringify(o));
console.log('toplam', out.length);
