// Likidasyon sayfası: sahte liq_view yanıtı ve sahte borsa mumlarıyla
import { test, expect } from '@playwright/test';
const NOW = 1797800000;
function view(body) {
  const h = body.p_hours, from = NOW - h * 3600, bm = body.p_bucket_min, series = [];
  for (let t = Math.ceil(from / (bm * 60)) * bm * 60; t < NOW; t += bm * 60) for (const ex of body.p_ex ? [body.p_ex] : ['binancef', 'bybitl'])
    series.push([t, ex, 1000 + (t / 60 % 7) * 5000, 800 + (t / 900 % 5) * 3000, 12]);
  return { from, to: NOW, bucket_min: bm, sym: body.p_sym, ex: body.p_ex, series,
    big: [[NOW - 3600, 'binancef', body.p_sym || 'ETHUSDT', 'long', 93000.5, 2450000], [NOW - 7200, 'bybitl', body.p_sym || 'SOLUSDT', 'short', 94000, 900000]],
    levels: body.p_sym ? { lo: 90000, hi: 98000, bins: 48, rows: Array.from({ length: 48 }, (_, i) => [i + 1, i < 20 ? 50000 * (20 - i) : 0, i > 28 ? 40000 * (i - 28) : 0, 3]) } : undefined,
    top: [['BTCUSDT', 5e6, 3e6, 900], ['ETHUSDT', 2e6, 1e6, 500], ['DOGEUSDT', 4e5, 2e5, 80]] };
}
async function setup(page, opt = {}) {
  const calls = [];
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { const u = r.request().url();
    if (/rpc\/liq_view/.test(u)) { const b = JSON.parse(r.request().postData()); calls.push(b); return opt.fail ? r.fulfill({ status: 500, body: 'x' }) : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: view(b) }); }
    if (/fapi\/v1\/klines/.test(u)) return opt.noPx ? r.abort() : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: Array.from({ length: 96 }, (_, i) => [(NOW - 86400 + i * 900) * 1000, '1', String(95000 + i * 10), String(94000 + i * 10), String(94500 + i * 10)]) });
    return r.abort(); });
  return calls;
}
test('likidasyon: parite görünümü — özet, zaman çizelgesi, fiyat haritası, tablolar', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const calls = await setup(page);
  await page.goto('/likidasyon.html?sym=BTCUSDT&h=24');
  await expect(page.locator('#kpi')).toContainText('Long likidasyon');
  expect(calls[0]).toMatchObject({ p_sym: 'BTCUSDT', p_hours: 24, p_ex: null, p_bucket_min: 15 });
  await expect(page.locator('#secLv')).toBeVisible(); await expect(page.locator('#secPx')).toBeVisible();
  await expect(page.locator('#tBig')).toContainText('2,45 Mn $');
  await expect(page.locator('#tTop tr')).toHaveCount(4);
  await expect(page.locator('#subT')).toContainText('15 dakikalık');
  /* zaman çizelgesinde üzerine gelince iki borsanın ayrımı */
  await page.locator('#cT').scrollIntoViewIfNeeded(); const box = await page.locator('#cT').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + 60);
  await expect(page.locator('#tT')).toContainText('Bybit');
  await page.locator('#cL').scrollIntoViewIfNeeded(); await page.locator('#cL').click({ position: { x: 60, y: 340 } });
  await expect(page.locator('#tL')).toContainText('Long');
  /* süre ve borsa seçimi yeni istek atar, adres güncellenir */
  await page.locator('#rng button[data-h="720"]').click(); await page.locator('#exs button[data-ex="bybitl"]').click();
  await expect.poll(() => calls.length).toBe(3);
  expect(calls[2]).toMatchObject({ p_hours: 720, p_ex: 'bybitl', p_bucket_min: 360 });
  expect(page.url()).toContain('h=720'); expect(page.url()).toContain('ex=bybitl');
  /* tablodan parite seçimi */
  await page.locator('#tTop button[data-s="DOGEUSDT"]').click();
  await expect.poll(() => calls.at(-1).p_sym).toBe('DOGEUSDT'); await expect(page.locator('#sym')).toHaveValue('DOGEUSDT');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test('likidasyon: tüm piyasa — fiyat ve seviye bölümü yok', async ({ page }) => {
  const calls = await setup(page);
  await page.goto('/likidasyon.html?sym=&h=72');
  await expect(page.locator('#kpi')).toContainText('Tüm piyasa');
  expect(calls[0].p_sym).toBe(null);
  await expect(page.locator('#secLv')).toBeHidden(); await expect(page.locator('#secPx')).toBeHidden();
});
test('likidasyon: fiyat alınamazsa harita yine çizilir; kayıt alınamazsa açıklama', async ({ page }) => {
  await setup(page, { noPx: true });
  await page.goto('/likidasyon.html?sym=ETHUSDT');
  await expect(page.locator('#secLv')).toBeVisible(); await expect(page.locator('#secPx')).toBeHidden();
  const p2 = await page.context().newPage(); await setup(p2, { fail: true });
  await p2.goto('/likidasyon.html'); await expect(p2.locator('#msg')).toContainText('Kayıtlar alınamadı');
});
