// Geçici: "zirvede zayıf alım" dersi için gerçek veride net CVD uyumsuzluğu anlarını listeler (uygulamanın tanımıyla). Gönderim yok.
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const tr = ms => new Date(ms + 3 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
for (const sym of ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']) for (const tf of ['5m', '15m', '1h']) {
  const b = (await get(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=${tf}&limit=1000`)).map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5], tb: +k[9] }));
  let cvd = 0; for (const x of b) { cvd += 2 * x.tb - x.v; x.cvd = cvd; }
  const out = [];
  for (let i = 60; i < b.length; i++) {
    const prev = b.slice(i - 20, i), hiP = Math.max(...prev.map(x => x.h)), hiC = Math.max(...prev.map(x => x.cvd));
    if (!(b[i].c > hiP && b[i].cvd < hiC)) continue;
    const jP = i - 20 + prev.findIndex(x => x.h === hiP), jC = i - 20 + prev.findIndex(x => x.cvd === hiC);
    const w = b.slice(i - 60, i + 1), cr = Math.max(...w.map(x => x.cvd)) - Math.min(...w.map(x => x.cvd)), pr = Math.max(...w.map(x => x.h)) - Math.min(...w.map(x => x.l));
    const gap = (hiC - b[i].cvd) / cr, pex = (b[i].c - hiP) / pr, sep = i - jP;
    out.push({ i, t: tr(b[i].t), c: b[i].c, hiP, gapN: +gap.toFixed(2), pexN: +pex.toFixed(2), sep, cvdGap: +(hiC - b[i].cvd).toFixed(1), jPt: tr(b[jP].t), jCt: tr(b[jC].t), score: +(gap * Math.min(1, sep / 8) * Math.min(1, pex * 8)).toFixed(3), age: b.length - 1 - i });
  }
  out.sort((a, z) => z.score - a.score);
  console.log(`== ${sym} ${tf} · ${out.length} uyumsuzluk · son mum ${tr(b.at(-1).t)}`);
  for (const o of out.slice(0, 5)) console.log('  ' + JSON.stringify(o));
}
