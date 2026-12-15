// Frekans sayfası: sahte işlem akışı. A'da her 20 sn'de bir alış patlaması, B, A'yı 3 sn geriden izliyor.
import { test, expect } from '@playwright/test';
test('frekans: 20 sn tepesi alış tarafında, B +3 sn geriden; harita ve doku dolar', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.addInitScript(() => { window.WebSocket = class { constructor(u) { window.__wsu = u; } close() {} }; localStorage.removeItem('tfaFreq'); });
  await page.goto('/frekans.html?test=1&a=BTC&b=ETH');
  expect(await page.evaluate(() => window.__wsu)).toContain('btcusdt@aggTrade/ethusdt@aggTrade');
  await page.evaluate(() => {
    const F = window.__fr, end = Math.floor(Date.now() / 1000) - 1; let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    const actA = [];
    for (let s = end - 1100; s <= end; s++) { const base = 3 + Math.floor(rnd() * 6), burst = s % 20 === 0 ? 25 : 0; actA.push([s, base + burst]);
      for (let k = 0; k < base; k++) F.add('BTCUSDT', s * 1000 + k, 500 + rnd() * 2000, rnd() < .5);
      for (let k = 0; k < burst; k++) F.add('BTCUSDT', s * 1000 + 500 + k, 3000, true); }
    for (const [s, n] of actA) { const m = n + Math.floor(rnd() * 3); for (let k = 0; k < m; k++) F.add('ETHUSDT', (s + 3) * 1000 + k, 800, rnd() < .5); }
    for (let i = 0; i < 12; i++) F.loop();
  });
  const pk = await page.evaluate(() => window.__fr.st.spec.pk.map(p => ({ per: Math.round(p.per * 10) / 10, src: p.src, side: p.side })));
  expect(pk.length).toBeGreaterThan(0);
  expect(Math.abs(pk[0].per - 20)).toBeLessThan(1.2);
  expect(['buy', 'cnt']).toContain(pk[0].src);
  expect(pk.length).toBe(1);   // katları ayrı tepe sayılmaz
  if (pk[0].src === 'cnt') expect(pk[0].side).toBe('buy');
  await expect(page.locator('#tPeaks tr.sig').first()).toContainText('alış');
  await expect(page.locator('#tPeaks tr.sig').first()).toContainText('20 sn');
  await expect(page.locator('#tPeaks tr.sig').first()).toContainText('İşlem sayısı');
  expect(await page.evaluate(() => window.__fr.st.lag.L)).toBe(3);
  await expect(page.locator('#tLag tr.sig')).toContainText('+3 sn');
  await expect(page.locator('#pLag')).toContainText("ETH, BTC'yi 3 sn geriden izliyor");
  // Fourier: algoritma bandında anlamlı koherans, faz gecikmesi ~+3 sn
  const coh = await page.evaluate(() => ({ g: window.__fr.st.coh.mid.g, sig: window.__fr.st.coh.mid.sig, lag: window.__fr.st.coh.mid.lag }));
  expect(coh.sig).toBe(true); expect(Math.abs(coh.lag - 3)).toBeLessThan(1);
  await expect(page.locator('#tCoh')).toContainText('Algoritma');
  expect(await page.evaluate(() => window.__fr.st.map.length)).toBeGreaterThan(3);
  await expect(page.locator('#tTex tr.sig')).toContainText('Şu an');
  await expect(page.locator('#tSamp')).toContainText('Fano faktörü');
  await expect(page.locator('#pSpec')).toContainText('K = ');
  await expect(page.locator('#wSpec')).toHaveAttribute('data-wait', '');
  if (process.env.SHOT) await page.screenshot({ path: `/tmp/claude-0/s/230311666647/scratchpad/shots/fr_${test.info().project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('frekans: yalnızca rastgele akışta sahte ritim çıkmaz', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.addInitScript(() => { window.WebSocket = class { close() {} }; localStorage.removeItem('tfaFreq'); });
  await page.goto('/frekans.html?test=1&a=SOL&b=');
  const n = await page.evaluate(() => { let fp = 0;
    for (let seed = 1; seed <= 20; seed++) { const F = window.__fr, d = F.st.d.SOLUSDT; d.sec.fill(-1); d.first = 0;
      const end = Math.floor(Date.now() / 1000) - 1; let r = seed * 7919; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
      for (let s = end - 1100; s <= end; s++) { const m = Math.floor(-Math.log(1 - rnd()) * 6); for (let k = 0; k < m; k++) F.add('SOLUSDT', s * 1000 + k, 100 + rnd() * 5000, rnd() < .5); }
      F.loop(); if (F.st.spec && F.st.spec.pk.length) fp++; }
    return fp; });
  expect(n).toBeLessThanOrEqual(1);   // 20 rastgele denemede en fazla 1 yanlış alarm
  await expect(page.locator('#wLag')).toHaveAttribute('data-wait', 'Karşılaştırmak için ikinci bir parite yaz.');
});

// Sunucu kaydı (flow1s_recent): açılışta son 20 dk yüklenir, analiz canlı akışı beklemeden dolar
const kayit = (sym, from, to, lead = 0) => { const out = []; let r = sym.length * 97;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let m = from; m <= to; m += 60){ const b = [], s = [], n = [];
    for (let i = 0; i < 60; i++){ const t = m + i, k = m === from && i < lead ? 0 : 3 + Math.floor(rnd() * 6) + (t % 20 === 0 ? 25 : 0); n.push(k); b.push(k * (t % 20 === 0 ? 3000 : 900)); s.push(k * 800); }
    out.push({t: new Date(m * 1000).toISOString(), b, s, n}); } return out; };
async function kayitli(page, rows){
  const calls = []; await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => {
    if (/\/rest\/v1\/rpc\/flow1s_recent$/.test(r.request().url())){ const q = JSON.parse(r.request().postData() || '{}'); calls.push(q); return r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(rows(q.p_sym))}); }
    return r.abort(); });
  await page.addInitScript(() => { window.WebSocket = class { close() {} }; localStorage.removeItem('tfaFreq'); });
  return calls;
}
test('frekans: sunucu kaydıyla açılır açılmaz dolu (canlı akış beklenmez)', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const now = Math.floor(Date.now() / 1000), m0 = Math.floor(now / 60) * 60;
  const calls = await kayitli(page, sym => kayit(sym, m0 - 20 * 60, m0));   // son satır içinde bulunulan dakika: boşluk yok
  await page.goto('/frekans.html?test=1&a=BTC&b=ETH');
  await expect(page.locator('#wSpec')).toHaveAttribute('data-wait', '');
  expect(calls.map(c => c.p_sym).sort()).toEqual(['BTCUSDT', 'ETHUSDT']);
  expect(calls[0].p_min).toBe(20);
  const r = await page.evaluate(() => ({n: window.__fr.st.d.BTCUSDT.hist, cols: window.__fr.st.map.length, pk: window.__fr.st.spec.pk.map(p => Math.round(p.per)), L: window.__fr.st.spec.L}));
  expect(r.n).toBe(true); expect(r.L).toBe(512);
  expect(r.cols).toBeGreaterThan(250);   // spektrogram geçmişten geriye doğru doldu
  expect(r.pk).toContain(20);
  await expect(page.locator('#wLag')).toHaveAttribute('data-wait', '');
  await expect(page.locator('#liveT')).toContainText('kayıttan');
  await expect(page.locator('#tSamp')).toContainText('1200 sn');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test('frekans: kayıt ile canlı arasındaki boşlukta analiz kaydın sonunda bekler; eski kayıt kullanılmaz', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000), m0 = Math.floor(now / 60) * 60;
  await kayitli(page, sym => sym === 'BTCUSDT' ? kayit(sym, m0 - 21 * 60, m0 - 60) : kayit(sym, m0 - 40 * 60, m0 - 25 * 60));
  await page.goto('/frekans.html?test=1&a=BTC&b=ETH');
  await expect(page.locator('#wSpec')).toHaveAttribute('data-wait', '');
  const r = await page.evaluate(() => { const F = window.__fr, A = F.st.d.BTCUSDT, B = F.st.d.ETHUSDT;
    for (let s = F.st.cut; s <= Math.floor(Date.now() / 1000); s++) F.add('BTCUSDT', s * 1000, 1e6, true);
    F.add('BTCUSDT', (F.st.cut - 2) * 1000, 5e9, true); F.loop();
    return {pend: A.pend, hEnd: A.hEnd, last: F.st.mapT[F.st.mapT.length - 1], pre: A.buy[(F.st.cut - 2) % 1200] < 5e9, bHist: !!B.hist}; });
  expect(r.pend).toBe(true); expect(r.last).toBeLessThanOrEqual(r.hEnd); expect(r.pre).toBe(true);
  expect(r.bHist).toBe(false);   // 25 dk önce biten kayıt yüklenmez
  await expect(page.locator('#wLag')).toHaveAttribute('data-wait', /Veri toplanıyor/);
});
test('frekans: yeniden başlatma boşluğu olan satırda kayıt boşluktan sonra başlar', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.addInitScript(() => { window.WebSocket = class { close() {} }; });
  await page.goto('/frekans.html?test=1&a=BTC&b=');
  const first = await page.evaluate(({rows}) => { const B = window.__fr.block(rows); return B[0].s; }, {rows: kayit('BTCUSDT', 1797066000, 1797066000 + 5 * 60, 21)});
  expect(first).toBe(1797066000 + 21);
});
