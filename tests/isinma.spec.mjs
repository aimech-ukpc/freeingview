import { test, expect, ask } from './fixture.mjs';

/* 1 saatlik sahte mumlar: 900 saat yatay, sonra 30 saatte hacimle ve hızlanarak ~2,7 kat */
const H = 3600e3, T0 = Math.floor(Date.now() / H) * H - 929 * H;
const BARS_1H = []; { let p = 1; for (let i = 0; i < 930; i++) { const o = p, up = i >= 900; p *= up ? (i < 920 ? 1.012 : 1.08) : 1 + Math.sin(i * 1.7) * .004;
  BARS_1H.push([T0 + i * H, '' + o, '' + Math.max(o, p) * 1.002, '' + Math.min(o, p) * .998, '' + p, '' + (up ? (i < 920 ? 1500 : 12000) + i : 100 + 20 * Math.sin(i)), T0 + (i + 1) * H - 1, '0', 10, '60', '0', '0']); } }

const IND = { id: 'isinma', title: 'Isınma', plots: [{ expr: 'isinma()', pane: 'osc', name: 'Isınma' }], levels: [25, 75] };
/* sahte sunucu: Isınma yerine kapanıştan türetilen 0–100 arası bir seri; gerçek formül bu depoda yok */
const sahte = c => Math.round(100 * (50 + 50 * Math.sin(c * 40))) / 100, SERI = BARS_1H.map((b, i) => i < 100 ? null : sahte(+b[4]));
const sunucu = async (app, durum = 200) => { const istek = []; await app.route(/functions\/v1\/isinma/, r => { const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ headers: H });
  const q = JSON.parse(r.request().postData()); istek.push({ n: q.b.length, son: q.son, yetki: r.request().headers().authorization });
  return durum === 200 ? r.fulfill({ headers: H, json: { v: q.b.map((m, i) => i < 100 && q.b.length === q.son ? null : sahte(m[2])).slice(-q.son) } }) : r.fulfill({ status: durum, headers: H, json: { error: 'x' } }); }); return istek; };
const ind = app => app.evaluate(() => window.__tfa.inds().find(i => i.id === 'isinma'));
const menu = (app, o) => app.evaluate(o => { document.getElementById('layMenu').hidden = !o; }, o);

/* sahte hesap: yönetici (adm), Pro (pro), süresi geçmiş Pro (bitti); __cik() oturumu kapatır */
const hesap = ({ adm, pro, bitti, yok }) => { const ok = d => Promise.resolve({ data: d, error: null }), session = yok ? null : { user: { id: 'u1', email: 'a@b.c' }, access_token: 't' }, cbs = [];
  const zincir = t => { const d = t === 'profiles' ? { plan: pro ? 'pro' : 'free', pro_until: pro ? new Date(Date.now() + (bitti ? -1 : 1) * 864e5).toISOString() : null, ai_used: 0, is_admin: adm } : null, p = new Proxy(function(){}, { get: (_, k) => k === 'then' ? r => r({ data: d || [], error: null }) : k === 'maybeSingle' || k === 'single' ? () => ok(d) : () => p, apply: () => p }); return p; };
  window.__cik = () => cbs.forEach(cb => cb('SIGNED_OUT', null));
  Object.defineProperty(window, 'supabase', { value: { createClient: () => ({ auth: { getSession: () => ok({ session }), onAuthStateChange: cb => { cbs.push(cb); setTimeout(() => cb('INITIAL_SESSION', session), 50); return { data: { subscription: { unsubscribe(){} } } }; }, signOut: () => ok(null) }, from: zincir, rpc: () => ok(null) }) }, writable: false }); };
const girisli = async (page, h) => { await page.addInitScript(hesap, h); await page.reload(); await expect.poll(() => page.evaluate(() => window.__tfa && window.__tfa.bars())).toBeGreaterThan(500); };

for (const [ad, h] of [['yöneticide', { adm: true }], ['Pro üyede', { pro: true }]]) test(`Isınma ${ad}: menüden açılır, her dilimde çalışır, türevi alınır; çıkışta kapanır`, async ({ app }) => {
  await app.route(/klines.*interval=1h/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: BARS_1H }));
  const istek = await sunucu(app); await girisli(app, h); await menu(app, true); await app.click('#isBtn'); await expect(app.locator('#isBtn')).toHaveClass(/on/); await menu(app, false);
  expect(await app.evaluate(() => window.__tfa.S().tf)).toBe('15m');   // dilim değişmez
  for (const tf of ['5m', '1h', '4h', '15m']) { await app.evaluate(tf => { const t = document.getElementById('tf'); t.value = tf; t.onchange(); }, tf);
    await expect.poll(() => app.evaluate(tf => window.__tfa.S().tf === tf && window.__tfa.bars() > 100 && window.__tfa.ev('isinma()').at(-1), tf)).toEqual(expect.any(Number)); expect((await ind(app)).err).toBeNull(); }
  expect(istek.length).toBeGreaterThanOrEqual(4); expect(istek.every(q => q.yetki === 'Bearer t' && q.n <= 1600)).toBe(true); await expect.poll(() => app.evaluate(() => window.__tfa.ev('isinma()').at(-1))).not.toBeNull();
  // türev: seri olarak başka fonksiyonlara girer, akış serileriyle de birlikte
  const f = await app.evaluate(() => { const e = window.__tfa.ev, a = e('isinma()'), d = e('change( isinma(), 1)'), d2 = e('change(change(isinma(),1),1)'), m = e('ema(isinma(),5)'), b = e('add(isinma(),imb)'), im = e('imb'), n = a.length - 1;
    return { d: d[n] - (a[n] - a[n - 1]), d2: d2[n] - (a[n] - 2 * a[n - 1] + a[n - 2]), m: Number.isFinite(m[n]), b: b[n] - a[n] - im[n] }; });
  expect(Math.abs(f.d)).toBeLessThan(1e-9); expect(Math.abs(f.d2)).toBeLessThan(1e-9); expect(f.m).toBe(true); expect(Math.abs(f.b)).toBeLessThan(1e-9);
  await menu(app, true); await app.click('#isBtn'); await expect(app.locator('#isBtn')).not.toHaveClass(/on/); expect(await ind(app)).toBeUndefined();
  await app.evaluate(() => window.__cik()); await expect(app.locator('#isBtn')).toHaveClass(/kilit/);
});

test('Isınma mumları: 4 saatlikte 1 saatlik Isınma\'nın açılış/yüksek/düşük/kapanışı, 1 saatlikte gövde', async ({ app }) => {
  const B4 = []; for (let i = BARS_1H.findIndex(b => b[0] % (4 * H) === 0); i < BARS_1H.length; i += 4) { const g = BARS_1H.slice(i, i + 4); B4.push([g[0][0], g[0][1], '' + Math.max(...g.map(b => +b[2])), '' + Math.min(...g.map(b => +b[3])), g.at(-1)[4], '' + g.reduce((a, b) => a + +b[5], 0), g[0][0] + 4 * H - 1, '0', 10, '60', '0', '0']); }
  const cevap = j => r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: j });
  await app.route(/klines.*interval=1h/, cevap(BARS_1H)); await app.route(/klines.*interval=4h/, cevap(B4));
  await sunucu(app); await girisli(app, { pro: true }); await menu(app, true); await app.click('#imBtn'); await expect(app.locator('#imBtn')).toHaveClass(/on/); await menu(app, false);
  const mum = () => app.evaluate(() => { const i = window.__tfa.inds().find(i => i.id === 'isimum'); return { err: i.err, marks: i.marks, m: i.mum.filter(Boolean) }; });
  const sec = tf => app.evaluate(tf => { const t = document.getElementById('tf'); t.value = tf; t.onchange(); }, tf);
  const I = SERI;
  await sec('4h'); await expect.poll(async () => { const n = (await mum()).m.length; return n > 100 && n < 250; }).toBe(true); await expect(app.locator('#lgO')).toContainText('Isınma A');
  const s = await mum(), i = BARS_1H.findIndex(b => b[0] === B4.at(-1)[0]), g = I.slice(i, i + 4), son = s.m.at(-1); expect(s.err).toBeNull();
  for (const [k, v] of [['o', I[i - 1]], ['c', g.at(-1)], ['h', Math.max(I[i - 1], ...g)], ['l', Math.min(I[i - 1], ...g)]]) expect(son[k]).toBeCloseTo(v, 9);
  expect(s.marks).toBeGreaterThan(0); expect(s.m.every(m => m.l <= Math.min(m.o, m.c) && m.h >= Math.max(m.o, m.c) && m.l >= 0 && m.h <= 100)).toBe(true);
  await sec('1h'); await expect.poll(async () => (await mum()).m.length).toBeGreaterThan(800);
  const b = (await mum()).m.at(-1); expect(b.c).toBeCloseTo(I.at(-1), 9); expect(b.o).toBeCloseTo(I.at(-2), 9);
  await menu(app, true); await app.click('#imBtn'); await expect(app.locator('#imBtn')).not.toHaveClass(/on/); await app.evaluate(() => window.__cik()); await expect(app.locator('#imBtn')).toHaveClass(/kilit/);
});

for (const [durum, yazi] of [[403, 'Pro üyelikte'], [500, 'şu an alınamıyor']]) test(`Isınma: sunucu ${durum} dönerse sebep yazılır, istek yağmaz`, async ({ app }) => {
  const istek = await sunucu(app, durum); await girisli(app, { pro: true }); await menu(app, true); await app.click('#isBtn'); await menu(app, false);
  await expect.poll(async () => (await ind(app))?.err).toContain(yazi); await app.waitForTimeout(1500); expect(istek.length).toBe(1);
});

for (const [ad, h] of [['girişsiz', { yok: true }], ['ücretsiz üye', {}], ['süresi geçmiş Pro', { pro: true, bitti: true }]]) test.describe(ad, () => {
  test.use({ ai: { r: [{ reply: 'ok', actions: [] }] } });
  test('Isınma çalışmaz, AI bilmez; düğme Pro etiketiyle durur, giriş/hesap penceresini açar', async ({ app }) => {
    if (h.yok){ await ask(app, 'RSI ekle'); expect(app.aiCalls[0].messages[0].content).not.toContain('isinma'); }
    await app.evaluate(i => localStorage.setItem('tfaInds', JSON.stringify([i])), IND);
    await girisli(app, h);
    await expect.poll(async () => (await ind(app))?.err).toContain('Pro üyelikte');
    await menu(app, true); await expect(app.locator('#xrBtn')).toBeVisible();
    for (const b of ['#isBtn', '#imBtn']) {
      await menu(app, true); await expect(app.locator(b)).toBeVisible(); await expect(app.locator(b)).not.toHaveClass(/on/); await expect(app.locator(b)).toContainText('Pro');
      await app.click(b); await expect(app.locator('#accSheet')).toBeVisible(); await expect(app.locator('#accIn')).toContainText(h.yok ? 'ilk ay Pro hediye' : 'Isınma'); await app.evaluate(() => { document.getElementById('accSheet').hidden = true; }); }
    expect(await app.evaluate(() => window.__tfa.inds().length)).toBe(1);
  });
});
