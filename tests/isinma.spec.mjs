import { test, expect } from './fixture.mjs';

/* 1 saatlik sahte mumlar: 900 saat yatay, sonra 30 saatte hacimle ve hızlanarak ~2,7 kat */
const H = 3600e3, T0 = Math.floor(Date.now() / H) * H - 929 * H;
const BARS_1H = []; { let p = 1; for (let i = 0; i < 930; i++) { const o = p, up = i >= 900; p *= up ? (i < 920 ? 1.012 : 1.08) : 1 + Math.sin(i * 1.7) * .004;
  BARS_1H.push([T0 + i * H, '' + o, '' + Math.max(o, p) * 1.002, '' + Math.min(o, p) * .998, '' + p, '' + (up ? (i < 920 ? 1500 : 12000) + i : 100 + 20 * Math.sin(i)), T0 + (i + 1) * H - 1, '0', 10, '60', '0', '0']); } }

test('Isınma: menüden açılır, 1 saatliğe geçer, yükselişte aşırılaşır; başka dilimde uyarır; kapanır', async ({ app }) => {
  await app.route(/klines.*interval=1h/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: BARS_1H }));
  const menu = o => app.evaluate(o => { document.getElementById('layMenu').hidden = !o; }, o);
  await menu(true); await app.click('#isBtn'); await expect(app.locator('#isBtn')).toHaveClass(/on/); await menu(false);
  await expect.poll(() => app.evaluate(() => window.__tfa.S().tf)).toBe('1h');
  const ind = () => app.evaluate(() => window.__tfa.inds().find(i => i.id === 'isinma'));
  await expect.poll(async () => (await ind())?.err).toBeNull();
  const v = await app.evaluate(b => { const a = TFAExpr.create(() => ({ bars: b.map(x => ({ time: x[0] / 1000, open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5] })) })).evalSeries('isinma()', new Map());
    return { ilk: a.findIndex(x => x != null), yatay: Math.max(...a.slice(300, 899)), son: a.at(-1), sinir: a.every(x => x == null || (x >= 0 && x <= 100)) }; }, BARS_1H);
  expect(v.ilk).toBe(100); expect(v.yatay).toBeLessThan(15); expect(v.son).toBeGreaterThan(75); expect(v.sinir).toBe(true);
  await app.waitForTimeout(300); await app.screenshot({ path: `shots/isinma-${test.info().project.name}.png` });
  await app.evaluate(() => { const t = document.getElementById('tf'); t.value = '15m'; t.onchange(); });
  await expect.poll(async () => (await ind())?.err).toContain('1 saatlik');
  await menu(true); await app.click('#isBtn'); await expect(app.locator('#isBtn')).not.toHaveClass(/on/);
  expect(await ind()).toBeUndefined();
});
