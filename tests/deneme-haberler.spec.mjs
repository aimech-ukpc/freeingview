// Haberler deneme tasarımı: sahte Supabase ve Binance verisiyle
import { test, expect } from '@playwright/test';
const H = { 'access-control-allow-origin': '*' }, now = Date.now(), HOUR = 3600e3, t0 = Math.floor(now / HOUR) * HOUR, iso = ms => new Date(ms).toISOString();
const T = [['Bitcoin 100 bin doları aştı', 'Dünya', 'gn-bitcoin-tr', 'tr', 2.2, ['BTCUSDT'], 100123.5], ['ETH and BTC rally as ETF flows return', 'CoinDesk', 'coindesk', 'en', 2.6, ['ETHUSDT', 'BTCUSDT']],
  ['Bitcoin’de düşüşe karşı korunma talebi yavaşladı: açık pozisyonlar başka bir tablo çiziyor', 'Koin Bülteni', 'koinbulteni', 'tr', 5.4, ['BTCUSDT']], ['Binance Will List ENA', 'Binance', 'binance-duyuru', 'en', 9.1, ['ENAUSDT']],
  ['Bitcoin whale moves $28M in BTC for the first time in 15 years', 'Cointelegraph', 'cointelegraph', 'en', 13.7, ['BTCUSDT']], ['Why moving 340,526 Bitcoin may have said little about selling', 'CryptoSlate', 'cryptoslate', 'en', 13.9, ['BTCUSDT']],
  ['SanDisk patentinde XRP, donanım cüzdanı örnekleri arasında yer aldı', 'CoinTürk', 'cointurk', 'tr', 30.2, ['XRPUSDT', 'BTCUSDT']]];
const NEWS = T.map(([title, author, src, lang, h, syms, px], i) => ({ id: i + 1, src, src_name: author, lang, author, title, url: 'https://ornek/' + i, published_at: iso(now - h * HOUR), syms, px: px ? { BTCUSDT: px } : null }));
let p = 100000; const bars = Array.from({ length: 120 }, (_, i) => { const t = t0 - (119 - i) * HOUR, o = p; p = p * (1 + Math.sin(i / 7) * .004 + (((i * 37) % 11) - 5) / 1500); return [t, '' + o, '' + (Math.max(o, p) * 1.003), '' + (Math.min(o, p) * .997), '' + p, '1', t + HOUR - 1, '1', 1, '1', '1', '0']; });
test('deneme haberler: mum grupları, grafik işaretleri, seçim', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => { const u = route.request().url();
    if (/rpc\/news_latest/.test(u)) { const b = JSON.parse(route.request().postData() || '{}'); return route.fulfill({ headers: H, json: NEWS.filter(n => !b.p_sym || n.syms.includes(b.p_sym)).filter(n => !b.p_lang || n.lang === b.p_lang) }); }
    if (/news_sources/.test(u)) return route.fulfill({ headers: H, json: [{ name: 'CoinDesk', last_ok: iso(now - 120e3), last_err: null }, { name: 'Koin Bülteni', last_ok: iso(now - 60e3), last_err: null }, { name: 'The Block', last_ok: null, last_err: 'HTTP 403' }] });
    if (/klines/.test(u)) return route.fulfill({ headers: H, json: bars });
    return route.abort(); });
  await page.goto('/deneme-haberler.html?test=1');
  await expect(page.locator('.it')).toHaveCount(7);
  if (process.env.SHOT) await page.screenshot({ path: `/tmp/claude-0/s/230311666647/scratchpad/shots/dh0_${test.info().project.name}.png`, fullPage: true });
  await page.click('#syms [data-s=BTCUSDT]');
  await expect(page.locator('.it')).toHaveCount(6);
  await expect(page.locator('#chartBox')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__news.bars.length)).toBe(120);
  await expect(page.locator('.grp').first().locator('.chg')).toHaveText(/^[+−]\d/);
  if (process.env.SHOT) await page.screenshot({ path: `/tmp/claude-0/s/230311666647/scratchpad/shots/dh2_${test.info().project.name}.png` });
  await page.locator('.grp').nth(2).locator('.gh').click();
  await expect(page.locator('.grp.on')).toHaveCount(1);
  if (process.env.SHOT) await page.screenshot({ path: `/tmp/claude-0/s/230311666647/scratchpad/shots/dh1_${test.info().project.name}.png` });
  await expect(page.locator('#srcSum')).toHaveText('3 kaynaktan 2 tanesi okunuyor.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
