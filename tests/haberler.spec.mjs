// Haberler sayfası: sahte Supabase (news_latest, news_sources) ve sahte Binance mumlarıyla
import { test, expect } from '@playwright/test';

const H = { 'access-control-allow-origin': '*' }, now = Date.now(), HOUR = 3600e3, t0 = Math.floor(now / HOUR) * HOUR;
const iso = ms => new Date(ms).toISOString();
const NEWS = [
  { id: 3, src: 'gn-bitcoin-tr', src_name: 'Google Haberler · bitcoin', lang: 'tr', author: 'Dünya', title: 'Bitcoin 100 bin doları aştı', url: 'https://ornek/3', published_at: iso(t0 - 2 * HOUR + 600e3), syms: ['BTCUSDT'], px: { BTCUSDT: 100123.5 } },
  { id: 2, src: 'coindesk', src_name: 'CoinDesk', lang: 'en', author: 'CoinDesk', title: 'ETH and BTC rally <script>', url: 'https://ornek/2', published_at: iso(t0 - 2 * HOUR + 1200e3), syms: ['ETHUSDT', 'BTCUSDT'], px: null },
  { id: 1, src: 'binance-duyuru', src_name: 'Binance duyuruları', lang: 'en', author: 'Binance', title: 'Binance Will List ENA', url: 'https://ornek/1', published_at: iso(t0 - 5 * HOUR), syms: ['ENAUSDT'], px: null },
];
const bars = Array.from({ length: 150 }, (_, i) => { const t = t0 - (149 - i) * HOUR, o = 100000 + Math.sin(i / 9) * 800; return [t, '' + o, '' + (o + 300), '' + (o - 300), '' + (o + 120), '1', t + HOUR - 1, '1', 1, '1', '1', '0']; });

test('haberler: liste, parite süzgeci, mum grafiği ve işaret; kaynak durumu; HTML kaçışı', async ({ page }) => {
  const errors = [], calls = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => {
    const u = route.request().url();
    if (/rpc\/news_latest/.test(u)) { const b = JSON.parse(route.request().postData() || '{}'); calls.push(b);
      return route.fulfill({ headers: H, json: NEWS.filter(n => !b.p_sym || n.syms.includes(b.p_sym)).filter(n => !b.p_lang || n.lang === b.p_lang) }); }
    if (/news_sources/.test(u)) return route.fulfill({ headers: H, json: [{ id: 'coindesk', name: 'CoinDesk', kind: 'rss', lang: 'en', active: true, last_ok: iso(now - 120e3), last_err: null, last_n: 25 }, { id: 'koin', name: 'Koin Bülteni', kind: 'rss', lang: 'tr', active: true, last_ok: null, last_err: 'HTTP 403', last_n: null }] });
    if (/klines/.test(u)) return route.fulfill({ headers: H, json: bars });
    return route.abort();
  });
  await page.goto('/haberler.html?test=1');
  await expect(page.locator('.it')).toHaveCount(3);
  await expect(page.locator('.it').nth(1).locator('a.t')).toHaveText('ETH and BTC rally <script>');   // metin olarak, HTML değil
  await expect(page.locator('#syms button').first()).toHaveText('Tümü');
  await expect(page.locator('#syms [data-s=BTCUSDT]')).toContainText('2');
  await expect(page.locator('#chartBox')).toBeHidden();
  await page.click('#syms [data-s=BTCUSDT]');
  await expect(page.locator('.it')).toHaveCount(2);
  await expect(page.locator('#chartBox')).toBeVisible();
  await expect(page.locator('#chSym')).toHaveText('BTC/USDT · Binance Vadeli');
  await expect(page.locator('.it').first()).toContainText('o an 100.123,5');
  await expect.poll(() => page.evaluate(() => window.__news.bars.length)).toBe(150);
  // iki haber aynı saatlik mumda: tek işaret, tıklayınca ikisi de vurgulanır
  await page.locator('.it').first().click({ position: { x: 20, y: 20 } });
  await expect(page.locator('.it.hl')).toHaveCount(2);
  if (process.env.SHOT) await page.screenshot({ path: '/tmp/claude-0/s/230311666647/scratchpad/shots/hb_' + test.info().project.name + '.png' });
  await page.selectOption('#tf', '15m');
  await expect(page.locator('.it').first()).toContainText('(15 dk)');
  await page.selectOption('#lang', 'tr');
  await expect(page.locator('.it')).toHaveCount(1);
  expect(calls.at(-1).p_lang).toBe('tr');
  await page.fill('#q', 'ena'); await page.press('#q', 'Enter');
  await expect.poll(() => page.evaluate(() => window.__news.sym)).toBe('ENAUSDT');
  await expect(page.locator('#srcBox summary')).toHaveText('Kaynaklar · 1/2 çalışıyor');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('uygulamanın Katman menüsünde haberler bağlantısı var', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.goto('/app.html');
  await expect(page.locator('#newsLnk')).toHaveAttribute('href', 'haberler.html');
});
