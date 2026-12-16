// Laboratuvar sayfası: sahte lab_daily satırlarıyla
import { test, expect } from '@playwright/test';
const SY = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];
const days = n => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 15 - i)).toISOString().slice(0, 10));
function rows(n) { const out = [];
  for (const [i, day] of days(n).entries()) for (const sym of SY) {
    out.push({ day, sym, kind: 'quality', data: { coverage: i === 0 ? .62 : .99, recorded_s: 80000, trades: 1e6, gaps: 2, tape: /BTC|ETH/.test(sym) ? { hours: 24, trades: 1.2e6, missing: 900, bytes: 4e7 } : null } });
    out.push({ day, sym, kind: 'flow_ic', data: { n: 1300, 'lo@900': sym === 'SOLUSDT' ? -.01 + i * .001 : .06 + (i % 3) * .01, 'raw@900': .02, 'lo@300': .03, 'raw@300': .01, 'hi@900': 0, 'mid@900': .01, 'hi@300': 0, 'mid@300': 0 } });
    out.push({ day, sym, kind: 'spectral', data: { segments: 300, beta: .62, beta_se: .04, r2: .81, entropy: .93, flatness: .7, fano: 4.2, rhythm: { windows: 160, top: [{ per: 60, windows: 40, share: .25 }] } } });
  }
  for (const day of days(n)) out.push({ day, sym: 'BTCUSDT-ETHUSDT', kind: 'lag', data: { lag: 1, r: .41, r0: .3, windows: 280, n: 84000 } });
  return out; }
for (const [n, word] of [[3, 'Ara sonuç: 3/7 gün'], [8, 'GEÇTİ']]) test(`laboratuvar: ${n} gün → ${word}`, async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => /lab_daily/.test(r.request().url()) ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: rows(n) }) : r.abort());
  await page.goto('/lab.html');
  await expect(page.locator('#verdict')).toContainText(word);
  await expect(page.locator('#tVer tr')).toHaveCount(4);
  await expect(page.locator('#tVer')).toContainText('SOL');
  await expect(page.locator('#tQ')).toContainText('%62');
  await expect(page.locator('#tS')).toContainText('60 sn %25');
  await expect(page.locator('#pLag')).toContainText('+1 sn');
  if (process.env.SHOT && n === 8) await page.screenshot({ path: `/tmp/claude-0/s/230311666647/scratchpad/shots/lab_${test.info().project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test('laboratuvar: henüz sonuç yoksa açıklama', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => /lab_daily/.test(r.request().url()) ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: [] }) : r.abort());
  await page.goto('/lab.html'); await expect(page.locator('#verdict')).toContainText('Henüz hesaplanmış gün yok');
});
