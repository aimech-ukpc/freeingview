// Hesap senkronu: başka cihazdan gelen değişiklik yalnızca ekrandaki grafiği etkiliyorsa sayfayı yeniden yükler.
import { test, expect } from './fixture.mjs';

/* sahte Supabase: her sorgu zinciri {data:null} döner; user_state için uzak kayıt verilir */
const mockSb = (remote) => {
  const ok = d => Promise.resolve({ data: d, error: null });
  const chain = (tbl) => { const p = new Proxy(function(){}, { get: (_, k) => k === 'then' ? (r) => r({ data: tbl === 'user_state' ? remote : null, error: null }) : k === 'maybeSingle' || k === 'single' ? () => ok(tbl === 'user_state' ? remote : null) : () => p, apply: () => p }); return p; };
  const session = { user: { id: 'u1', email: 'a@b.c' }, access_token: 't' };
  window.__reloads = +(sessionStorage.getItem('__reloads') || 0); sessionStorage.setItem('__reloads', String(window.__reloads + 1));
  Object.defineProperty(window, 'supabase', { value: { createClient: () => ({
    auth: { getSession: () => ok({ session }), onAuthStateChange: cb => { setTimeout(() => cb('INITIAL_SESSION', session), 50); return { data: { subscription: { unsubscribe(){} } } }; }, signOut: () => ok(null) },
    from: tbl => chain(tbl), rpc: () => ok(null) }) }, writable: false });
};

const base = { ex: 'binancef', sym: 'BTCUSDT', tf: '15m', view: 'single', gh: false, oi: false, xr: false, cn: false, mode: 'uzman' };

for (const [name, remoteS, inds, expectReload] of [
  ['yalnızca cihaza özel ayar (sekme, panel boyu) farklı → yeniden yükleme yok', { ...base, sdTab: 'more', dhR: .4 }, null, false],
  ['sohbet geçmişi farklı → sessizce güncellenir, yeniden yükleme yok', base, null, false],
  ['gösterge listesi farklı → yeniden yükler', base, JSON.stringify([{ id: 'rsi14', plots: [{ expr: 'rsi(14)', pane: 'osc' }] }]), true],
]) test(name, async ({ page }) => {
  test.skip(test.info().project.name !== 'masaüstü', 'tek proje yeter');
  await page.route(/^https?:\/\/(?!127)/, r => /klines/.test(r.request().url()) ? r.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }) : r.abort());
  const remote = { updated_at: new Date(Date.now() + 60000).toISOString(), data: { aiS: JSON.stringify(remoteS), aiChat: JSON.stringify([{ t: 1, q: 'uzak soru', a: 'uzak cevap', sym: 'BTCUSDT', tf: '15m' }]), ...(inds ? { tfaInds: inds } : {}) } };
  await page.addInitScript(([remote, base]) => {
    if (!sessionStorage.getItem('__init')){ sessionStorage.setItem('__init', '1'); localStorage.setItem('aiS', JSON.stringify(base)); localStorage.setItem('tfaSyncAt', '1'); }
  }, [remote, base]);
  await page.addInitScript(mockSb, remote);
  await page.goto('/app.html?test=1');
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({ reloads: +sessionStorage.getItem('__reloads'), chat: JSON.parse(localStorage.getItem('aiChat') || '[]').length, inds: localStorage.getItem('tfaInds') }));
  expect(r.reloads > 1).toBe(expectReload);
  expect(r.chat).toBe(1);   // sohbet her durumda alındı
});
