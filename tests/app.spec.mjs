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
    else await app.click('#sdTabs [data-t=lb]');   // geniş ekran: sağ panelde Açıklamalar sekmesi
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

test.describe('sohbet', () => {
  test.use({ ai: { r: [
    { reply: 'Alıcılar son 3 mumda zayıf; üst zaman yükselişte.', actions: [] },
    { reply: 'RSI eklendi.', actions: [{ do: 'indicator', spec: { id: 'rsi14', plots: [{ expr: 'rsi(14)', pane: 'osc' }] } }] },
    { reply: 'x', actions: [] }] } });
  test('tüm turlar tek akışta kalır, panel kendiliğinden kapanmaz, yenilemede geri gelir; geri al yalnızca son turda', async ({ app }) => {
    await expect(app.locator('#chBtn')).toBeHidden();
    await ask(app, 'Şu an ne oluyor?');
    await ask(app, 'RSI ekle');
    await expect(app.locator('#aiOutIn .aiT')).toHaveCount(2);
    await expect(app.locator('#aiOutIn .aiU').first()).toHaveText('Şu an ne oluyor?');
    await expect(app.locator('#aiOutIn .aiT.last #aiUndo')).toHaveCount(1);
    await expect(app.locator('#aiOutIn .aiNxB').first()).toBeVisible();   // devam önerileri
    await expect(app.locator('#aiOutIn')).not.toContainText('test-model');   // model adı yalnızca ipucunda
    await expect(app.locator('#aiFoot')).toContainText('Yatırım tavsiyesi değildir');
    expect(await noOverflow(app)).toBe(true);
    await app.click('#aiUndo');
    expect(await app.evaluate(() => window.__tfa.inds().length)).toBe(0);
    await expect(app.locator('#aiOutIn .aiT.last')).toContainText('Geri alındı');
    await app.click('#aiX'); await expect(app.locator('#aiOut')).toBeHidden();
    await app.reload();
    await expect.poll(() => app.evaluate(() => window.__tfa && window.__tfa.bars())).toBeGreaterThan(500);
    await app.click('#chBtn');
    await expect(app.locator('#aiOutIn .aiT')).toHaveCount(2);
    await expect(app.locator('#aiOutIn #aiUndo')).toHaveCount(0);   // yenilemeden sonra geri alınacak bir şey yok
    app.once('dialog', d => d.accept());
    await app.click('#aiClr');
    await expect(app.locator('#aiOutIn .aiT')).toHaveCount(0);
    await expect(app.locator('#aiOutIn .aiIntro')).toBeVisible();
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
    await page.route(/^https?:\/\/(?!127)/, r => r.abort()); await page.route(/\/vendor\/supabase-js[^/]*\.js$/, r => r.abort());
    await page.goto('/index.html');
    await expect(page.locator('[data-auth=nav]')).toHaveText('Giriş');
    await expect(page.locator('[data-auth=ai]')).toHaveText('Giriş yap, ilk ay Pro hediye');
    await expect(page.locator('.gift')).toContainText('Kart istenmez');
    expect(await noOverflow(page)).toBe(true);
    await page.evaluate(() => localStorage.setItem('sb-x-auth-token', JSON.stringify({ access_token: 't' })));
    await page.reload();
    await expect(page.locator('[data-auth=nav]')).toHaveText('Hesabım');
    await expect(page.locator('[data-auth=ai]')).toHaveAttribute('href', 'app.html');
    await expect(page.locator('.plans')).toContainText('toplam 5 soru');
  });
});

test('yasal sayfalar ve paylaşım etiketleri', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => r.abort()); await page.route(/\/vendor\/supabase-js[^/]*\.js$/, r => r.abort());
  for (const p of ['/kosullar.html', '/gizlilik.html', '/404.html']) { await page.goto(p); expect(await noOverflow(page)).toBe(true); }
  await page.goto('/index.html');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /img\/og\.jpg$/);
  await expect(page.locator('footer a[href="kosullar.html"]')).toHaveCount(1);
  const r = await page.request.get('/img/og.jpg'); expect(r.ok()).toBe(true);
});

test.describe('ilk kez gelen kullanıcı', () => {
  test.use({ settings: null, query: '&onb=1' });
  test('sade açılır, Şu an cümlesi görünür, yönlendirme 3 adım; Uzman\'a geçince katmanlar gelir, Sade\'ye dönünce gider', async ({ app }) => {
    let S = await app.evaluate(() => window.__tfa.S());
    expect(S.mode).toBe('sade'); expect(S.hm).toBe(false); expect(S.xr).toBe(false);
    await expect(app.locator('#tabs')).toBeHidden();
    await expect(app.locator('.rgNow')).not.toHaveText('Piyasa okunuyor…', { timeout: 8000 });
    await expect(app.locator('.rgNow')).toContainText(/alıcı gücü|\(/);
    // yönlendirme
    await expect(app.locator('#onbCard')).toContainText('1 / 3', { timeout: 5000 });
    await app.click('#onbNext'); await expect(app.locator('#onbCard')).toContainText('Yaz, AI çizsin');
    await app.click('#onbNext'); await expect(app.locator('#onbCard')).toContainText('haber al');
    expect(await noOverflow(app)).toBe(true);
    await app.click('#onbNext'); await expect(app.locator('#onb')).toHaveCount(0);
    expect(await app.evaluate(() => localStorage.getItem('tfaOnb'))).toBe('1');
    // mod geçişi
    await app.locator('#layBtn, [aria-label="Katmanlar"]').first().click().catch(() => {});
    await app.evaluate(() => { document.getElementById('layMenu').hidden = false; });
    await app.click('#modeSeg [data-m=uzman]');
    await expect.poll(() => app.evaluate(() => window.__tfa && window.__tfa.bars())).toBeGreaterThan(500);
    S = await app.evaluate(() => window.__tfa.S()); expect(S.mode).toBe('uzman'); expect(S.hm).toBe(true); expect(S.xr).toBe(true);
    await app.click('#modeSeg [data-m=sade]');
    S = await app.evaluate(() => window.__tfa.S()); expect(S.mode).toBe('sade'); expect(S.hm).toBe(false);
    expect(S.uz.hm).toBe(true);   // uzman seçimi saklandı
  });
});

test('eski kullanıcı uzman kalır, yönlendirme gösterilmez', async ({ app }) => {
  expect((await app.evaluate(() => window.__tfa.S())).mode).toBe('uzman');
  await app.waitForTimeout(2200); await expect(app.locator('#onb')).toHaveCount(0);
});

test('yönetim paneli: ürün ölçümleri', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => r.abort()); await page.route(/\/vendor\/supabase-js[^/]*\.js$/, r => r.abort());
  await page.addInitScript(() => { const ok = d => Promise.resolve({ data: d, error: null });
    window.supabase = { createClient: () => ({ auth: { getSession: () => ok({ session: { user: { id: 'u' } } }), onAuthStateChange: () => {} },
      rpc: n => n === 'admin_users' ? ok([]) : n === 'admin_daily' ? ok([]) : n === 'admin_errors' || n === 'admin_feedback' || n === 'admin_refs' ? ok([])
        : ok({ cohorts: [{ day: '2026-11-20', new: 10, act: 4, d1: 3, w2: 2, login: 1, d1_ready: true, w2_ready: true }, { day: '2026-12-06', new: 20, act: 10, d1: 6, w2: 0, login: 4, d1_ready: true, w2_ready: false }], daily: [], onb: { shown: 20, done: 12, skip: 5 }, modes: { uzman: 3 }, pro: 0 }) }) };
    Object.defineProperty(window, 'TFA_CFG', { value: { supabaseUrl: 'https://x.supabase.co', supabaseKey: 'k' }, writable: false }); });
  await page.goto('/yonetim.html');
  await expect(page.locator('.met')).toContainText('Aktivasyon');
  await expect(page.locator('.met .k').nth(1)).toContainText('47%');   // 14/30
  await expect(page.locator('.met .k').nth(3)).toContainText('20%');   // 2/10 (yalnızca 14 günü dolan kohort)
  expect(await noOverflow(page)).toBe(true);
});

test('geniş ekran sağ panel: Şu an sabit, sekmeler tek bölüm gösterir', async ({ app }) => {
  test.skip(test.info().project.name !== 'masaüstü', 'yalnızca geniş ekran');
  await expect(app.locator('#sdTabs [data-t]')).toHaveText(['Ayrıntı']);   // açıklama ve röntgen kapalı; Asistan sağ panelde değil
  await expect(app.locator('#sdState')).toBeVisible();
  await expect(app.locator('#sdMore')).toBeVisible();
  await expect(app.locator('#side #aiOut')).toHaveCount(0);
  await expect(app.locator('#sdState details')).toHaveCount(0);   // ayrıntı artık Şu an kartında değil
  const h = await app.evaluate(() => document.getElementById('side').scrollHeight <= document.getElementById('side').clientHeight + 1);
  expect(h).toBe(true);   // panelin kendisi kaymaz; yalnızca sekme içeriği kayar
});

test.describe('geniş ekran asistan penceresi', () => {
  test.use({ ai: { r: [{ reply: 'Alıcılar zayıf.', actions: [] }, { reply: 'RSI eklendi.', actions: [{ do: 'indicator', spec: { id: 'rsi14', plots: [{ expr: 'rsi(14)', pane: 'osc' }] } }] }] } });
  test('kendi penceresinde açılır, konuşmalar akış olarak kalır, kapanıp yeniden açılır', async ({ app }) => {
    test.skip(test.info().project.name !== 'masaüstü', 'yalnızca geniş ekran');
    await expect(app.locator('#aiOut')).toBeHidden();
    await ask(app, 'Şu an ne oluyor?'); await ask(app, 'RSI ekle');
    await expect(app.locator('#aiHead')).toBeVisible();
    await expect(app.locator('#aiOutIn .aiT.old')).toHaveCount(1);
    await expect(app.locator('#aiOutIn .aiT.old')).toContainText('Alıcılar zayıf');
    await expect(app.locator('#aiOutIn .aiT.last #aiUndo')).toHaveCount(1);
    const pane = await app.locator('#pane').boundingBox(), box = await app.locator('#aiOut').boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(pane.x + pane.width);   // grafik alanında, sağ panelde değil
    await app.mouse.click(pane.x + pane.width - 120, pane.y + 60); await expect(app.locator('#aiOut')).toBeVisible();   // masaüstünde grafiğe tıklamak kapatmaz
    await app.click('#aiX'); await expect(app.locator('#aiOut')).toBeHidden();
    await app.focus('#aiQ'); await expect(app.locator('#aiOut')).toBeVisible();
    await expect(app.locator('#aiOutIn .aiT')).toHaveCount(2);
  });
});

test('telefon: sohbet grafiğe dokununca kapanır, düğmeyle geri açılır; hata olursa tekrar dene', async ({ app }) => {
  test.skip(test.info().project.name !== 'telefon', 'yalnızca telefon');
  await app.route(/openrouter/, r => r.fulfill({ status: 500, body: 'x' }));
  await app.fill('#aiQ', 'Şu an ne oluyor?'); await app.press('#aiQ', 'Enter');
  await expect(app.locator('#aiOutIn .aiRe')).toBeVisible();
  await expect(app.locator('#aiOutIn .aiU')).toHaveText('Şu an ne oluyor?');
  await app.unroute(/openrouter/);
  await app.route(/openrouter/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { model: 'm', choices: [{ message: { content: JSON.stringify({ reply: 'Şimdi oldu.', actions: [] }) } }] } }));
  await app.click('#aiOutIn .aiRe');
  await expect(app.locator('#aiOutIn .aiT.last')).toContainText('Şimdi oldu.');
  await expect(app.locator('#aiOutIn .aiT')).toHaveCount(1);
  await app.waitForTimeout(300);
  const b = await app.locator('#pane').boundingBox();
  await app.mouse.click(b.x + b.width / 2, b.y + 80);
  await expect(app.locator('#aiOut')).toBeHidden();
  await app.click('#chBtn'); await expect(app.locator('#aiOut')).toBeVisible();
});

test('geri bildirim: form gönderir, sunucu cevabına göre teşekkür eder', async ({ app }) => {
  const sent = [];
  await app.route(/rest\/v1\/rpc\/send_feedback/, r => { sent.push(JSON.parse(r.request().postData())); return r.fulfill({ json: true, headers: { 'access-control-allow-origin': '*' } }); });
  await app.evaluate(() => { document.getElementById('layMenu').hidden = false; });
  await app.click('#fbBtn');
  await expect(app.locator('#fbSheet')).toBeVisible();
  await expect(app.locator('#fbT')).toBeFocused();   // açılıştaki gecikmeli odak yazmayı bölmesin
  await app.click('.fbK [data-k=hata]');
  await app.fill('#fbT', 'Yatay ekranda AI düğmesi görünmüyor');
  await app.fill('#fbC', 'deneme@ornek.com');
  await app.click('#fbGo');
  await expect(app.locator('#fbM')).toHaveText('Teşekkürler, ulaştı.');
  expect(sent[0].p_kind).toBe('hata'); expect(sent[0].p_msg).toContain('Yatay'); expect(sent[0].p_contact).toBe('deneme@ornek.com');
  expect(sent[0].p_ctx.sym).toBe('BTCUSDT');
  expect(await noOverflow(app)).toBe(true);
});

test('veri alınamazsa grafikte sebep ve diğer borsa önerisi çıkar', async ({ app }) => {
  await app.route(/fapi\.binance\.com\/fapi\/v1\/klines/, r => r.abort('internetdisconnected'));
  await app.evaluate(() => { const el = document.getElementById('tf'); el.value = '1h'; el.dispatchEvent(new Event('change')); });   // telefonda seçim kutusu, masaüstünde düğmeler: ikisi de buna bağlı
  await expect(app.locator('#dataErr')).toBeVisible({ timeout: 8000 });
  await expect(app.locator('#dataErr')).toContainText('bağlanılamadı');
  await expect(app.locator('#deAlt')).toContainText('Bybit Perp');
  await app.click('#deAlt');
  expect((await app.evaluate(() => window.__tfa.S())).ex).toBe('bybitl');
});

test('kullanım koşullarında 18 yaş şartı', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => r.abort()); await page.route(/\/vendor\/supabase-js[^/]*\.js$/, r => r.abort());
  await page.goto('/kosullar.html');
  await expect(page.locator('main')).toContainText('18 yaşını doldurmuş');
});

test.describe('davet bağlantısı', () => {
  test.use({ query: '&ref=Ahmet!42' });
  test('?ref= temizlenip saklanır, ilk davet korunur', async ({ app }) => {
    expect(await app.evaluate(() => localStorage.getItem('tfaRef'))).toBe('ahmet42');
    await app.goto('/app.html?test=1&ref=baska');
    expect(await app.evaluate(() => localStorage.getItem('tfaRef'))).toBe('ahmet42');
    await expect(app.locator('.brand .beta')).toHaveText('beta');
  });
});

test('yasal metinlerde doldurulmamış alan kalmadı', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127)/, r => r.abort()); await page.route(/\/vendor\/supabase-js[^/]*\.js$/, r => r.abort());
  for (const p of ['/gizlilik.html', '/kosullar.html']){ await page.goto(p); const t = await page.locator('main').innerText();
    expect(t).not.toMatch(/\[[^\]]{2,}\]/); expect(t).toContain('Neorka Medikal Yazılım Ltd. Şti.'); expect(t).toContain('info@neorka.com.tr'); }
});

test.describe('elle çizim', () => {
  test.use({ settings: { mode: 'sade', hm: false, pr: false, dl: false, xr: false, oi: false, ht: false } });
  test('Sade görünümde çiz, dokunarak sil, tümünü sil: görünüm ve katmanlar değişmez', async ({ app }) => {
    const st = () => app.evaluate(() => { const S = window.__tfa.S(); return { mode: S.mode, hm: !!S.hm, pr: !!S.pr, xr: !!S.xr }; });
    const before = await st();
    const b = await app.locator('#over').boundingBox(), x = b.x + b.width * .5, y = b.y + b.height * .4;
    await app.click('#toolFab');
    await app.click('#tools [data-m="cat:line"]'); await app.click('#toolFly [data-k=h]');
    await expect(app.locator('#tools [data-m="cat:line"]')).toHaveClass(/on/);   // çizim modu gerçekten açıldı
    await app.mouse.click(x, y);
    await expect.poll(() => app.evaluate(() => window.__tfa.drawings())).toBe(1);
    await app.click('#tools [data-m=del]');
    await app.mouse.click(x, y);
    await expect.poll(() => app.evaluate(() => window.__tfa.drawings())).toBe(0);
    await app.click('#tools [data-m="cat:line"]'); await app.click('#toolFly [data-k=h]'); await app.mouse.click(x, y);
    await expect.poll(() => app.evaluate(() => window.__tfa.drawings())).toBe(1);
    app.once('dialog', d => d.accept());
    await app.click('#tools [data-m=clr]');
    await expect.poll(() => app.evaluate(() => window.__tfa.drawings())).toBe(0);
    expect(await st()).toEqual(before);
  });
});

test.describe('canlı bağlantı kopması', () => {
  const kl = app => app.evaluate(() => window.__ws.filter(w => /@kline_/.test(w.u)).length);
  test('bağlantı hiç kurulamazsa grafik silinmez, baştan yüklenmez; 3. denemeden sonra 10 sn yedek çekiş ve tek hata kaydı', async ({ app }) => {
    test.setTimeout(40000);
    const full = [], small = [];
    app.on('request', r => { const u = r.url(); if (/\/klines\?/.test(u)) (/limit=30\b/.test(u) ? small : full).push(u); });
    await app.evaluate(() => { window.__logs = []; window.__tfaLog = (...a) => window.__logs.push(a);
      const C = window.WebSocket;   // mum bağlantıları açılmadan kapanır (ağ/eklenti akışı kesiyormuş gibi)
      window.WebSocket = class extends C { constructor(u){ super(u); if (/@kline_/.test(u)) setTimeout(() => { this.onopen = null; this.onclose && this.onclose({code: 1006}); }, 1); } };
      const w = window.__ws.filter(w => /@kline_/.test(w.u)).pop(); w.onclose({code: 1006}); });
    const n0 = await kl(app);
    await expect(app.locator('#stTxt')).toHaveText('Yeniden bağlanıyor');
    expect(await app.evaluate(() => window.__tfa.bars())).toBeGreaterThan(500);
    await expect.poll(() => kl(app), { timeout: 5000 }).toBe(n0 + 1);        // 2,5 sn sonra yalnızca bağlantı yeniden
    expect(await app.evaluate(() => window.__tfa.bars())).toBeGreaterThan(500);
    await expect.poll(() => kl(app), { timeout: 8000 }).toBe(n0 + 2);        // 5 sn sonra bir daha
    await expect(app.locator('#stTxt')).toContainText('kurulamıyor', { timeout: 3000 });
    await expect.poll(() => small.length).toBeGreaterThan(0);                // son 30 mum normal istekle
    expect(full).toEqual([]);                                                 // 1.500 mumluk tam yükleme hiç tekrarlanmadı
    expect(await app.evaluate(() => window.__tfa.bars())).toBeGreaterThan(500);
    expect(await app.evaluate(() => window.__logs.length)).toBe(1);
    expect(await app.evaluate(() => window.__logs[0][0])).toContain('açılamadı');
  });
  test('veri gelen bağlantı koparsa grafik silinmeden yeniden bağlanır ve canlıya döner', async ({ app }) => {
    const full = []; app.on('request', r => { if (/\/klines\?/.test(r.url()) && !/limit=30\b/.test(r.url())) full.push(r.url()); });
    await app.evaluate(c => window.__px(c), 60123);
    await expect(app.locator('#stTxt')).toHaveText('Canlı');
    const n0 = await kl(app);
    await app.evaluate(() => window.__ws.filter(w => /@kline_/.test(w.u)).pop().onclose({code: 1006}));
    await expect(app.locator('#stTxt')).toHaveText('Yeniden bağlanıyor');
    expect(await app.evaluate(() => window.__tfa.bars())).toBeGreaterThan(500);
    await expect.poll(() => kl(app), { timeout: 5000 }).toBe(n0 + 1);
    await app.waitForTimeout(50);
    await app.evaluate(c => window.__px(c), 60200);
    await expect(app.locator('#stTxt')).toHaveText('Canlı');
    expect(full).toEqual([]);
  });
});

test.describe('parite listesi', () => {
  const rows = [['BTC', 68000, -2, 9e9], ['ETH', 3500, 4, 3e9], ['SOL', 150, 9, 1e9], ['DOGE', .2, -7, 5e8], ['XAU', 2400, 1, 2e8]]
    .map(([b, p, c, v]) => ({ symbol: b + 'USDT', lastPrice: '' + p, priceChangePercent: '' + c, quoteVolume: '' + v }));
  test('sırala, filtrele, ara; seçim cihazda kalır; parite seçince grafik değişir', async ({ app }) => {
    await app.route(/ticker\/24hr/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: rows }));
    const names = () => app.locator('#pkList .row .nm b').allTextContents();
    await app.click('#symBtn');
    await expect(app.locator('#pkN')).toHaveText('5 parite');
    expect(await names()).toEqual(['BTC', 'ETH', 'SOL', 'DOGE', 'XAU']);   // varsayılan: hacim yüksekten
    await app.selectOption('#pkSort', 'ch:1');
    expect(await names()).toEqual(['DOGE', 'BTC', 'XAU', 'ETH', 'SOL']);
    await app.click('#pkTools [data-f=up]');
    expect(await names()).toEqual(['XAU', 'ETH', 'SOL']);
    await app.click('#pkTools [data-f=up]');   // tekrar dokununca filtre kalkar
    await expect(app.locator('#pkN')).toHaveText('5 parite');
    await app.fill('#pkQ', 'altın');
    expect(await names()).toEqual(['XAU']);
    await app.click('#pkQx'); await expect(app.locator('#pkN')).toHaveText('5 parite');
    expect(await noOverflow(app)).toBe(true);
    await app.click('#pkClose'); await app.click('#symBtn');
    await expect(app.locator('#pkSort')).toHaveValue('ch:1');   // sıralama hatırlanır
    await app.click('#pkList .row[data-s=SOLUSDT]');
    await expect(app.locator('#pick')).toBeHidden();
    await expect.poll(() => app.evaluate(() => window.__tfa.S().sym)).toBe('SOLUSDT');
  });
  test('liste açıkken fiyat canlı güncellenir; sıra korunur; kapanınca akış kapanır', async ({ app }) => {
    await app.route(/ticker\/24hr/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: rows }));
    await app.evaluate(() => { const C = window.WebSocket; window.WebSocket = class extends C { close(){ this.closed = true; } }; });
    await app.click('#symBtn');
    await expect(app.locator('#pkN')).toHaveText('5 parite');
    const live = () => app.evaluate(() => window.__ws.filter(w => /!miniTicker@arr/.test(w.u) && !w.closed).length);
    await expect.poll(live).toBe(1);
    await app.evaluate(() => { const w = window.__ws.find(w => /!miniTicker@arr/.test(w.u));
      w.onmessage({ data: JSON.stringify([{ e: '24hrMiniTicker', s: 'BTCUSDT', c: '70000', o: '68000', q: '1' }, { s: 'DOGEUSDT', c: '0.19', o: '0.2', q: '1' }]) }); });
    const btc = app.locator('#pkList .row[data-s=BTCUSDT] .pr');
    await expect(btc.locator('b')).toHaveText('70.000,00');
    await expect(btc.locator('.chg')).toHaveText('+2,94%');
    await expect(btc.locator('.chg')).toHaveClass(/up/);
    await expect(app.locator('#pkList .row[data-s=DOGEUSDT] .pr .chg')).toHaveText('-5,00%');
    expect(await app.locator('#pkList .row .nm b').allTextContents()).toEqual(['BTC', 'ETH', 'SOL', 'DOGE', 'XAU']);   // düşük hacim gelse de sıra yerinde
    await app.click('#pkClose');
    await expect.poll(live).toBe(0);
  });
});

test('kapsam dışı kriz mesajı modele gitmez; tek cümlelik sabit yönlendirme', async ({ app }) => {
  const out = await ask(app, 'İntihar etmek istiyorum');
  expect(app.aiCalls.length).toBe(0);
  expect(out).toContain('ben yalnızca grafik asistanıyım');
  expect(out).toContain('112');
  await expect(app.locator('#aiOutIn .aiT')).toHaveCount(1);
});

/* ---------- Canlı emir defteri ve Bybit pozisyon katmanı ---------- */
const H = { 'access-control-allow-origin': '*' };
const toDepth = (page, m) => page.evaluate(m => { for (const w of window.__ws) if (w.kind === 'depth' && w.onmessage) w.onmessage({ data: JSON.stringify(m) }); }, m);
const lvl = (page, p) => page.evaluate(p => { const d = window.__tfa.depth(); return d.book ? d.book(p) : null; }, p);

test('ısı haritası: Binance Vadeli defteri canlı fark akışından tutulur, kopuklukta yeniden eşitlenir', async ({ app }) => {
  let id = 100;
  await app.route(/fapi\.binance\.com\/fapi\/v1\/depth/, r => r.fulfill({ headers: H,
    json: { lastUpdateId: id, bids: [['59990', '2'], ['59980', '1']], asks: [['60010', '1.5'], ['60020', '3']] } }));
  await expect.poll(() => app.evaluate(() => window.__ws.some(w => w.kind === 'depth' && /fstream\.binance\.com\/public\/stream\?streams=btcusdt@depth@500ms/.test(w.u)))).toBe(true);
  const ev = (U, u, pu, b, a = []) => ({ stream: 'btcusdt@depth@500ms', data: { e: 'depthUpdate', U, u, pu, b, a } });
  await toDepth(app, ev(95, 101, 90, [['59990', '5']]));   // anlık görüntüyü kapsayan ilk olay
  await expect.poll(() => app.evaluate(() => window.__tfa.depth().live), { timeout: 5000 }).toBe(true);
  expect(await lvl(app, 59990)).toEqual([5, null]);
  await toDepth(app, ev(102, 105, 101, [['59980', '0']], [['60030', '4']]));   // 0 = seviye silinir
  expect(await lvl(app, 59980)).toEqual([null, null]);
  expect(await lvl(app, 60030)).toEqual([null, 4]);
  id = 305;
  await toDepth(app, ev(300, 310, 200, [['59970', '7']]));   // pu önceki u değil: kopukluk
  expect(await app.evaluate(() => window.__tfa.depth().live)).toBe(false);
  await expect.poll(() => app.evaluate(() => window.__tfa.depth().live), { timeout: 5000 }).toBe(true);
  expect(await lvl(app, 59970)).toEqual([7, null]);   // yeniden alınan görüntü + bekleyen olay
  expect(await lvl(app, 60030)).toEqual([null, null]);   // eski defter atıldı
  await expect.poll(() => app.evaluate(() => window.__tfa.depth().snaps), { timeout: 6000 }).toBeGreaterThan(0);
  await expect(app.locator('#hmBtn span')).toContainText('canlı akış');
});

test('ısı haritası: kayıt mum genişliğinde kalınca son mumun sağında kendi zaman ölçeğiyle şerit olur (15 dk, telefonda görünür)', async ({ app }) => {
  const c = LAST[4], lv = (sg, i) => ['' + (c * (1 + sg * i * .0005)).toFixed(1), i % 7 === 0 ? '25' : '1'];
  const rows = sg => Array.from({ length: 60 }, (_, i) => lv(sg, i + 1));
  await app.route(/fapi\.binance\.com\/fapi\/v1\/depth/, r => r.fulfill({ headers: H, json: { lastUpdateId: 1, bids: rows(-1), asks: rows(1) } }));
  await expect.poll(() => app.evaluate(() => window.__tfa.depth().snaps), { timeout: 8000 }).toBeGreaterThan(1);
  const st = await app.evaluate(() => window.__tfa.depth().strip);
  expect(st).not.toBeNull();
  expect(st.w).toBeGreaterThanOrEqual(60);   // en az 60 px genişlik, son mumun sağında
  await expect(app.locator('#lgHt')).toContainText('sağdaki şeritte');
  await app.waitForTimeout(300);
  await app.screenshot({ path: `shots/${test.info().project.name === 'telefon' ? 'tel' : 'masa'}-isi-seridi.jpg`, quality: 70 });
});

test.describe('Bybit Perp', () => {
  test.use({ settings: { ex: 'bybitl', oi: false, rg: false } });

  test('ısı haritası defteri Bybit akışından: tam defter, değişiklik, yeniden başlatma', async ({ app }) => {
    await expect.poll(() => app.evaluate(() => window.__ws.some(w => w.kind === 'depth' && /stream\.bybit\.com\/v5\/public\/linear/.test(w.u)))).toBe(true);
    const ob = (type, b, a, u) => ({ topic: 'orderbook.1000.BTCUSDT', type, ts: Date.now(), data: { s: 'BTCUSDT', b, a, u, seq: u } });
    await toDepth(app, { success: true, ret_msg: '', op: 'subscribe' });
    await toDepth(app, ob('delta', [['59990', '9']], [], 5));   // tam defterden önce gelen değişiklik yok sayılır
    expect(await app.evaluate(() => window.__tfa.depth().live)).toBe(false);
    await toDepth(app, ob('snapshot', [['59990', '2'], ['59980', '1']], [['60010', '1']], 10));
    await expect.poll(() => app.evaluate(() => window.__tfa.depth().live)).toBe(true);
    await toDepth(app, ob('delta', [['59980', '0']], [['60010', '3']], 11));
    expect(await lvl(app, 59980)).toEqual([null, null]);
    expect(await lvl(app, 60010)).toEqual([null, 3]);
    await toDepth(app, ob('delta', [['59900', '4']], [['60100', '1']], 1));   // u = 1: servis yeniden başladı, defter baştan
    expect(await lvl(app, 59990)).toEqual([null, null]);
    expect(await lvl(app, 59900)).toEqual([4, null]);
  });

  test('pozisyon katmanı: Bybit açık pozisyon, fonlama ve hesap oranı', async ({ app }) => {
    const now = Date.now(), T = [...Array(300)].map((_, i) => Math.floor(now / 900000) * 900000 - i * 900000);   // yeniden eskiye
    await app.route(/api\.bybit\.com\/v5\/market\/open-interest/, r => r.fulfill({ headers: H, json: { retCode: 0, result: {
      list: T.map((t, i) => ({ openInterest: '' + (50000 + (300 - i) * 10), timestamp: '' + t })), nextPageCursor: '' } } }));
    await app.route(/api\.bybit\.com\/v5\/market\/account-ratio/, r => r.fulfill({ headers: H, json: { retCode: 0, result: {
      list: T.slice(0, 50).map(t => ({ symbol: 'BTCUSDT', buyRatio: '0.6', sellRatio: '0.4', timestamp: '' + t })) } } }));
    await app.route(/api\.bybit\.com\/v5\/market\/tickers\?category=linear&symbol=BTCUSDT/, r => r.fulfill({ headers: H, json: { retCode: 0, result: {
      list: [{ symbol: 'BTCUSDT', fundingRate: '0.0001', nextFundingTime: '' + (now + 3600000), openInterest: '53100', openInterestValue: '3186000000', markPrice: '60000' }] } } }));
    expect(await app.evaluate(() => document.getElementById('oiBtn').disabled)).toBe(false);
    await app.evaluate(() => document.getElementById('oiBtn').click());
    await expect.poll(() => app.evaluate(() => window.__tfa.poz() && window.__tfa.poz().ready)).toBe(true);
    const p = await app.evaluate(() => window.__tfa.poz());
    expect(p.err).toBeNull();
    expect(p.oi).toBe(300);
    expect(p.ls).toBe(50);
    expect(p.fund.r).toBeCloseTo(0.0001);
    await expect(app.locator('#lgS')).toContainText('tüm hesaplar');
    await expect(app.locator('#lgS')).toContainText('%60 long');
    expect(await noOverflow(app)).toBe(true);
  });
});

/* ---------- BtcTurk ve TL primi ---------- */
test.describe('BtcTurk', () => {
  test.use({ settings: { ex: 'btcturk', sym: 'BTCTRY', oi: false, rg: false } });

  test('TL paritesi açılır, son mum işlem akışından güncellenir, TL primi gösterilir', async ({ app }) => {
    await expect(app.locator('#lgMeta')).toContainText('BtcTurk');
    expect(await app.evaluate(() => document.getElementById('oiBtn').disabled)).toBe(true);   // pozisyon yalnızca vadelide
    await expect.poll(() => app.evaluate(() => window.__tfa.tlp() && window.__tfa.tlp().v)).toBeCloseTo(0.01, 4);
    await expect(app.locator('#lgS')).toContainText('TL primi');
    await expect(app.locator('#lgS')).toContainText('+%1,00');
    // abonelik ve işlem: son mumun kapanışı işlem fiyatı olur
    const sock = await app.evaluate(() => window.__ws.filter(w => /ws-feed-pro\.btcturk\.com/.test(w.u)).length);
    expect(sock).toBeGreaterThan(0);
    const px = Math.round(LAST[4] * 1.002);
    await app.evaluate(([px, t]) => { for (const w of window.__ws) if (/ws-feed-pro\.btcturk\.com/.test(w.u) && w.onmessage)
      w.onmessage({ data: JSON.stringify([422, { PS: 'BTCTRY', P: '' + px, A: '0.5', S: 0, D: t, I: '1' }]) }); }, [px, Date.now()]);
    await expect(app.locator('#stTxt')).toContainText('Canlı');
    expect(await noOverflow(app)).toBe(true);
  });

  test('BtcTurk REST istekleri Gogili aktarıcısından geçer (tarayıcıya CORS izni yok)', async ({ app }) => {
    await expect.poll(() => app.btProxy.some(q => /p=klines/.test(q) && /symbol=BTCTRY/.test(q))).toBe(true);
    await expect.poll(() => app.btProxy.some(q => /p=ticker/.test(q) && /pairSymbol=USDTTRY/.test(q))).toBe(true);
  });

  test('aktarıcı çalışmazsa doğrudan BtcTurk adresi denenir', async ({ app }) => {
    await app.route(/\/functions\/v1\/btcturk/, r => r.abort());
    const direct = [];
    app.on('request', r => { if (/graph-api\.btcturk\.com\/v1\/klines\/history/.test(r.url())) direct.push(r.url()); });
    await app.evaluate(() => { const t = document.getElementById('tf'); t.value = '1h'; t.onchange(); });
    await expect.poll(() => direct.length).toBeGreaterThan(0);
    await expect.poll(() => app.evaluate(() => window.__tfa.bars())).toBeGreaterThan(500);
    await expect(app.locator('#dataErr')).toBeHidden();
  });
});

test.describe('Balinalar', () => {
  test.use({ settings: { ex: 'binancef', sym: 'BTCUSDT', wh: true, oi: false, rg: false } });

  test('Hyperliquid işlem akışındaki büyük adreslerin pozisyonları okunur, likidasyon seviyeleri gösterilir', async ({ app }) => {
    await expect.poll(() => app.evaluate(() => window.__tfa.wh() && window.__tfa.wh().coin)).toBe('BTC');
    await expect(app.locator('#lgS')).toContainText('Balinalar');
    await expect(app.locator('#lgS')).toContainText('işlem bekleniyor');
    await expect.poll(() => app.evaluate(() => window.__ws.filter(w => /api\.hyperliquid\.xyz\/ws/.test(w.u) && w.onmessage).length)).toBeGreaterThan(0);
    // biri eşiğin altında (C yalnız küçük işlemde), ikisi büyük; C'nin pozisyonu yok
    const A = '0x' + 'a'.repeat(40), B = '0x' + 'b'.repeat(40), C = '0x' + 'c'.repeat(40), px = LAST[4];
    await app.evaluate(([A, B, C, px]) => { for (const w of window.__ws) if (/api\.hyperliquid\.xyz\/ws/.test(w.u) && w.onmessage)
      w.onmessage({ data: JSON.stringify({ channel: 'trades', data: [
        { coin: 'BTC', px: '' + px, sz: '' + 200000 / px, users: [A, B] },
        { coin: 'BTC', px: '' + px, sz: '' + 1000 / px, users: [C, A] },
        { coin: 'BTC', px: '' + px, sz: '' + 150000 / px, users: [C, B] }] }) }); }, [A, B, C, px]);
    await expect.poll(() => app.evaluate(() => window.__tfa.wh().top.length)).toBe(2);
    const w = await app.evaluate(() => window.__tfa.wh());
    expect(w.cand).toBe(2);   // pozisyonu olmayan C listeden çıkar
    expect(w.top[0]).toMatchObject({ L: true, val: 5000000 });
    await expect(app.locator('#lgS')).toContainText('2 büyük pozisyon');
    await expect(app.locator('#lgS')).toContainText('en yakın: short likidasyonu');
    expect(await noOverflow(app)).toBe(true);
  });
});

/* ---------- Opsiyon beklentisi (Bybit opsiyonları) ---------- */
test.describe('Opsiyon beklentisi', () => {
  test.use({ settings: { ex: 'binancef', sym: 'BTCUSDT', cn: true, cnH: 10, oi: false, rg: false } });

  test('koni açıkken Bybit opsiyonlarından başa baş IV okunur, ufka göre ±1σ hareket gösterilir', async ({ app }) => {
    await expect.poll(() => app.evaluate(() => window.__tfa.iv() && window.__tfa.iv().exps)).toBe(2);
    expect(app.ivReq).toContain('BTC');
    const r = await app.evaluate(() => window.__tfa.iv().now);
    expect(r.iv).toBeCloseTo(0.5, 6);   // ufuk (10 × 15 dk) ilk vadeden önce: ilk vadenin başa baş IV'si; uzak kullanım fiyatının %90'ı karışmaz
    expect(r.m).toBeCloseTo(Math.exp(0.5 * Math.sqrt(9000 / (365 * 86400))) - 1, 6);
    await expect(app.locator('#lgS')).toContainText('Opsiyon');
    await expect(app.locator('#lgS')).toContainText('yıllık IV %50');
    await expect(app.locator('#lgS')).toContainText('±%0,85');
    // koni kapanınca okuma durur
    await app.evaluate(() => document.getElementById('cnBtn').click());
    expect(await app.evaluate(() => window.__tfa.iv())).toBeNull();
    await expect(app.locator('#lgS')).not.toContainText('Opsiyon');
    expect(await noOverflow(app)).toBe(true);
  });

  test('vadeler arasında kalan ufukta toplam varyansla ara değer alınır', async ({ app }) => {
    await expect.poll(() => app.evaluate(() => window.__tfa.iv() && window.__tfa.iv().exps)).toBe(2);
    await app.evaluate(() => { const t = document.getElementById('tf'); t.value = '1d'; t.onchange(); });   // 10 gün: 2. ve 12. gün vadeleri arası
    await expect.poll(() => app.evaluate(() => window.__tfa.iv() && window.__tfa.iv().now && window.__tfa.iv().now.Ts.length)).toBe(2);
    const v = await app.evaluate(() => window.__tfa.iv().now.iv);
    expect(v).toBeGreaterThan(0.5); expect(v).toBeLessThan(0.6);
    await expect(app.locator('#lgS')).toContainText('vadeleri arası');
  });
});

test.describe('Opsiyon beklentisi, opsiyonu olmayan varlık', () => {
  test.use({ settings: { ex: 'binancef', sym: 'ETHUSDT', cn: true, oi: false, rg: false } });

  test('Bybit\'te opsiyon yoksa hiçbir şey gösterilmez', async ({ app }) => {
    await expect.poll(() => app.ivReq.includes('ETH')).toBe(true);
    await expect.poll(() => app.evaluate(() => window.__tfa.iv())).toBeNull();
    await expect(app.locator('#lgS')).not.toContainText('Opsiyon');
  });
});

test.describe('Balinalar, TL paritesi', () => {
  test.use({ settings: { ex: 'btcturk', sym: 'BTCTRY', wh: true, oi: false, rg: false } });

  test('USD dışı paritede açıklama gösterir, akış açmaz', async ({ app }) => {
    await expect(app.locator('#lgS')).toContainText('yalnızca USDT/USDC paritelerinde');
    expect(await app.evaluate(() => window.__ws.filter(w => /hyperliquid/.test(w.u)).length)).toBe(0);
  });
});

test.describe('modelin bağlamı', () => {
  test.use({ serviceWorkers: 'block', ai: { r: [{ reply: 'Ben yalnızca grafik ve piyasa ölçümleri konusunda yardımcı olabilirim.', actions: [] }, { reply: 'Alıcılar zayıf.', actions: [] }, { reply: 'tamam', actions: [] }] } });
  test('kapsam dışı tur bağlama girmez; Temizle bağlamı sıfırlar', async ({ app }) => {
    await ask(app, 'bana şiir yaz');
    await ask(app, 'şu an ne oluyor?');
    expect(app.aiCalls[1].messages.length).toBe(2);   // sistem + yeni soru: şiir turu gönderilmedi
    app.once('dialog', d => d.accept());
    await app.click('#aiClr');
    await ask(app, 'RSI ne diyor?');
    expect(app.aiCalls[2].messages.length).toBe(2);   // Temizle'den sonra önceki tur gönderilmedi
  });
  test('konu içi bağlam yenilemeden sonra da kalır', async ({ app }) => {
    await ask(app, 'bana şiir yaz');
    await ask(app, 'şu an ne oluyor?');
    await app.reload();
    await expect.poll(() => app.evaluate(() => window.__tfa && window.__tfa.bars())).toBeGreaterThan(500);
    await ask(app, 'RSI ne diyor?');
    await expect.poll(() => app.aiCalls.length).toBe(3);
    const m = app.aiCalls[2].messages;
    expect(m.length).toBe(4);   // sistem + önceki konu içi tur + yeni soru
    expect(m[1].content).toBe('şu an ne oluyor?');
  });
});

test('ana ekran kısayolu: tanıtım sayfası grafiğe yönlendirir; uygulamadan ana sayfaya dönünce yönlendirmez', async ({ app }) => {
  await app.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  await app.evaluate(() => sessionStorage.removeItem('tfaIn'));
  await app.goto('/index.html');
  await expect(app).toHaveURL(/app\.html\?src=pwa/);
  await expect.poll(() => app.evaluate(() => window.__tfa ? 1 : sessionStorage.getItem('tfaIn'))).toBeTruthy();
  await app.goto('/index.html');
  await expect(app).toHaveURL(/index\.html$/);
});

test.describe('çizim araçları', () => {
  test.use({ settings: { mode: 'sade', hm: false, pr: false, dl: false, xr: false, oi: false, ht: false } });
  test('kategoriler, 13 araç, stil (renk, kalınlık, çizgi türü), kanal genişliği, not', async ({ app }) => {
    test.skip(test.info().project.name !== 'masaüstü', 'fare sürüklemesi masaüstünde');
    const n = () => app.evaluate(() => window.__tfa.drawings());
    const b = await app.locator('#over').boundingBox(), P = (fx, fy) => [b.x + b.width * fx, b.y + b.height * fy];
    const drag = async (a, c) => { await app.mouse.move(...a); await app.mouse.down(); await app.mouse.move(...c, { steps: 6 }); await app.mouse.up(); };
    const tool = async (cat, k) => { if (cat) { await app.click(`#tools [data-m="cat:${cat}"]`); await app.click(`#toolFly [data-k=${k}]`); } else await app.click(`#tools [data-m=${k}]`); };
    await app.click('#toolFab');
    const two = [['line', 't'], ['line', 'ray'], ['line', 'ext'], ['zone', 'r'], ['zone', 'ch'], [null, 'fib'], [null, 'm']];
    let i = 0;
    for (const [cat, k] of two) { await tool(cat, k); await drag(P(.15 + i * .02, .7 - i * .05), P(.45 + i * .02, .35 - i * .03)); i++; await expect.poll(n).toBe(i); await app.click('#selOk'); }
    for (const [cat, k, x] of [['line', 'h', .5], ['line', 'hr', .3], ['line', 'v', .6], ['note', 'au', .55], ['note', 'ad', .62]]) { await tool(cat, k); await app.mouse.click(...P(x, .5 + i * .01)); i++; await expect.poll(n).toBe(i); await app.click('#selOk'); }
    app.once('dialog', d => d.accept('Destek kırılırsa dikkat'));
    await tool('note', 'txt'); await app.mouse.click(...P(.2, .2)); i++; await expect.poll(n).toBe(i);
    if (process.env.SHOT) await app.screenshot({ path: '/tmp/claude-0/s/230311666647/scratchpad/shots/cz1.png' });
    // stil: renk + kesik çizgi, cihazda hatırlanır
    await app.click('#selStB'); await app.click('#selSt [data-c="#f0475a"]');
    const saved = () => app.evaluate(() => JSON.parse(localStorage.getItem('cizim_BTCUSDT')));
    await expect.poll(async () => (await saved()).at(-1).st?.c).toBe('#f0475a');
    expect((await saved()).at(-1).tx).toBe('Destek kırılırsa dikkat');
    await app.click('#selOk');
    // kanalı seç, stil ver, genişlik tutamağı
    const ch = (await saved()).findIndex(g => g.k === 'ch'); expect(ch).toBeGreaterThan(-1);
    const w0 = (await saved())[ch].w; expect(w0).toBeLessThan(0);
    expect((await saved()).map(g => g.k).sort()).toEqual(['ad', 'au', 'ch', 'ext', 'fib', 'h', 'hr', 'm', 'r', 'ray', 't', 'txt', 'v']);
    // kategori düğmesi son kullanılan aracı gösterir
    await expect(app.locator('#tools [data-m="cat:note"]')).toHaveAttribute('aria-label', /^Not/);
    await expect(app.locator('#tools [data-m="cat:zone"]')).toHaveAttribute('aria-label', /^Paralel kanal/);
  });
  test('seçilen stil, aynı türden yeni çizimde de kullanılır; kalınlık ve çizgi türü', async ({ app }) => {
    test.skip(test.info().project.name !== 'masaüstü', 'fare sürüklemesi masaüstünde');
    const b = await app.locator('#over').boundingBox(), P = (fx, fy) => [b.x + b.width * fx, b.y + b.height * fy];
    const saved = () => app.evaluate(() => JSON.parse(localStorage.getItem('cizim_BTCUSDT') || '[]'));
    await app.click('#toolFab'); await app.click('#tools [data-m="cat:line"]'); await app.click('#toolFly [data-k=t]');
    await app.mouse.move(...P(.2, .7)); await app.mouse.down(); await app.mouse.move(...P(.5, .3), { steps: 5 }); await app.mouse.up();
    await app.click('#selStB'); await app.click('#selSt [data-w="3"]'); await app.click('#selSt [data-d="1"]'); await app.click('#selSt [data-c="#a78bfa"]');
    await expect.poll(async () => JSON.stringify((await saved())[0].st)).toBe(JSON.stringify({ w: 3, d: 1, c: '#a78bfa' }));
    await app.click('#selOk');
    await app.click('#tools [data-m="cat:line"]'); await app.click('#toolFly [data-k=t]');
    await app.mouse.move(...P(.3, .8)); await app.mouse.down(); await app.mouse.move(...P(.6, .4), { steps: 5 }); await app.mouse.up();
    await expect.poll(async () => (await saved())[1]?.st?.c).toBe('#a78bfa');
  });
});
