const ema = (a, n) => { const k = 2 / (n + 1); let e = a[0]; return a.map(v => (e = v * k + e * (1 - k))); };
const END = Math.floor(Date.now() / 3600e3) * 3600e3;
for (const sym of ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']) for (const tf of ['15m', '1h', '4h', '1d', '1w']) {
  let b = (await (await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=${tf}&limit=400&endTime=${END - 1}`)).json()).map(x => [x[0], +x[4], +x[6]]);
  b = b.filter(x => x[2] < END); const c = b.map(x => x[1]), e = ema(c, 20), L = c.length - 1;
  const y = c[L] > e[L] && e[L] > e[L - 5] ? 'up' : c[L] < e[L] && e[L] < e[L - 5] ? 'down' : 'flat';
  console.log('YON', sym, tf, y, Math.round(c[L]), Math.round(e[L]), Math.round(e[L - 5]), b.length);
}
