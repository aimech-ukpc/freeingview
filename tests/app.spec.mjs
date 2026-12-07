import { test, expect, ask, noOverflow, LAST } from './fixture.mjs';

test('açılır, mumlar yüklenir, yatay taşma yok', async ({ app }) => {
  expect(await noOverflow(app)).toBe(true);
  await expect(app.locator('#stTxt')).not.toContainText('Veri yok');
});

test.describe('AI analiz çizimleri', () => {
  test.use({ ai: { r: [{ reply: 'Çizildi.', actions: [
    { do: 'levels', n: 4 }, { do: 'trendline' }, { do: 'channel', bars: 120 }, { do: 'vprofile', bars: 300 },
    { do: 'avwap', from: 'low' }, { do: 'fib' }, { do: 'note', text: 'Buraya bak' }] }] } });

  test('model ne çizileceğini söyler, uygulama hesaplar; geri al hepsini siler', async ({ app }) => {
    const out = await ask(app, 'teknik analiz yap');
    expect(out).toContain('POC:');
    const aio = await app.evaluate(() => window.__tfa.aio());
    const kinds = new Set(aio.map(o => o.k));
    for (const k of ['lv', 'zn', 'ch', 'av', 'fib', 'nt']) expect(kinds.has(k), k).toBe(true);
    // seviyeler gerçek mum aralığında, açıklamalı
    for (const o of aio.filter(o => o.k === 'lv')) { expect(o.p).toBeGreaterThan(0); expect(o.why.length).toBeGreaterThan(10); }
    expect(app.aiCalls[0].response_format).toEqual({ type: 'json_object' });
    expect(await noOverflow(app)).toBe(true);
    await app.click('#aiUndo');
    expect(await app.evaluate(() => window.__tfa.aio().length)).toBe(0);
  });
});

test.describe('düzeltme turu', () => {
  test.use({ ai: { r: [
    { reply: 'Ekledim.', actions: [{ do: 'levels', n: 2 }, { do: 'indicator', spec: { id: 'x', plots: [{ expr: 'rsii(14)', pane: 'osc' }] } }] },
    { reply: '', actions: [{ do: 'indicator', spec: { id: 'rsi14', title: 'RSI 14', plots: [{ expr: 'rsi(14)', pane: 'osc' }], levels: [30, 70],
      marks: { when: [{ a: 'rsi(14)', op: 'cross_up', b: 30 }], pos: 'below', fwd: 10 } } }] }] } });

  test('hatalı eylem bir kez modele geri gider, düzeltilmiş hâli uygulanır; geçmiş istatistiği gösterilir', async ({ app }) => {
    const out = await ask(app, 'RSI ekle ve seviyeleri çiz');
    expect(app.aiCalls.length).toBe(2);
    expect(app.aiCalls[1].messages.at(-1).content).toContain('rsii');
    expect(out).toContain('Geçmiş, geleceğin garantisi değildir.');
    expect(out).not.toContain('Uygulanamadı');
    const inds = await app.evaluate(() => window.__tfa.inds());
    expect(inds.find(i => i.id === 'rsi14')?.err).toBeNull();
    await app.click('#aiUndo');   // tek geri al iki turu birden geri alır
    expect(await app.evaluate(() => [window.__tfa.aio().length, window.__tfa.inds().length])).toEqual([0, 0]);
  });
});

test.describe('gösterge dili', () => {
  const plots = ['wma(20)', 'vwap()', 'obv()', 'stoch(14,3)', 'stochd(14,3)', 'cci(20)', 'mfi(14)', 'macdh(12,26,9)', 'bbup(20,2)'];
  test.use({ ai: { r: [{ reply: 'ok', actions: plots.map((e, i) => ({ do: 'indicator', spec: { id: 'g' + i, plots: [{ expr: e, pane: /vwap|wma|bb/.test(e) ? 'price' : 'osc' }] } })).slice(0, 8) }] } });
  test('yeni fonksiyonlar hatasız hesaplanır', async ({ app }) => {
    await ask(app, 'göstergeler');
    const inds = await app.evaluate(() => window.__tfa.inds());
    expect(inds.length).toBe(8);
    for (const i of inds) expect(i.err, i.id).toBeNull();
  });
});

test.describe('parite değişimi + analiz', () => {
  test.use({ ai: { r: [{ reply: 'ok', actions: [{ do: 'pair', sym: 'ETHUSDT' }, { do: 'levels', n: 3 }] }] } });
  test('analiz yeni paritenin mumları yüklendikten sonra yapılır ve o pariteye kaydedilir', async ({ app }) => {
    await ask(app, 'ETH aç, seviyeleri çiz');
    expect((await app.evaluate(() => window.__tfa.S())).sym).toBe('ETHUSDT');
    const saved = await app.evaluate(() => JSON.parse(localStorage.getItem('aiobj_ETHUSDT') || '[]').length);
    expect(saved).toBeGreaterThan(0);
  });
});

test.describe('açıklama paneli', () => {
  test.use({ settings: { lp: 1 }, ai: { r: [{ reply: 'ok', actions: [{ do: 'levels', n: 3 }] }] } });
  test('AI çizimleri panelde gruplanır', async ({ app }) => {
    await ask(app, 'destek direnç');
    const tab = app.locator('button[role=tab][data-k=lb]');   // telefonda alt sekme
    if (await tab.isVisible()) { await app.locator('#aiOut').evaluate(e => { e.hidden = true; }); await tab.click(); }
    await expect(app.locator('#lbPanel:visible, #sdLb:visible').first()).toContainText('AI çizimleri', { timeout: 3000 });
    await expect(app.locator('#lbPanel:visible, #sdLb:visible').first()).toContainText('dönüş noktası');
  });
});

test('fiyat alarmı canlı mumda tetiklenir', async ({ app }) => {
  const c0 = LAST[4], target = Math.round(c0 * 1.003);
  await app.click('#alBtn');
  await app.fill('#alPx', String(target));
  await app.click('.alGo');
  await app.click('#alX');
  expect(await app.evaluate(() => window.__tfa.alerts().length)).toBe(1);
  await app.evaluate(c => window.__px(c), Math.round(c0 * 1.006));
  await expect(app.locator('#alToast')).toBeVisible({ timeout: 3000 });
});

test('yakalanmamış hata Supabase\'e bildirilir (yerel değil, gerçek alan adında)', async ({ page }) => {
  const fs = await import('node:fs'), sent = [];
  await page.route(/^https?:\/\/(?!tfa\.test|127)/, r => r.abort());   // önce: sonra eklenen yönlendirmeler önceliklidir
  await page.route(/^https:\/\/tfa\.test\//, r => { const f = new URL(r.request().url()).pathname.slice(1) || 'index.html';
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html' }); } catch { return r.fulfill({ status: 404 }); } });
  await page.route(/supabase\.co\/rest\/v1\/rpc\/log_client_error/, r => { sent.push(JSON.parse(r.request().postData())); return r.fulfill({ json: true }); });
  await page.goto('https://tfa.test/app.html');
  await page.evaluate(() => { setTimeout(() => { throw new Error('deneme hatası'); }); setTimeout(() => { throw new Error('deneme hatası'); }); });
  await expect.poll(() => sent.length).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  expect(sent.filter(x => x.p_msg.includes('deneme hatası')).length).toBe(1);   // aynısı bir kez
  expect(sent[0].p_page).toContain('/app.html');
});
