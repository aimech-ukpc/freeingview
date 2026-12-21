// Yan menü: üst çubuktaki logo soldan açılan menüyü açar; kullanıcı ve sayfalar oradadır. Ekran görüntüleri shots/ klasörüne yazılır.
import { test, expect, noOverflow } from './fixture.mjs';

const shot = (page, name) => page.screenshot({ path: `shots/${test.info().project.name === 'telefon' ? 'tel' : 'masa'}-${name}.jpg`, quality: 70 });
const mockSb = (P) => {
  const ok = d => Promise.resolve({ data: d, error: null });
  const prof = P || { plan: 'free', ai_used: 2, is_admin: true };
  const chain = tbl => { const p = new Proxy(function(){}, { get: (_, k) => k === 'then' ? r => r({ data: null, error: null }) : k === 'maybeSingle' || k === 'single' ? () => ok(tbl === 'profiles' ? prof : null) : () => p, apply: () => p }); return p; };
  let session = { user: { id: 'u1', email: 'utku@ornek.com' }, access_token: 't' }, cb = null;
  Object.defineProperty(window, 'supabase', { value: { createClient: () => ({
    auth: { getSession: () => ok({ session }), onAuthStateChange: f => { cb = f; setTimeout(() => f('INITIAL_SESSION', session), 50); return { data: { subscription: { unsubscribe(){} } } }; },
      signOut: () => { session = null; setTimeout(() => cb && cb('SIGNED_OUT', null), 0); return ok(null); } },
    from: tbl => chain(tbl), rpc: () => ok(null) }) }, writable: false });
};

test('logo yan menüyü açar; giriş düğmesi üst çubukta değil; Esc ve perde kapatır', async ({ app }) => {
  await expect(app.locator('header #acct')).toHaveCount(0);
  await expect(app.locator('header a[href="index.html"]')).toHaveCount(0);
  const nav = app.locator('#gnav');
  await expect(nav).toBeHidden();
  await app.click('header .brand');
  await expect(nav).toBeVisible();
  await expect(app.locator('header .brand')).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.locator('a[aria-current=page]')).toHaveText('Grafik');
  for (const h of ['app.html', 'likidasyon.html', 'index.html']) await expect(nav.locator(`.gnL a[href="${h}"]`)).toHaveCount(1);
  await expect(nav.locator('[data-a=fb]')).toHaveCount(1);
  await app.waitForTimeout(300); await shot(app, 'menu');
  expect(await noOverflow(app)).toBe(true);
  await app.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await app.click('header .brand');
  await expect(nav).toBeVisible();
  const vw = app.viewportSize().width;
  await app.mouse.click(vw - 10, 300);   // perde
  await expect(nav).toBeHidden();
  // geri bildirim menüden açılır
  await app.click('header .brand'); await app.click('#gnav [data-a=fb]');
  await expect(app.locator('#fbSheet')).toBeVisible();
});

test('fiyat zaman dilimi menüsünün altına girmez', async ({ app }) => {
  for (const w of [360, 390, 430]) {
    await app.setViewportSize({ width: w, height: 780 });
    await app.evaluate(() => window.__px(104523.45));
    await expect(app.locator('#pxV')).not.toHaveText('—');
    await shot(app, 'ust-' + w);
    const r = await app.evaluate(() => { const b = id => document.getElementById(id).getBoundingClientRect(), v = document.getElementById('pxV');
      const tf = getComputedStyle(document.getElementById('tf')).display !== 'none' ? b('tf') : b('tfSeg');
      return { pxR: b('px').right, tfL: tf.left, cut: v.scrollWidth > v.clientWidth + 1, sw: v.scrollWidth, cw: v.clientWidth, sym: b('symBtn').width, br: document.querySelector('header .brand').getBoundingClientRect().width }; });
    if (test.info().project.name === 'telefon') { expect(r.pxR, `${w}px`).toBeLessThanOrEqual(r.tfL); expect(r.cut, `${w}px fiyat kesildi`).toBe(false); }
    expect(await noOverflow(app)).toBe(true);
  }
});

test('girişli: menüde e-posta, AI hakkı, Hesabım, Yönetim ve çıkış', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => /klines/.test(r.request().url()) ? r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }) : r.abort());
  await page.addInitScript(mockSb);
  await page.goto('/app.html?test=1');
  await page.click('header .brand');
  const nav = page.locator('#gnav');
  await expect(nav.locator('.gnMe b')).toHaveText('utku@ornek.com');
  await expect(nav.locator('.gnMe small')).toContainText('AI hakkı 3');
  await expect(nav.locator('.gnL a[href="yonetim.html"]')).toHaveCount(1);
  await expect(nav.locator('.gnAv')).toHaveText('U');
  await page.waitForTimeout(300); await shot(page, 'menu-girisli');
  await nav.locator('[data-a=logout]').click();
  await expect(nav).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.querySelector('#gnav .gnU').textContent)).toContain('Giriş yap');
  await page.click('header .brand');
  await expect(nav.locator('[data-a=login]')).toHaveText('Giriş yap');
  await nav.locator('[data-a=login]').click();
  await expect(page.locator('#accSheet')).toBeVisible();
});

for (const [p, name, cur] of [['/likidasyon.html', 'likidasyon', 'Likidasyonlar'], ['/hesap.html', 'hesap', null], ['/yonetim.html', 'yonetim', null]]) {
  test(`${name} sayfasında da aynı menü`, async ({ page }) => {
    await page.route(/^https?:\/\/(?!127)/, r => r.abort());
    await page.addInitScript(() => { window.WebSocket = class { constructor(){ this.readyState = 0; } send(){} close(){} }; });
    await page.addInitScript(mockSb);
    await page.goto(p);
    await expect(page.locator('header [data-gnav]')).toHaveCount(1);
    await page.click('header [data-gnav]');
    const nav = page.locator('#gnav');
    await expect(nav).toBeVisible();
    await expect(nav.locator('.gnL a[href="app.html"]')).toHaveCount(1);
    if (cur) await expect(nav.locator('a[aria-current=page]')).toContainText(cur);
    else await expect(nav.locator('.gnMe b')).toHaveText('utku@ornek.com');
    expect(await noOverflow(page)).toBe(true);
    await page.waitForTimeout(300); await shot(page, name);
  });
}

// İlk ay Pro hediye: hesap sayfası ve menü hediyeyi ve bitiş tarihini gösterir; süresi geçen hediye ücretsiz plan ve 5 soru olarak görünür.
test('ilk ay Pro hediye: menüde ve hesap sayfasında görünür', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => /klines/.test(r.request().url()) ? r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }) : r.abort());
  const until = new Date(Date.now() + 20 * 864e5).toISOString();
  await page.addInitScript(mockSb, { plan: 'pro', pro_trial: true, pro_until: until, ai_used: 7, ai_day: new Date().toISOString().slice(0, 10), ai_day_used: 4 });
  await page.goto('/app.html?test=1');
  await page.click('header .brand');
  await expect(page.locator('#gnav .gnMe small')).toHaveText('Hediye Pro');
  await page.goto('/hesap.html');
  await expect(page.locator('.badge.pro')).toHaveText('Hediye Pro');
  await expect(page.locator('.gift')).toContainText('kendiliğinden ücretsiz plana');
  await expect(page.locator('main')).toContainText('4 / 50 kullanıldı');
  await page.waitForTimeout(300); await shot(page, 'hesap-hediye');
});

test('süresi geçen hediye: ücretsiz plan, 5 soru baştan', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => r.abort());
  await page.addInitScript(mockSb, { plan: 'pro', pro_trial: true, pro_until: new Date(Date.now() - 864e5).toISOString(), ai_used: 30 });
  await page.goto('/hesap.html');
  await expect(page.locator('.badge')).toHaveText('Ücretsiz');
  await expect(page.locator('.gift')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('0 / 5 kullanıldı');
});
