// Geçici: 2026 yılı BTC günlük özet (yeni yıl videosu için). Gönderim yok.
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const s = Date.UTC(2026, 0, 1), d = (await get(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&startTime=${s}&limit=1000`)).map(x => ({ t: x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] }));
const day = t => new Date(t).toISOString().slice(0, 10);
console.log('gün', d.length, day(d[0].t), '→', day(d.at(-1).t), 'açılış', d[0].o, 'son', d.at(-1).c);
const hi = d.reduce((a, b) => b.h > a.h ? b : a), lo = d.reduce((a, b) => b.l < a.l ? b : a);
console.log('ZİRVE', day(hi.t), hi.h, 'DİP', day(lo.t), lo.l);
const M = {}; for (const b of d) { const m = new Date(b.t).getUTCMonth(); (M[m] ??= []).push(b); }
for (const [m, a] of Object.entries(M)) { const o = a[0].o, c = a.at(-1).c; console.log('ay', +m + 1, 'o', o, 'c', c, (c / o * 100 - 100).toFixed(1) + '%', 'h', Math.max(...a.map(b => b.h)), 'l', Math.min(...a.map(b => b.l)), 'gün', a.length); }
const ch = d.map(b => ({ t: day(b.t), p: (b.c / b.o - 1) * 100, r: (b.h - b.l) / b.o * 100 }));
console.log('en sert düşüş', JSON.stringify([...ch].sort((a, b) => a.p - b.p).slice(0, 4)));
console.log('en sert yükseliş', JSON.stringify([...ch].sort((a, b) => b.p - a.p).slice(0, 4)));
console.log('en geniş gün', JSON.stringify([...ch].sort((a, b) => b.r - a.r).slice(0, 4)));
console.log('yükselen gün', ch.filter(x => x.p > 0).length, 'düşen', ch.filter(x => x.p < 0).length);
