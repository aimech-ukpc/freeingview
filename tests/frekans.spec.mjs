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
