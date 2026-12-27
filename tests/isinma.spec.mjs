import { test, expect, ask } from './fixture.mjs';

/* 1 saatlik sahte mumlar: 900 saat yatay, sonra 30 saatte hacimle ve hızlanarak ~2,7 kat */
const H = 3600e3, T0 = Math.floor(Date.now() / H) * H - 929 * H;
const BARS_1H = []; { let p = 1; for (let i = 0; i < 930; i++) { const o = p, up = i >= 900; p *= up ? (i < 920 ? 1.012 : 1.08) : 1 + Math.sin(i * 1.7) * .004;
  BARS_1H.push([T0 + i * H, '' + o, '' + Math.max(o, p) * 1.002, '' + Math.min(o, p) * .998, '' + p, '' + (up ? (i < 920 ? 1500 : 12000) + i : 100 + 20 * Math.sin(i)), T0 + (i + 1) * H - 1, '0', 10, '60', '0', '0']); } }

const IND = { id: 'isinma', title: 'Isınma', plots: [{ expr: 'isinma()', pane: 'osc', name: 'Isınma' }], levels: [25, 75] };
const ind = app => app.evaluate(() => window.__tfa.inds().find(i => i.id === 'isinma'));
const menu = (app, o) => app.evaluate(o => { document.getElementById('layMenu').hidden = !o; }, o);

/* sahte hesap: profiles.is_admin = adm; __cik() oturumu kapatır */
const hesap = adm => { const ok = d => Promise.resolve({ data: d, error: null }), session = { user: { id: 'u1', email: 'a@b.c' }, access_token: 't' }, cbs = [];
  const zincir = t => { const d = t === 'profiles' ? { plan: 'free', ai_used: 0, is_admin: adm } : null, p = new Proxy(function(){}, { get: (_, k) => k === 'then' ? r => r({ data: d || [], error: null }) : k === 'maybeSingle' || k === 'single' ? () => ok(d) : () => p, apply: () => p }); return p; };
  window.__cik = () => cbs.forEach(cb => cb('SIGNED_OUT', null));
  Object.defineProperty(window, 'supabase', { value: { createClient: () => ({ auth: { getSession: () => ok({ session }), onAuthStateChange: cb => { cbs.push(cb); setTimeout(() => cb('INITIAL_SESSION', session), 50); return { data: { subscription: { unsubscribe(){} } } }; }, signOut: () => ok(null) }, from: zincir, rpc: () => ok(null) }) }, writable: false }); };
const girisli = async (page, adm) => { await page.addInitScript(hesap, adm); await page.reload(); await expect.poll(() => page.evaluate(() => window.__tfa && window.__tfa.bars())).toBeGreaterThan(500); };

test('Isınma yöneticide: menüden açılır, her dilimde çalışır, türevi alınır; çıkışta kaybolur', async ({ app }) => {
  await app.route(/klines.*interval=1h/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: BARS_1H }));
  await girisli(app, true); await menu(app, true); await app.click('#isBtn'); await expect(app.locator('#isBtn')).toHaveClass(/on/); await menu(app, false);
  expect(await app.evaluate(() => window.__tfa.S().tf)).toBe('15m');   // dilim değişmez
  for (const tf of ['5m', '1h', '4h', '15m']) { await app.evaluate(tf => { const t = document.getElementById('tf'); t.value = tf; t.onchange(); }, tf);
    await expect.poll(async () => (await ind(app))?.err).toBeNull(); }
  const v = await app.evaluate(b => { const a = window.__tfa.isinma(b.map(x => ({ time: x[0] / 1000, open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5] })));
    return { ilk: a.findIndex(x => x != null), yatay: Math.max(...a.slice(300, 899)), son: a.at(-1), sinir: a.every(x => x == null || (x >= 0 && x <= 100)) }; }, BARS_1H);
  expect(v.ilk).toBe(100); expect(v.yatay).toBeLessThan(15); expect(v.son).toBeGreaterThan(75); expect(v.sinir).toBe(true);
  // türev: seri olarak başka fonksiyonlara girer, akış serileriyle de birlikte
  const f = await app.evaluate(() => { const e = window.__tfa.ev, a = e('isinma()'), d = e('change( isinma(), 1)'), d2 = e('change(change(isinma(),1),1)'), m = e('ema(isinma(),5)'), b = e('add(isinma(),imb)'), im = e('imb'), n = a.length - 1;
    return { d: d[n] - (a[n] - a[n - 1]), d2: d2[n] - (a[n] - 2 * a[n - 1] + a[n - 2]), m: Number.isFinite(m[n]), b: b[n] - a[n] - im[n] }; });
  expect(Math.abs(f.d)).toBeLessThan(1e-9); expect(Math.abs(f.d2)).toBeLessThan(1e-9); expect(f.m).toBe(true); expect(Math.abs(f.b)).toBeLessThan(1e-9);
  await menu(app, true); await app.click('#isBtn'); await expect(app.locator('#isBtn')).not.toHaveClass(/on/); expect(await ind(app)).toBeUndefined();
  await app.evaluate(() => window.__cik()); await expect(app.locator('#isBtn')).toBeHidden();
});

for (const [ad, giris] of [['girişsiz', false], ['yönetici olmayan', true]]) test.describe(ad, () => {
  test.use({ ai: { r: [{ reply: 'ok', actions: [] }] } });
  test('Isınma görünmez, gösterge olarak da çalışmaz, AI bilmez', async ({ app }) => {
    if (!giris){ await ask(app, 'RSI ekle'); expect(app.aiCalls[0].messages[0].content).not.toContain('isinma'); }
    await app.evaluate(i => localStorage.setItem('tfaInds', JSON.stringify([i])), IND);
    if (giris) await girisli(app, false); else await app.reload();
    await expect.poll(async () => (await ind(app))?.err).toContain('bilinmeyen fonksiyon');
    await menu(app, true); await expect(app.locator('#xrBtn')).toBeVisible(); await expect(app.locator('#isBtn')).toBeHidden(); await menu(app, false);
  });
});
