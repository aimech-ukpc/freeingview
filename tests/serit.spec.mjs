// Durum şeridi: tek ince satır; sığmayınca kendiliğinden kayar, dokununca durur; dokunmak ayrıntıyı açar.
import { test, expect, noOverflow } from './fixture.mjs';

const shot = (page, name) => page.screenshot({ path: `shots/${test.info().project.name === 'telefon' ? 'tel' : 'masa'}-${name}.jpg`, quality: 70 });

test.describe('kayan şerit', () => {
  test.use({ settings: { mode: 'uzman', rg: true, ht: true }, viewport: { width: 360, height: 780 } });
  test('tek satır, kayar, dokununca durur, ayrıntı açılır', async ({ app }) => {
    test.skip(test.info().project.name !== 'telefon', 'yalnızca telefon');
    const tk = app.locator('#ringsIn .tk');
    await expect(tk).toBeVisible({ timeout: 8000 });
    await expect(app.locator('#ringsIn .tkA .rgTx span').first()).toBeVisible({ timeout: 8000 });
    const m = await app.evaluate(() => ({ strip: document.getElementById('legend').getBoundingClientRect().height,
      line: document.querySelector('#ringsIn .tkA').getBoundingClientRect().height,
      over: document.querySelector('#ringsIn .tkA').offsetWidth > document.querySelector('#ringsIn .tk').clientWidth }));
    expect(m.strip).toBeLessThanOrEqual(44);
    expect(m.line).toBeLessThanOrEqual(28);
    expect(m.over).toBe(true);
    await expect(tk).toHaveClass(/run/);
    const sl = () => app.evaluate(() => document.querySelector('#ringsIn .tk').scrollLeft);
    const a = await sl(); await app.waitForTimeout(1500); const b = await sl();
    expect(b).toBeGreaterThan(a + 10);
    await shot(app, 'serit');
    // dokununca durur
    await app.evaluate(() => document.querySelector('#ringsIn .tk').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    const c = await sl(); await app.waitForTimeout(800); expect(Math.abs(await sl() - c)).toBeLessThanOrEqual(2);
    await app.evaluate(() => document.querySelector('#ringsIn .tk').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
    // dokunmak ayrıntıyı açar
    await app.click('#rings');
    await expect(app.locator('#ringCard')).toBeVisible();
    expect(await noOverflow(app)).toBe(true);
  });
});

test.describe('sade şerit', () => {
  test.use({ settings: null });
  test('Şu an cümlesi tek satırda', async ({ app }) => {
    test.skip(test.info().project.name !== 'telefon', 'yalnızca telefon');
    await expect(app.locator('.rgNow')).not.toHaveText('Piyasa okunuyor…', { timeout: 8000 });
    const h = await app.evaluate(() => document.querySelector('#ringsIn .rgNow').getBoundingClientRect().height);
    expect(h).toBeLessThanOrEqual(22);
    await expect(app.locator('.rgNowB')).toHaveCount(1);
  });
});
