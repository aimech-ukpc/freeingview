// Kayıt izleme sayfası: sahte /ozet cevabıyla
import { test, expect } from '@playwright/test';
const now = Date.now(), H = Math.floor(now / 3600e3);
const hours = Array.from({ length: 48 }, (_, i) => { const h = H - 47 + i, iso = new Date(h * 3600e3).toISOString();
  return { hour: iso.slice(0, 13), state: i < 30 ? 'none' : i === 47 ? 'open' : 'packed', n: i < 30 ? 0 : 60000 + i * 100, missing: i === 40 ? 12 : 0, dups: 0, ooo: 0, max_gap_ms: 1800, bytes: i < 30 ? 0 : 2.1e6, cut: i === 35 ? 340 : 0 }; });
const OZ = { now, started: now - 95 * 60e3, up_min: 95, mem: { rss_mb: 92, heap_mb: 14 }, crash: { n: 0, last: '' }, dry: true, ws_age_s: { binance: 1, bybit: 2, flow1s: 1, tape: 0 }, data: { binance_rest: 'engelli', fallback: 3 }, err: '',
  rec: { buffered: 0, written: { flow: 4750, liq: 812, big: 330 }, fails: 0, lastErr: '' }, flow1s: { rows: 475, fails: 0, err: '', syms: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT'], pending: 0 },
  tape: { syms: ['BTCUSDT', 'ETHUSDT'], ticks: 1e6, written: 999000, packed: 17, fails: 0, hours: { BTCUSDT: hours, ETHUSDT: hours.map(r => ({ ...r, missing: 0, cut: 0 })) } } };
test('izleme: durum, 48 saatlik şerit, saat ayrıntısı, sunucu tablosu; ulaşılamazsa açık mesaj', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message)); let fail = false;
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => /ozet/.test(r.request().url()) ? (fail ? r.abort() : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: OZ })) : r.abort());
  await page.goto('/izleme.html?test=1');
  await expect(page.locator('#stT')).toHaveText('Kayıt çalışıyor');
  await expect(page.locator('.sym')).toHaveCount(2);
  await expect(page.locator('.sym').first().locator('.strip button')).toHaveCount(48);
  await expect(page.locator('.sym').first().locator('.strip button.warn')).toHaveCount(2);
  await expect(page.locator('.sym').first().locator('h3')).toContainText('352 kaçırılan');
  await expect(page.locator('.sym').nth(1).locator('h3')).toContainText('kaçırılan yok');
  await page.locator('.sym').first().locator('.strip button').nth(35).click();
  await expect(page.locator('.sym').first().locator('.detail')).toContainText('Önceki saatle arasında 340 işlem kayıp');
  await expect(page.locator('#srv')).toContainText('bölge engelli');
  await expect(page.locator('#recs')).toContainText('4.750 satır');
  if (process.env.SHOT) await page.screenshot({ path: `/tmp/claude-0/s/230311666647/scratchpad/shots/iz_${test.info().project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  fail = true; await page.evaluate(() => window.__iz.load());
  await expect(page.locator('#stT')).toHaveText('Sunucuya ulaşılamıyor');
  expect(errors).toEqual([]);
});
