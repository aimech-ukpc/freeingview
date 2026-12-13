// Ortak test düzeni: gerçek ağ yok. Borsa REST'i sahte mumlarla, WebSocket sahte sınıfla, OpenRouter sırayla verilen cevaplarla döner.
import { test as base, expect } from '@playwright/test';

const STEP = 900, N = 3000;
function makeBars(seed = 7) {
  const now = Math.floor(Date.now() / 1000), T0 = Math.floor(now / STEP) * STEP - (N - 1) * STEP;
  let px = 60000, r = seed; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647 - .5; };
  const out = [];
  for (let i = 0; i < N; i++) { const o = px; px *= 1 + rnd() * .006 + Math.sin(i / 90) * .0012; const c = px;
    out.push([(T0 + i * STEP) * 1000, o, Math.max(o, c) * 1.001, Math.min(o, c) * .999, c, 100 + Math.abs(rnd()) * 100, 50 + rnd() * 40]); }
  return out;
}
export const BARS = makeBars();
export const LAST = BARS[BARS.length - 1];
const LAST_C = LAST[4];

export const test = base.extend({
  // ai.r: modelin sırayla vereceği cevaplar ({reply, actions}); istek gövdeleri page.aiCalls'ta.
  // (Dizi doğrudan verilmez: Playwright iki elemanlı diziyi [değer, seçenek] sanar.)
  ai: [{ r: [] }, { option: true }],
  settings: [{}, { option: true }],   // null: ilk kez gelen kullanıcı (kayıtlı ayar yok)
  query: ['', { option: true }],
  app: async ({ page, ai, settings, query }, use) => {
    const errors = [], calls = [], btProxy = [], ivReq = [];
    page.on('pageerror', e => errors.push(e.message));
    let k = 0;
    // Supabase istemcisi repodan (vendor/) geliyor; testler girişsiz çalışır, eskiden CDN'in kesildiği gibi bu dosya da kesilir
    await page.route(/\/vendor\/supabase-js[^/]*\.js$/, route => route.abort());
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => {
      const u = route.request().url(), H = { 'access-control-allow-origin': '*' };
      // BtcTurk aktarıcısı (Supabase Edge Function): doğrudan adreslerle aynı cevap; istekler page.btProxy'de
      if (/\/functions\/v1\/btcturk\?/.test(u)) { const q = new URL(u).searchParams; btProxy.push(q.toString());
        if (q.get('p') === 'klines') { const B = BARS.slice(-1000);
          return route.fulfill({ headers: H, json: { s: 'ok', t: B.map(b => b[0] / 1000), o: B.map(b => b[1]), h: B.map(b => b[2]), l: B.map(b => b[3]), c: B.map(b => b[4]), v: B.map(b => b[5]) } }); }
        if (q.get('p') === 'ticker' && q.get('pairSymbol') === 'USDTTRY') return route.fulfill({ headers: H, json: { success: true, data: [{ pair: 'USDTTRY', last: 40 }] } });
        return route.fulfill({ headers: H, json: { success: true, data: [] } }); }
      if (/graph-api\.btcturk\.com\/v1\/klines\/history/.test(u)) { const B = BARS.slice(-1000);
        return route.fulfill({ headers: H, json: { s: 'ok', t: B.map(b => b[0] / 1000), o: B.map(b => b[1]), h: B.map(b => b[2]), l: B.map(b => b[3]), c: B.map(b => b[4]), v: B.map(b => b[5]) } }); }
      // TL primi: BtcTurk USDT/TL = 40, Binance X/USDT son kapanışın %1 primli karşılığı (beklenen prim +%1,00)
      if (/api\.btcturk\.com\/api\/v2\/ticker\?pairSymbol=USDTTRY/.test(u)) return route.fulfill({ headers: H, json: { success: true, data: [{ pair: 'USDTTRY', last: 40 }] } });
      if (/\/api\/v3\/ticker\/price\?symbol=/.test(u)) return route.fulfill({ headers: H, json: { symbol: 'BTCUSDT', price: '' + LAST_C / 40 / 1.01 } });
      // Hyperliquid: iki büyük pozisyon (A long, B short), C'nin BTC pozisyonu yok
      if (/api\.hyperliquid\.xyz\/info/.test(u)) { const q = JSON.parse(route.request().postData() || '{}'), A = '0x' + 'a'.repeat(40), B = '0x' + 'b'.repeat(40);
        if (q.type === 'meta') return route.fulfill({ headers: H, json: { universe: [{ name: 'BTC' }, { name: 'ETH' }, { name: 'kPEPE' }] } });
        const P = { [A]: { coin: 'BTC', szi: '50', positionValue: '5000000', entryPx: '' + LAST_C * .97, liquidationPx: '' + LAST_C * .9, leverage: { type: 'cross', value: 10 } },
          [B]: { coin: 'BTC', szi: '-20', positionValue: '2000000', entryPx: '' + LAST_C * 1.01, liquidationPx: '' + LAST_C * 1.05, leverage: { type: 'isolated', value: 5 } } };
        if (q.type === 'clearinghouseState') return route.fulfill({ headers: H, json: { assetPositions: P[q.user] ? [{ type: 'oneWay', position: P[q.user] }] : [] } });
        return route.fulfill({ headers: H, json: [] }); }
      if (/klines/.test(u)) return route.fulfill({ headers: H, json: BARS.slice(-1000).map(b => [b[0], '' + b[1], '' + b[2], '' + b[3], '' + b[4], '' + b[5], b[0] + STEP * 1000 - 1, '0', 10, '' + b[6], '0', '0']) });
      // Bybit opsiyonları: yalnız BTC'de; iki vade (2 ve 12 gün sonra), başa baş IV %50 ve %60, uzak kullanım fiyatı farklı IV (seçilmemeli)
      if (/api\.bybit\.com\/v5\/market\/tickers\?category=option/.test(u)) { const q = new URL(u).searchParams; ivReq.push(q.get('baseCoin'));
        if (q.get('baseCoin') !== 'BTC') return route.fulfill({ headers: H, json: { retCode: 0, result: { category: 'option', list: [] } } });
        const M = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'], ds = d => { const x = new Date(Date.now() + d * 864e5); return x.getUTCDate() + M[x.getUTCMonth()] + String(x.getUTCFullYear()).slice(2); };
        const K = Math.round(LAST_C / 1000) * 1000, row = (d, k, cp, iv) => ({ symbol: `BTC-${ds(d)}-${k}-${cp}-USDT`, markIv: '' + iv, underlyingPrice: '' + LAST_C });
        return route.fulfill({ headers: H, json: { retCode: 0, result: { category: 'option', list: [row(2, K, 'C', .5), row(2, K, 'P', .5), row(2, K + 5000, 'C', .9), row(12, K, 'C', .6), row(12, K, 'P', .6)] } } }); }
      if (/api\.bybit\.com\/v5\/market\/kline/.test(u)) return route.fulfill({ headers: H, json: { retCode: 0, result: { list: BARS.slice(-1000).map(b => ['' + b[0], '' + b[1], '' + b[2], '' + b[3], '' + b[4], '' + b[5], '0']).reverse() } } });
      if (/openrouter/.test(u)) { calls.push(JSON.parse(route.request().postData() || '{}'));
        const x = ai.r[Math.min(k++, ai.r.length - 1)] || { reply: 'tamam', actions: [] };
        return route.fulfill({ headers: H, json: { model: 'test-model', choices: [{ message: { content: JSON.stringify(x) } }] } }); }
      if (/supabase|cdn|fonts|jsdelivr|unpkg/.test(u)) return route.abort();
      return route.fulfill({ headers: H, json: [] });
    });
    await page.addInitScript(([last, settings]) => {
      window.__ws = [];
      window.WebSocket = class { constructor(u) { this.u = u; this.readyState = 1; window.__ws.push(this); setTimeout(() => this.onopen && this.onopen(), 10); } send() {} close() {} };
      // canlı mum: son mumun kapanışını c yapar
      window.__px = c => { for (const w of window.__ws) if (/kline/.test(w.u) && w.onmessage)
        w.onmessage({ data: JSON.stringify({ e: 'kline', k: { t: last[0], o: '' + last[1], h: '' + Math.max(c, last[2]), l: '' + Math.min(c, last[3]), c: '' + c, v: '150', V: '80' } }) }); };
      if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init', '1');
        localStorage.setItem('tfaAIkey', 'sk-test');
        if (settings) localStorage.setItem('aiS', JSON.stringify({ ex: 'binancef', sym: 'BTCUSDT', tf: '15m', view: 'single', gh: false, oi: false, xr: false, cn: false, ...settings })); }
    }, [LAST, settings]);
    await page.goto('/app.html?test=1' + query);
    await expect.poll(() => page.evaluate(() => window.__tfa && window.__tfa.bars())).toBeGreaterThan(500);
    page.aiCalls = calls; page.btProxy = btProxy; page.ivReq = ivReq;
    await use(page);
    expect(errors, 'sayfa hatası').toEqual([]);
  },
});
export { expect };

export async function ask(page, q) {
  await page.fill('#aiQ', q);
  await page.press('#aiQ', 'Enter');
  await expect(page.locator('#aiOutIn .aiWait')).toHaveCount(0, { timeout: 10000 });
  return (await page.locator('#aiOutIn').textContent()).replace(/\s+/g, ' ');
}
export const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
