// Geçici: "sahte kırılım, deltayla" dersi için gerçek veride an arar. Kırılım mumu kapanışla 20 mumluk zirveyi (dibi) geçer,
// ama o mumun deltası ters yöndedir; sonra fiyat seviyenin içine geri döner. Gönderim yok.
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const tr = ms => new Date(ms + 3 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
for (const sym of ['BTCUSDT', 'ETHUSDT']) for (const tf of ['5m', '15m', '1h']) {
  const b = (await get(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=${tf}&limit=1000`)).map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5], tb: +k[9] }));
  for (const x of b) { x.d = 2 * x.tb - x.v; x.imb = x.d / x.v; }
  const out = [];
  for (let i = 60; i < b.length - 12; i++) {
    const prev = b.slice(i - 20, i), hiP = Math.max(...prev.map(x => x.h)), loP = Math.min(...prev.map(x => x.l));
    const w = b.slice(i - 60, i + 1), pr = Math.max(...w.map(x => x.h)) - Math.min(...w.map(x => x.l)), nx = b.slice(i + 1, i + 13);
    let dir = 0; if (b[i].c > hiP && b[i].d < 0) dir = 1; else if (b[i].c < loP && b[i].d > 0) dir = -1; if (!dir) continue;
    const lvl = dir > 0 ? hiP : loP, back = nx.findIndex(x => dir > 0 ? x.c < lvl : x.c > lvl);
    if (back < 0 || back > 5) continue;
    const ext = dir > 0 ? lvl - Math.min(...nx.map(x => x.l)) : Math.max(...nx.map(x => x.h)) - lvl;
    const pex = Math.abs(b[i].c - lvl) / pr, follow = ext / pr, jL = i - 20 + prev.findIndex(x => (dir > 0 ? x.h : x.l) === lvl);
    out.push({ i, t: tr(b[i].t), dir: dir > 0 ? 'yukarı' : 'aşağı', c: b[i].c, lvl, imb: +b[i].imb.toFixed(2), d: +b[i].d.toFixed(1), v: +b[i].v.toFixed(1), geriDonus: back + 1, takip: +ext.toFixed(0), followN: +follow.toFixed(2), pexN: +pex.toFixed(3), seviyeMum: tr(b[jL].t), sep: i - jL,
      score: +(Math.abs(b[i].imb) * Math.min(1, follow * 2) * Math.min(1, pex * 20) * Math.min(1, (i - jL) / 6)).toFixed(3), age: b.length - 1 - i });
  }
  out.sort((a, z) => z.score - a.score);
  console.log(`== ${sym} ${tf} · ${out.length} sahte kırılım · son mum ${tr(b.at(-1).t)}`);
  for (const o of out.slice(0, 6)) console.log('  ' + JSON.stringify(o));
}
