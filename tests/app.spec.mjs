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
    expect(app.aiCalls.length).toBe(3);   // soru + düzeltme + sonuç yorumu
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

test.describe('AI çizimlerini konuşarak düzenleme', () => {
  test.use({ ai: { r: [
    { reply: 'ok', actions: [{ do: 'levels', n: 4 }, { do: 'trendline', dir: 'up' }] }, { reply: 'yorum', actions: [] },
    { reply: 'ok', actions: [{ do: 'remove', id: 'lv2' }, { do: 'update', id: 'ln1', tf: '4h' }, { do: 'alert_on', id: 'lv1' }] }, { reply: 'yorum', actions: [] },
    { reply: 'ok', actions: [{ do: 'remove', id: 'yok9' }] },
    { reply: 'Bulamadım.', actions: [] }] } });

  test('sil, başka zaman diliminden yeniden hesapla, çizime alarm kur; olmayan id modele geri bildirilir', async ({ app }) => {
    await ask(app, 'destek direnç ve trend');
    const ids0 = (await app.evaluate(() => window.__tfa.aio())).map(o => o.id);
    expect(ids0).toContain('lv2'); expect(ids0).toContain('ln1');
    const out = await ask(app, '2. seviyeyi sil, trendi 4 saatlikten hesapla, direncine alarm kur');
    expect(out).toContain('Kaldırıldı'); expect(out).toContain('(4s)'); expect(out).toContain('Alarm:');
    const aio = await app.evaluate(() => window.__tfa.aio());
    expect(aio.map(o => o.id)).not.toContain('lv2');
    const ln = aio.find(o => o.k === 'ln'); expect(ln.tf).toBe('4h'); expect(ln.src.do).toBe('trendline'); expect(ln.name).toContain('(4s)');
    const lv1 = aio.find(o => o.id === 'lv1');
    expect((await app.evaluate(() => window.__tfa.alerts())).some(a => Math.abs(a.price - lv1.p) < 1e-6)).toBe(true);
    // ekran özetinde id ve analiz türü modele gidiyor
    expect(app.aiCalls[2].messages.at(-1).content).toMatch(/ln1 "Yükselen trend çizgisi" \[trendline\]/);
    await ask(app, 'olmayanı sil');
    expect(app.aiCalls.length).toBe(6);   // hata düzeltme turuna gitti
    expect(app.aiCalls[5].messages.at(-1).content).toContain('var olanlar:');
  });
});

test.describe('yorum turu ve öneriler', () => {
  test.use({ ai: { r: [
    { reply: 'Seviyeler çizildi.', actions: [{ do: 'levels', n: 3 }, { do: 'vprofile' }] },
    { reply: 'Fiyat en yakın dirence çok yakın; POC aşağıda kalıyor.', actions: [{ do: 'clear_ai' }] }] } });
  test('analizden sonra model hesaplanan sonuçları görüp yorumlar; yorumdaki eylemler uygulanmaz', async ({ app }) => {
    const out = await ask(app, 'destek direnç');
    await expect(app.locator('#aiCm')).toHaveText('Fiyat en yakın dirence çok yakın; POC aşağıda kalıyor.');
    expect(app.aiCalls.length).toBe(2);
    expect(app.aiCalls[1].messages.at(-1).content).toContain('UYGULAMANIN HESAPLADIĞI SONUÇLAR: Direnç 1');
    expect((await app.evaluate(() => window.__tfa.aio())).length).toBeGreaterThan(2);   // clear_ai uygulanmadı
    await app.locator('#aiOut').evaluate(e => { e.hidden = true; });
    await app.focus('#aiQ');
    await expect(app.locator('#aiExs')).toContainText('En yakın seviyeye gelince haber ver');
    await expect(app.locator('#aiExs')).not.toContainText('Destek ve dirençleri çiz');
  });
});

test.describe('sohbet geçmişi', () => {
  test.use({ ai: { r: [
    { reply: 'Alıcılar son 3 mumda zayıf; üst zaman yükselişte.', actions: [] },
    { reply: 'RSI eklendi.', actions: [{ do: 'indicator', spec: { id: 'rsi14', plots: [{ expr: 'rsi(14)', pane: 'osc' }] } }] }] } });
  test('eylemsiz cevaplar sohbet ekranında saklanır, eylemli olanlar saklanmaz; yenilemede kalır', async ({ app }) => {
    await expect(app.locator('#chBtn')).toBeHidden();
    await ask(app, 'Şu an ne oluyor?');
    await ask(app, 'RSI ekle');
    await app.locator('#aiOut').evaluate(e => { e.hidden = true; });
    await app.click('#chBtn');
    await expect(app.locator('#chSheet .chI')).toHaveCount(1);
    await expect(app.locator('#chSheet')).toContainText('Alıcılar son 3 mumda zayıf');
    expect(await noOverflow(app)).toBe(true);
    await app.click('#chX');
    await app.reload();
    await expect.poll(() => app.evaluate(() => window.__tfa && window.__tfa.bars())).toBeGreaterThan(500);
    await app.click('#chBtn');
    await expect(app.locator('#chSheet .chI')).toHaveCount(1);
  });
});

test.describe('yatay telefon', () => {
  test.use({ viewport: { width: 844, height: 390 }, settings: { xr: true }, ai: { r: [{ reply: 'Çizildi.', actions: [{ do: 'levels', n: 2 }] }, { reply: 'yorum', actions: [] }] } });
  test('grafik ekranın çoğunu kaplar; AI düğmeyle açılır, kapanır; dikeye dönünce düzen geri gelir', async ({ app }) => {
    test.skip(test.info().project.name !== 'telefon', 'yalnızca telefon');
    const h = id => app.evaluate(id => document.getElementById(id).getBoundingClientRect().height, id);
    expect(await h('pane')).toBeGreaterThan(390 * .8);
    expect(await noOverflow(app)).toBe(true);
    await expect(app.locator('header #legend')).toHaveCount(1);
    await app.click('#aiFab');
    await expect(app.locator('body')).toHaveClass(/aiOpen/);
    await ask(app, 'destek direnç');
    await app.click('#aiX');
    await expect(app.locator('body')).not.toHaveClass(/aiOpen/);
    await app.setViewportSize({ width: 390, height: 780 });
    await expect(app.locator('header #legend')).toHaveCount(0);
    await expect(app.locator('#aiFab')).toBeHidden();
    expect(await noOverflow(app)).toBe(true);
  });
});

test('grafikte basılı tutma metin seçmez; AI cevabı seçilebilir', async ({ app }) => {
  const us = sel => app.evaluate(sel => { const cs = getComputedStyle(document.querySelector(sel)); return cs.userSelect || cs.webkitUserSelect; }, sel);
  expect(await us('#pane')).toBe('none');
  expect(await us('#ohlc')).toBe('none');
  expect(await us('#aiOutIn')).toBe('text');
  expect(await us('#aiQ')).toBe('text');
  // sürükleyerek seçim denemesi: hiçbir şey seçilmemeli
  const b = await app.locator('#over').boundingBox();
  await app.mouse.move(b.x + 20, b.y + 15); await app.mouse.down(); await app.mouse.move(b.x + b.width * .6, b.y + 40, { steps: 8 }); await app.mouse.up();
  expect(await app.evaluate(() => String(getSelection()))).toBe('');
});

test.describe('tanıtım sayfası', () => {
  test('girişsiz: giriş düğmeleri; girişli: hesap ve asistan', async ({ page }) => {
    await page.route(/^https?:\/\/(?!127)/, r => r.abort());
    await page.goto('/index.html');
    await expect(page.locator('[data-auth=nav]')).toHaveText('Giriş');
    expect(await noOverflow(page)).toBe(true);
    await page.evaluate(() => localStorage.setItem('sb-x-auth-token', JSON.stringify({ access_token: 't' })));
    await page.reload();
    await expect(page.locator('[data-auth=nav]')).toHaveText('Hesabım');
    await expect(page.locator('[data-auth=ai]')).toHaveAttribute('href', 'app.html');
    await expect(page.locator('.plans')).toContainText('toplam 5 soru');
  });
});

test('yasal sayfalar ve paylaşım etiketleri', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => r.abort());
  for (const p of ['/kosullar.html', '/gizlilik.html', '/404.html']) { await page.goto(p); expect(await noOverflow(page)).toBe(true); }
  await page.goto('/index.html');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /img\/og\.jpg$/);
  await expect(page.locator('footer a[href="kosullar.html"]')).toHaveCount(1);
  const r = await page.request.get('/img/og.jpg'); expect(r.ok()).toBe(true);
});
