// Tanıtım videosu için uygulamanın gerçek ekranından kareler: app.html telefon görünümünde (390×844, 3x) açılır.
// Ağ yok: son 48 saatlik mumlar sunucunun gerçek saatlik kapanışlarından, öncesi bu kapanışa bağlanan sentetik yürüyüş;
// AI cevabı ve emir defteri gösterim için hazırlanır (uygulama çizimleri ve katmanları kendi kodu ile hesaplar).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';
import { base, pct } from './sosyal-lib.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

/* Repo kökünü (ve çıktı klasörünü) yerelde sunar; kapatma fonksiyonu ve adres döner */
export async function serve(rootDir) {
  const srv = createServer(async (req, res) => {
    try {
      const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
      const f = join(rootDir, p.endsWith('/') ? p + 'index.html' : p);
      if (!f.startsWith(rootDir)) throw 0;
      const b = await readFile(f);
      res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(b);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}`, close: () => new Promise(r => srv.close(r)) };
}

/* Saatlik mumlar: son kısım gerçek kapanışlar */
export function makeBars(item, n = 400, seed = 11) {
  const real = item.closes?.length ? item.closes : [item.px];
  const step = 3600e3, now = Math.floor(Date.now() / step) * step;
  let r = seed; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647 - 0.5; };
  const pre = []; let px = real[0];
  for (let i = 0; i < n - real.length; i++) { px = px / (1 + rnd() * 0.009 + Math.sin(i / 37) * 0.0011); pre.unshift(px); }
  const closes = [...pre, ...real], out = [];
  for (let i = 0; i < closes.length; i++) {
    const c = closes[i], o = i ? closes[i - 1] : c * (1 + rnd() * 0.002), w = Math.abs(rnd()) * 0.004 + 0.0008;
    out.push([now - (closes.length - 1 - i) * step, o, Math.max(o, c) * (1 + w), Math.min(o, c) * (1 - w), c, 300 + Math.abs(rnd()) * 900, 150 + rnd() * 300]);
  }
  return out;
}

/* Emir defteri: fiyatın iki yanında birkaç büyük duvar */
function book(c, k) {
  const side = sg => Array.from({ length: 120 }, (_, i) => { const p = c * (1 + sg * (i + 1) * 0.0007), big = (i + k) % 17 === 5 || i === 23 || i === 61;
    return [p.toFixed(1), (big ? 18 + ((i * 7 + k) % 9) * 4 : 0.4 + ((i * 13 + k) % 10) / 6).toFixed(3)]; });
  return { lastUpdateId: 1000 + k, bids: side(-1), asks: side(1) };
}

export function aiReply(item) {
  const s = base(item.sym);
  return `${s} son 24 saatte ${pct(item.ch24)}. 4 saatlik eğilim ${item.trend4h}${item.buy3 != null ? `, son 3 saatte alıcı payı %${item.buy3}` : ''}. Dönüş seviyelerini, trendi ve Fibonacci'yi grafiğe çizdim.`;
}

/* Bir sayfa: ağ yönlendirmeleri ve başlangıç ayarları */
async function openApp(browser, url, bars, settings, ai) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
  const page = await ctx.newPage();
  const last = bars[bars.length - 1], H = { 'access-control-allow-origin': '*' };
  let k = 0;
  await page.route(/\/vendor\/supabase-js[^/]*\.js$/, r => r.abort());
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, async route => {
    const u = route.request().url();
    if (/depth\?symbol=/.test(u)) return route.fulfill({ headers: H, json: book(last[4], k++) });
    if (/klines|kline/.test(u)) {
      if (/bybit/.test(u)) return route.fulfill({ headers: H, json: { retCode: 0, result: { list: bars.map(b => ['' + b[0], '' + b[1], '' + b[2], '' + b[3], '' + b[4], '' + b[5], '0']).reverse() } } });
      return route.fulfill({ headers: H, json: bars.map(b => [b[0], '' + b[1], '' + b[2], '' + b[3], '' + b[4], '' + b[5], b[0] + 3600e3 - 1, '0', 10, '' + b[6], '0', '0']) });
    }
    if (/openrouter/.test(u)) { await new Promise(r => setTimeout(r, 1500));
      return route.fulfill({ headers: H, json: { model: 'gogili', choices: [{ message: { content: JSON.stringify(ai ?? { reply: 'tamam', actions: [] }) } }] } }); }
    if (/fonts\.(googleapis|gstatic)/.test(u)) return route.continue();
    if (/supabase|cdn|jsdelivr|unpkg|hyperliquid|btcturk|ticker|tickers/.test(u)) return route.abort();
    return route.fulfill({ headers: H, json: [] });
  });
  await page.addInitScript(([settings]) => {
    window.__ws = [];
    window.WebSocket = class { constructor(u) { this.u = u; this.readyState = 1; window.__ws.push(this); setTimeout(() => this.onopen && this.onopen(), 10); } send() {} close() {} };
    if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init', '1');
      localStorage.setItem('tfaAIkey', 'sk-demo'); localStorage.setItem('tfaOnb', '1');
      localStorage.setItem('aiS', JSON.stringify({ ex: 'binancef', sym: 'BTCUSDT', tf: '1h', view: 'single', gh: false, oi: false, xr: false, cn: false, rg: false, ...settings })); }
  }, [settings]);
  // kayıtta gereksiz: hareket ipucu ve "şimdiye dön" düğmesi
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style');
    st.textContent = '#hint,#nowBtn{display:none!important}'; document.head.appendChild(st); }));
  await page.goto(url + '/app.html?test=1');
  await page.waitForFunction(() => window.__tfa && window.__tfa.bars() > 300, null, { timeout: 30000 });
  await page.waitForTimeout(800);
  return { page, ctx };
}

const shot = async (page, file) => { await page.screenshot({ path: file, type: 'jpeg', quality: 88 }); return file; };

/* Temaya göre kareler. Dönen: [{ f, id }] (sırayla) */
export async function capture(theme, data, rootDir, outDir) {
  const item = data.items[0], bars = makeBars(item), srv = await serve(rootDir), browser = await chromium.launch();
  const shots = [], add = async (page, id) => shots.push({ id, f: await shot(page, `${outDir}/ek-${theme}-${id}.jpg`) });
  try {
    if (theme === 'ai') {
      const ai = { reply: aiReply(item), actions: [{ do: 'levels', n: 4 }, { do: 'trendline' }, { do: 'fib' }] };
      const { page } = await openApp(browser, srv.url, bars, { sym: item.sym, mode: 'sade', hm: false, pr: false, dl: false, ht: false }, ai);
      await add(page, 'grafik');
      const q = `${base(item.sym)}'de şu an ne oluyor? Seviyeleri çiz.`;
      for (const f of [0.35, 0.7, 1]) { await page.fill('#aiQ', q.slice(0, Math.round(q.length * f))); await add(page, 'yaz' + Math.round(f * 100)); }
      await page.press('#aiQ', 'Enter'); await page.waitForTimeout(500); await add(page, 'bekle');
      await page.waitForFunction(() => !document.querySelector('#aiOutIn .aiWait'), null, { timeout: 15000 }); await page.waitForTimeout(600);
      await add(page, 'cevap');
      await page.evaluate(() => { const o = document.querySelector('#aiOut'); if (o) o.hidden = true; }); await page.waitForTimeout(300);
      await add(page, 'cizim');
    } else if (theme === 'sinirsiz') {
      const { page } = await openApp(browser, srv.url, bars, { sym: item.sym, mode: 'sade', hm: false, pr: false, dl: false, ht: false });
      await add(page, 'grafik');
      // Gerçek çizim araçlarıyla: dokun-sürükle yerine uygulamanın kendi çizim kaydı (cizim_<sembol>) adım adım doldurulur, sayfa yeniden çizer
      const n = bars.length - 1, t = i => Math.floor(bars[Math.max(0, n - i)][0] / 1000), P = i => bars[Math.max(0, n - i)][4];
      const hi = Math.max(...bars.slice(-120).map(b => b[2])), lo = Math.min(...bars.slice(-120).map(b => b[3]));
      const D = [
        { k: 'h', a: { t: t(0), p: hi } }, { k: 'h', a: { t: t(0), p: lo } },
        { k: 't', a: { t: t(110), p: P(110) }, b: { t: t(60), p: P(60) } },
        { k: 'r', a: { t: t(45), p: lo + (hi - lo) * 0.18 }, b: { t: t(10), p: lo + (hi - lo) * 0.05 } },
        { k: 'fib', a: { t: t(90), p: lo }, b: { t: t(30), p: hi } },
        { k: 't', a: { t: t(40), p: P(40) }, b: { t: t(2), p: P(2) } },
        { k: 'h', a: { t: t(0), p: (hi + lo) / 2 } },
      ];
      for (let i = 1; i <= D.length; i++) {
        await page.evaluate(d => { localStorage.setItem(d[0], JSON.stringify(d[1])); }, ['cizim_' + item.sym, D.slice(0, i)]);
        await page.reload(); await page.waitForFunction(() => window.__tfa && window.__tfa.bars() > 300, null, { timeout: 30000 }); await page.waitForTimeout(500);
        if (i === 2 || i === 4 || i === D.length) await add(page, 'ciz' + i);
      }
      await page.click('#alBtn').catch(() => {}); await page.waitForTimeout(600); await add(page, 'alarm');
    } else {
      const { page } = await openApp(browser, srv.url, bars, { sym: item.sym, mode: 'uzman', hm: true, pr: true, dl: true, ht: true });
      // emir defteri görüntüleri birikir; likidasyon ve işlemler akıştan
      const c = bars[bars.length - 1][4];
      for (let s = 0; s < 14; s++) {
        await page.evaluate(([c, s]) => { const now = Date.now();
          for (const w of window.__ws) if (w.onmessage && /forceOrder|aggTrade/.test(w.u)) {
            for (let j = 0; j < 6; j++) w.onmessage({ data: JSON.stringify({ stream: 'x', data: { e: 'aggTrade', T: now, p: '' + (c * (1 + (j - 3) * 0.0002)), q: '' + (0.2 + j * 0.3), m: (j + s) % 3 === 0 } }) });
            if (s % 3 === 1) w.onmessage({ data: JSON.stringify({ stream: 'x', data: { e: 'forceOrder', o: { T: now, ap: '' + c * (1 - 0.001 * s), z: '' + (2 + s), S: s % 2 ? 'SELL' : 'BUY' } } }) });
          } }, [c, s]);
        await page.waitForTimeout(700);
      }
      await add(page, 'katman');
      await page.waitForTimeout(2500); await add(page, 'katman2');
    }
  } finally { await browser.close(); await srv.close(); }
  return shots;
}
