// Günlük sabah videosu, yeni strateji (Utku, 29 Aralık 2026: "Yeni akışa geç"). tools/sosyal.mjs 30 Aralık'tan itibaren buraya devreder.
// ORNEK=rontgen → "Piyasa röntgeni": kayıt anındaki son 24 saatin gerçek verisi (Gogili'nin likidasyon kaydı + Binance mumları). Veri gelmezse ya da eskiyse hata verir, video üretmez.
// ORNEK=ders, DERS=likidasyon | zayifalim → "20 Saniyede Grafik" dersi; gerçek kayıttan seçilmiş an (likidasyon: tools/sosyal-ders-likidasyon.json,
//   zayifalim: Binance BTCUSDT 5 dk, 26 Aralık 13:50; uyumsuzluk her çalışmada veriden yeniden doğrulanır;
//   sahte: Binance BTCUSDT 5 dk, 27 Aralık 17:35; kırılım, ters delta ve geri dönüş her çalışmada veriden yeniden doğrulanır).
// Ekrandaki her rakam gerçek veriden gelir; temsili çizimde "temsili" yazar. Gogili ekranı gerçek uygulama (app.html, dosya değişmeden),
// yapay zekâ cevabı gerçek modelden (uygulamanın kendi talimatı ve ekran özetiyle); beklenen çizim gelmezse hata verir.
// SEND=1 ise video ve TikTok açıklaması yalnız özel sohbete (TG_OZEL_CHAT_ID) gider; kanala gitmez.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { audioArgs, PROMO, tts } from './sosyal-tanitim.mjs';
import { serve } from './sosyal-cekim.mjs';
import { DISCLAIMER } from './sosyal-lib.mjs';
import { sayacPlan, sayacSfx, sayacHtml } from './sosyal-sayac.mjs';
import { catismaPlan, catismaSfx, catismaHtml } from './sosyal-catisma.mjs';

const env = (k, d = '') => process.env[k] || d;
const ORNEK = env('ORNEK', 'rontgen'), DERS = env('DERS', 'likidasyon'), OUT = env('OUT', 'sosyal-cikti'), KEY = env('OPENROUTER_KEY');
if (ORNEK === 'ders' && !['likidasyon', 'zayifalim', 'sahte', 'fitil', 'profil', 'cizgi', 'yil', 'avwap', 'mum', 'kesme', 'catisma'].includes(DERS)) throw new Error('Hazır olmayan ders: ' + DERS);
const TUR = ORNEK === 'rontgen' ? 'rontgen' : DERS;
let CEVAP = null;
const root = new URL('..', import.meta.url), rootDir = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
await mkdir(OUT, { recursive: true });
const sec = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const trN = (v, d = 1) => v.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
const mil = v => trN(v / 1e6, v >= 1e8 ? 0 : 1);   // milyon $, 100'ün üstünde ondalıksız
const ekI = n => { const d = n % 10, t = n % 100; if (d) return { 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' }[d];
  return { 0: 'ü', 10: 'u', 20: 'si', 30: 'u', 40: 'ı', 50: 'si', 60: 'ı', 70: 'i', 80: 'i', 90: 'ı' }[t] ?? 'i'; };
const trTime = ms => new Date(ms).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
const trDay = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long' });

/* ---------- 1) Veri ---------- */
async function getJson(u, opt = {}) {
  const r = await fetch(u, { signal: AbortSignal.timeout(20000), ...opt }); const t = await r.text();
  if (!r.ok) throw new Error(`${u.split('?')[0]} → ${r.status} ${t.slice(0, 120)}`); return JSON.parse(t);
}
// Binance spot mumları: GitHub sunucusundan api.binance.com 451 veriyor; Binance'in herkese açık piyasa verisi adresi çalışıyor
const klines = (sym, tf, n, endTime) => getJson(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=${tf}&limit=${n}${endTime ? '&endTime=' + endTime : ''}`)
  .then(a => a.map(b => [b[0], +b[1], +b[2], +b[3], +b[4], +b[5], +b[9]]));
const cfg = await readFile(new URL('config.js', root), 'utf8');
const SB = { url: cfg.match(/supabaseUrl:\s*'([^']+)'/)[1], key: cfg.match(/supabaseKey:\s*'([^']+)'/)[1] };
const liqView = hours => getJson(`${SB.url}/rest/v1/rpc/liq_view`, { method: 'POST', headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key, 'Content-Type': 'application/json' },
  body: JSON.stringify({ p_hours: hours }) });

let D, LINES, APP, CAP, TAG, SOURCE;
if (TUR === 'likidasyon') {
  const V = JSON.parse(await readFile(new URL(`tools/sosyal-ders-${DERS}.json`, root), 'utf8'));
  const end = Date.parse('2026-12-27T13:50:00Z');
  const bars = await klines('BTCUSDT', '1m', 400, end - 1);
  const i33 = bars.findIndex(b => b[0] === Date.parse('2026-12-27T13:33:00Z'));
  if (i33 < 20) throw new Error('13:33 mumu bulunamadı');
  const avg20 = bars.slice(i33 - 20, i33).reduce((a, b) => a + b[5], 0) / 20, x = bars[i33][5] / avg20;
  console.log(`13:33 mumu: hacim ${bars[i33][5].toFixed(1)} BTC, önceki 20 mum ortalaması ${avg20.toFixed(1)} → ${x.toFixed(1)} kat · A ${bars[i33][1]} D ${bars[i33][3]} K ${bars[i33][4]}`);
  if (x < 3) throw new Error('13:33 mumunun hacmi ortalamanın 3 katı değil; cümle doğru işaretlemez');
  D = { V, bars, i33, kat: x, bar33: bars[i33] };
  const w = V.pencere;
  TAG = ['20 SANİYEDE GRAFİK · DERS 1', `${V.gun} · ${V.saatTR} · gerçek veri`];
  SOURCE = 'Kaynak: Gogili kaydı, Binance ve Bybit zorla kapanmaları. Gerçek toplam daha büyük olabilir.';
  LINES = [
    ['Yirmi saniyede 17,8 milyon dolar zorla kapandı.', '20 saniyede <b>17,8 milyon $</b> zorla kapandı.', 'hook'],
    ['Zorla kapanan pozisyon, piyasaya satış olarak düşer.', 'Zorla kapanan pozisyon <b>satış</b> olarak düşer.', 'mech'],
    ['Satış fiyatı bir alt kademeye iter, oradakiler de kapanır.', 'Satış fiyatı <b>bir alt kademeye</b> iter.', 'casc'],
    ['Grafiğe yazdım: hacmi üç katı olan mumları işaretle.', 'Grafiğe yazdım: <b>hacmi 3 katı</b> olan mumları işaretle.', 'ai'],
    ['Her salı, perşembe ve cumartesi yeni ders.', '', 'end']];
  APP = { bars, tf: '1m', q: 'hacmi son 20 mum ortalamasının 3 katını geçen mumları işaretle', need: 'marks', hl: Date.parse('2026-12-27T13:33:00Z'), hlLabel: ['16:33 mumu', `hacim ${Math.round(x)} kat`] };
  CAP = [`20 saniyede ${mil(w.usd)} milyon dolarlık pozisyon zorla kapandı. Likidasyon zinciri nasıl işler? 20 Saniyede Grafik, ders 1`,
    `${V.gun}, ${V.saatTR}: ${w.parite} paritede ${w.adet.toLocaleString('tr-TR')} long pozisyon 20 saniyede kapandı. Rakamlar Gogili'nin kaydından.`,
    'Zorla kapanmaları Gogili her gün kaydediyor. Grafiğe Türkçe yaz, yapay zekâ işaretlesin. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    'Sen hiç likide oldun mu? Yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #kripto'].join('\n');
} else if (TUR === 'zayifalim') {
  // 26 Aralık 13:50 (TR) BTCUSDT 5 dk: kapanış son 20 mumun zirvesini geçti, CVD kendi 20 mumluk zirvesini geçemedi (uygulamanın tanımı)
  const TGT = Date.parse('2026-12-26T10:50:00Z'), bars = await klines('BTCUSDT', '5m', 400, TGT + 5 * 60e3 - 1);
  if (bars.at(-1)[0] !== TGT) throw new Error('13:50 mumu bulunamadı');
  let c0 = 0; const cvd = bars.map(b => (c0 += 2 * b[6] - b[5])), i = bars.length - 1;
  const prev = bars.slice(i - 20, i), hiP = Math.max(...prev.map(b => b[2])), jP = i - 20 + prev.findIndex(b => b[2] === hiP);
  const prevC = cvd.slice(i - 20, i), hiC = Math.max(...prevC), jC = i - 20 + prevC.indexOf(hiC);
  if (!(bars[i][4] > hiP && cvd[i] < hiC)) throw new Error('13:50 mumunda uyumsuzluk yok; ders üretilmedi');
  const dP = Math.round(bars[i][4] - hiP), dC = Math.round(hiC - cvd[i]);
  console.log(`13:50 mumu: kapanış ${bars[i][4]} > önceki zirve ${hiP} (+${dP} $) · CVD ${cvd[i].toFixed(1)} < önceki zirve ${hiC.toFixed(1)} (−${dC} BTC) · zirveler ${trTime(bars[jP][0])} / ${trTime(bars[jC][0])}`);
  D = { bars, cvd, i, jP, jC, hiP, hiC, dP, dC };
  TAG = ['20 SANİYEDE GRAFİK · DERS 2', '26 Aralık 2026 · 13:50 · BTC 5 dk · gerçek veri'];
  SOURCE = "Kaynak: Binance BTCUSDT 5 dakikalık mumları; CVD Gogili'nin hesabı (agresif alış − agresif satış).";
  LINES = [
    ['Fiyat yeni zirve yaptı, agresif alım yapmadı.', 'Fiyat <b>yeni zirve</b> yaptı, agresif alım <b>yapmadı.</b>', 'hook'],
    ['CVD: piyasa emriyle alım eksi satım.', '<b>CVD:</b> piyasa emriyle alınan − satılan', 'mech'],
    [`Fiyat ${dP} dolar yukarıda, CVD ${dC} BTC geride.`, `Fiyat <b>+${dP} $</b> · CVD <b>−${dC} BTC</b>`, 'comp'],
    ['Grafiğe yazdım: zirve yapıp CVD yapmazsa işaretle.', 'Grafiğe yazdım: <b>fiyat zirve yapıp CVD yapmazsa</b> işaretle.', 'ai'],
    ["Yeni dersler için Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '5m', q: 'fiyat son 20 mumun zirvesini geçip CVD geçmezse işaretle', need: 'marks', hl: TGT, hlLabel: ['13:50 mumu', 'zirvede zayıf alım'] };
  CAP = ['Fiyat yeni zirve yaptı ama agresif alım yapmadı. Grafikte buna ne denir? 20 Saniyede Grafik, ders 2',
    `26 Aralık 13:50, BTC 5 dakikalık: fiyat önceki zirveyi ${dP} dolar geçti, CVD ${dC} BTC geride kaldı. Mumlar Binance'ten, CVD Gogili'nin hesabı.`,
    'Alıcı-satıcı baskısını Gogili her mumda ölçüyor. Grafiğe Türkçe yaz, yapay zekâ işaretlesin. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    'Sen fiyata mı bakıyorsun, akışa mı? Yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'sahte') {
  // 27 Aralık 17:35 (TR) BTCUSDT 5 dk: kapanış son 20 mumun zirvesini geçti ama mumun deltası eksi; sonraki mumlarda fiyat seviyenin altına döndü
  const TGT = Date.parse('2026-12-27T14:35:00Z'), AFTER = 12, bars = await klines('BTCUSDT', '5m', 400, TGT + (AFTER + 1) * 5 * 60e3 - 1);
  const i = bars.findIndex(b => b[0] === TGT);
  if (i < 0 || bars.length - 1 - i !== AFTER) throw new Error('17:35 mumu ya da sonraki 12 mum bulunamadı');
  const dl = bars.map(b => 2 * b[6] - b[5]), prev = bars.slice(i - 20, i), hiP = Math.max(...prev.map(b => b[2])), jP = i - 20 + prev.findIndex(b => b[2] === hiP);
  const nx = bars.slice(i + 1), back = nx.findIndex(b => b[4] < hiP), lo = Math.min(...nx.map(b => b[3]));
  if (!(bars[i][4] > hiP && dl[i] < 0)) throw new Error('17:35 mumunda ters deltalı kırılım yok; ders üretilmedi');
  if (back < 0 || back > 2 || !(lo < hiP)) throw new Error('17:35 kırılımından sonra fiyat seviyenin altına dönmedi; ders üretilmedi');
  const dK = Math.round(bars[i][4] - hiP), dD = Math.abs(dl[i]), dF = Math.round(hiP - lo);
  console.log(`17:35 mumu: kapanış ${bars[i][4]} > önceki zirve ${hiP} (${trTime(bars[jP][0])}, +${dK} $) · delta ${dl[i].toFixed(1)} BTC / hacim ${bars[i][5].toFixed(1)} · ${back + 1}. mumda geri döndü · 12 mumda en dip ${lo} (seviyenin ${dF} $ altı)`);
  D = { bars, dl, i, jP, hiP, dK, dD, dF, lo, back };
  const dTxt = trN(dD), hiTxt = Math.round(hiP).toLocaleString('tr-TR');
  TAG = ['20 SANİYEDE GRAFİK · SAHTE KIRILIM', '27 Aralık 2026 · 17:35 · BTC 5 dk · gerçek veri'];
  SOURCE = "Kaynak: Binance BTCUSDT 5 dakikalık mumları; delta Gogili'nin hesabı (agresif alış − agresif satış).";
  LINES = [
    ['Bitcoin elli bini geçti, beş dakikada geri düştü.', 'Bitcoin <b>50.000</b>\'i geçti, <b>5 dakikada</b> geri düştü.', 'hook'],
    ['Delta: piyasa emriyle alım eksi satım.', '<b>Delta:</b> piyasa emriyle alınan − satılan', 'mech'],
    [`Kırılım mumunda delta eksi ${dTxt} BTC. Satış ağır bastı.`, `Kırılım mumunda delta <b>−${dTxt} BTC</b>: satış ağır bastı.`, 'comp'],
    ['Grafiğe yazdım: zirveyi kırıp delta eksiyse işaretle.', 'Grafiğe yazdım: <b>zirveyi kırıp delta eksiyse</b> işaretle.', 'ai'],
    ["Yeni dersler için Gogili'yi takip et.", '', 'end']];
  APP = { bars: bars.slice(0, i + 1 + AFTER), tf: '5m', q: 'kapanış son 20 mumun zirvesini geçtiği halde delta eksi olan mumları işaretle', need: 'marks', hl: TGT, hlLabel: ['17:35 mumu', 'delta eksi'] };
  CAP = ['Bitcoin 50 bini geçti, 5 dakikada geri düştü. Kırılımın sahte olduğunu grafikte ne gösterdi? 20 Saniyede Grafik: sahte kırılım',
    `27 Aralık 17:35, BTC 5 dakikalık: kapanış ${hiTxt} dolarlık zirveyi ${dK} dolar geçti ama mumun deltası eksi ${dTxt} BTC'ydi. Sonraki saatte fiyat seviyenin ${dF} dolar altına indi. Mumlar Binance'ten, delta Gogili'nin hesabı.`,
    'Alıcı-satıcı baskısını Gogili her mumda ölçüyor. Grafiğe Türkçe yaz, yapay zekâ işaretlesin. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    'Sen kırılımda hemen mi girersin, onay mı beklersin? Yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'fitil') {
  // 23 Aralık 01:15 (TR) BTCUSDT 15 dk: uzun üst iğne, küçük gövde; iğnenin tepesinde (01:23) bir dakikada büyük short zorla kapanması.
  // Zorla kapanmalar tools/sosyal-ders-fitil.json (Gogili kaydı, 30 Aralık'ta okundu); mumlar her çalışmada Binance'ten yeniden alınır ve iğne doğrulanır.
  const V = JSON.parse(await readFile(new URL('tools/sosyal-ders-fitil.json', root), 'utf8'));
  const TGT = Date.parse('2026-12-22T22:15:00Z'), bars = await klines('BTCUSDT', '15m', 400, TGT + 2 * 15 * 60e3 - 1);
  const i = bars.findIndex(b => b[0] === TGT);
  if (i < 0 || i !== bars.length - 2) throw new Error('01:15 mumu bulunamadı');
  const b = bars[i], up = b[2] - Math.max(b[1], b[4]), body = Math.abs(b[4] - b[1]);
  if (!(up > 5 * body && up > 500)) throw new Error('01:15 mumunda uzun üst iğne yok; ders üretilmedi');
  const m1 = await klines('BTCUSDT', '1m', 45, Date.parse('2026-12-22T22:45:00Z') - 1);
  if (m1[0][0] !== Date.parse('2026-12-22T22:00:00Z') || m1.length !== 45) throw new Error('1 dakikalık mumlar eksik');
  const tp = V.tepe, row = V.dakika.find(r => r[0] === tp.utc);
  if (!row || row[1] !== tp.short_usd) throw new Error('Zorla kapanma verisi tutarsız');
  const upR = Math.round(up), shM = trN(tp.short_usd / 1e6);
  console.log(`01:15 mumu: A ${b[1]} Y ${b[2]} D ${b[3]} K ${b[4]} · üst iğne ${upR} $, gövde ${body.toFixed(0)} $ · 01:23'te ${tp.short_usd} $ short (${tp.short_adet} pozisyon, ${tp.short_parite} parite)`);
  D = { bars, i, b, up, body, m1, V };
  TAG = ['20 SANİYEDE GRAFİK · UZUN FİTİL', '23 Aralık 2026 · 01:15 · BTC 15 dk · gerçek veri'];
  SOURCE = 'Kaynak: Binance BTCUSDT mumları; zorla kapanmalar Gogili kaydı (Binance ve Bybit vadeli). Gerçek toplam daha büyük olabilir.';
  LINES = [
    [`Bir dakikada ${shM} milyon dolar short zorla kapandı.`, `1 dakikada <b>${shM} milyon $</b> short zorla kapandı.`, 'hook'],
    ['Zorla kapanan short, piyasaya alış olarak düşer.', 'Zorla kapanan short <b>alış</b> olarak düşer.', 'mech'],
    ['Alış bitince fiyat indi, iğne kaldı.', `Alış bitince fiyat indi: <b>${upR} $</b> iğne kaldı.`, 'comp'],
    ['Grafiğe yazdım: uzun üst iğneleri işaretle.', 'Grafiğe yazdım: <b>uzun üst iğneleri</b> işaretle.', 'ai'],
    ["Yeni dersler için Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '15m', q: 'üst iğnesi gövdesinin 5 katından uzun ve 300 dolardan büyük mumları işaretle', need: 'marks', hl: TGT, hlLabel: ['01:15 mumu', `${upR} $ iğne`] };
  CAP = [`Bitcoin 15 dakikada ${upR} dolar yükseldi ve geri indi. O iğnenin arkasında ne vardı? 20 Saniyede Grafik: uzun fitil`,
    `23 Aralık 01:15, BTC 15 dakikalık: mum ${upR} dolarlık üst iğne bıraktı, gövdesi ${body.toFixed(0)} dolar. İğnenin tepesinde, 01:23'te bir dakikada ${shM} milyon dolarlık short zorla kapandı (${tp.short_parite} paritede ${tp.short_adet} pozisyon). Mumlar Binance'ten, kapanmalar Gogili'nin kaydından.`,
    'Zorla kapanmaları Gogili her gün kaydediyor. Grafiğe Türkçe yaz, yapay zekâ işaretlesin. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    'Sen hiç bir iğnede stop oldun mu? Yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'profil') {
  // 27 Aralık 09:00 – 30 Aralık 09:00 (TR), BTCUSDT 1 saatlik 72 mum; uygulamanın hacim profili algoritmasıyla (40 kademe, %70 değer alanı)
  const END = Date.parse('2026-12-30T06:00:00Z'), bars = await klines('BTCUSDT', '1h', 400, END - 1);
  if (bars.at(-1)[0] !== END - 3600e3) throw new Error('30 Aralık 08:00 mumu bulunamadı');
  const P = bars.slice(-72); let lo = Infinity, hi = -Infinity; for (const x of P) { lo = Math.min(lo, x[3]); hi = Math.max(hi, x[2]); }
  const NB = 40, w = (hi - lo) / NB, v = Array(NB).fill(0);
  for (const x of P) { const i0 = Math.min(NB - 1, Math.floor((x[3] - lo) / w)), i1 = Math.min(NB - 1, Math.floor((x[2] - lo) / w)); for (let j = i0; j <= i1; j++) v[j] += x[5] / (i1 - i0 + 1); }
  let poc = 0; for (let j = 1; j < NB; j++) if (v[j] > v[poc]) poc = j; const tot = v.reduce((a, x) => a + x, 0); let l = poc, h = poc, acc = v[poc];
  while (acc < tot * .7 && (l > 0 || h < NB - 1)) { const dl = l > 0 ? v[l - 1] : -1, dh = h < NB - 1 ? v[h + 1] : -1; if (dh >= dl) { h++; acc += v[h]; } else { l--; acc += v[l]; } }
  const POC = lo + (poc + .5) * w, va = [lo + l * w, lo + (h + 1) * w];
  const pocT = Math.round(POC).toLocaleString('tr-TR'), A = (Math.round(va[0] / 100) * 100).toLocaleString('tr-TR'), Bv = (Math.round(va[1] / 100) * 100).toLocaleString('tr-TR');
  console.log(`Hacim profili 27-30 Aralık: POC ${POC.toFixed(0)}, değer alanı ${va[0].toFixed(0)}-${va[1].toFixed(0)}, aralık ${lo}-${hi}`);
  D = { bars, P, v, poc, l, h, lo, hi, w, POC, va };
  TAG = ['20 SANİYEDE GRAFİK · HACİM PROFİLİ', '27-30 Aralık 2026 · BTC 1 saat · gerçek veri'];
  SOURCE = "Kaynak: Binance BTCUSDT saatlik mumları; profil Gogili'nin hesabı (40 kademe, hacmin %70'i değer alanı).";
  LINES = [
    ['Üç günde Bitcoin en çok hangi fiyatta el değiştirdi?', 'En çok işlem hangi fiyatta? <b>A, B ya da C</b>', 'hook'],
    ['Hacim profili: her fiyatta ne kadar işlem oldu.', '<b>Hacim profili:</b> her fiyatta ne kadar işlem oldu', 'mech'],
    [`Cevap B: ${pocT} dolar.`, `Cevap <b>B: ${pocT} $</b> · en yoğun fiyat`, 'comp'],
    ['Grafiğe yazdım: hacim profilini çiz.', 'Grafiğe yazdım: <b>hacim profilini</b> çiz.', 'ai'],
    ["Yeni dersler için Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '1h', q: 'son 72 mumun hacim profilini çiz', need: 'poc' };
  CAP = [`Üç günde Bitcoin en çok hangi fiyatta el değiştirdi? İzlemeden önce tahminini yaz: A (${Math.round(va[0]).toLocaleString('tr-TR')}), B (${pocT}) ya da C (${Math.round(va[1]).toLocaleString('tr-TR')}). 20 Saniyede Grafik: hacim profili`,
    `27-30 Aralık, BTC saatlik 72 mum. Cevap videoda. Mumlar Binance'ten, profil Gogili'nin hesabı.`,
    'Gogili hacim profilini tek cümleyle çiziyor. Grafiğe Türkçe yaz, yapay zekâ çizsin. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    'Tahminin tuttu mu? Harfini yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'avwap') {
  // AVWAP dersi: BTCUSDT 4 saatlik; yılın dibinden (5 Aralık) son kapanmış 4 saatlik muma kadar hacim ağırlıklı ortalama fiyat; uygulamanın avwapAt hesabıyla aynı (tipik fiyat × hacim)
  const END = Math.floor(Date.now() / 14400e3) * 14400e3, bars = await klines('BTCUSDT', '4h', 400, END - 1);
  if (bars.at(-1)[0] !== END - 14400e3) throw new Error('son 4 saatlik mum eksik');
  const n = bars.length; let i0 = 0; for (let i = 0; i < n; i++) if (bars[i][3] < bars[i0][3]) i0 = i;
  const dip = bars[i0]; if (new Date(dip[0]).toISOString().slice(0, 10) !== '2026-12-05') throw new Error('Dip 5 Aralık değil: ' + new Date(dip[0]).toISOString());
  let pv = 0, vv = 0; const run = []; for (let i = i0; i < n; i++) { const b = bars[i], tp = (b[2] + b[3] + b[4]) / 3; pv += tp * b[5]; vv += b[5]; run.push(pv / vv); }
  const AV = pv / vv, last = bars.at(-1)[4], P = bars.slice(i0), sade = P.reduce((a, b) => a + b[4], 0) / P.length, hiP = Math.max(...P.map(b => b[2])), orta = (dip[3] + hiP) / 2;
  let opts = [AV, sade, orta]; if (Math.min(Math.abs(sade / AV - 1), Math.abs(orta / AV - 1), Math.abs(orta / sade - 1)) < .012) opts = [AV, AV * .94, AV * 1.06];
  const sirali = [...opts].sort((a, b) => a - b), HARF = 'ABC'[sirali.indexOf(AV)], fark = (last / AV - 1) * 100;
  console.log('AVWAP:', JSON.stringify({ dip: [new Date(dip[0]).toISOString(), dip[3]], AV: Math.round(AV), sade: Math.round(sade), orta: Math.round(orta), last, fark: fark.toFixed(2), HARF, son: new Date(bars.at(-1)[0] + 14400e3).toISOString() }));
  const f = v => Math.round(v).toLocaleString('tr-TR'), ustAlt = fark >= 0 ? 'üstünde' : 'altında', sonT = `${trDay(END)} ${trTime(END)}`;
  D = { bars, i0, run, AV, last, sirali, HARF, fark };
  TAG = ['20 SANİYEDE GRAFİK · AVWAP', `5 Aralık dibi – ${sonT} · BTC 4 saat · gerçek veri`];
  SOURCE = "Kaynak: Binance BTCUSDT 4 saatlik mumları; AVWAP Gogili'nin hesabı (tipik fiyat × hacim, dipten bugüne).";
  LINES = [
    ['Dipten beri alanlar ortalama kaça aldı?', 'Dipten beri ortalama maliyet? <b>A, B ya da C</b>', 'hook'],
    ['Bu çizgi, dipten beri alanların ortalama maliyeti.', '<b>AVWAP:</b> dipten beri hacim ağırlıklı ortalama fiyat', 'mech'],
    [`Cevap ${HARF}: ${f(AV)} dolar.`, `Cevap <b>${HARF}: ${f(AV)} $</b> · fiyat %${trN(Math.abs(fark))} ${ustAlt}`, 'comp'],
    ['Grafiğe yazdım: dipten ortalama çizgisini çiz.', 'Grafiğe yazdım: <b>yılın dibinden VWAP</b> çiz.', 'ai'],
    ["Yeni dersler için Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '4h', q: 'yılın dibinden başlayan sabitlenmiş VWAP çiz', need: 'av' };
  CAP = [`5 Aralık'taki yılın dibinden beri Bitcoin alanlar ortalama kaça aldı? İzlemeden önce tahminini yaz: A (${f(sirali[0])}), B (${f(sirali[1])}) ya da C (${f(sirali[2])}). 20 Saniyede Grafik: AVWAP`,
    `BTC 4 saatlik mumlar, 5 Aralık dibi ile ${sonT} arası. Cevap videoda. Mumlar Binance'ten, AVWAP Gogili'nin hesabı.`,
    "Gogili sabitlenmiş VWAP'ı tek cümleyle çiziyor. Grafiğe Türkçe yaz, yapay zekâ çizsin. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.",
    'Tahminin tuttu mu? Harfini yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'catisma') {
  // Akşam dersi "Zaman dilimi çatışması" (mekanik sayaç dili): küçük zaman dilimi bir yönü, günlük başka yönü gösteriyor.
  // Yön ölçüsü: kapanış 20'lik üssel ortalamanın (EMA) üstünde ve ortalama son 5 mumda yükseliyorsa yükseliş; altında ve düşüyorsa düşüş; diğer hâller yatay.
  // Şu an bütün dilimler aynı yönü gösterebilir; bu yüzden son 12 günde saatlik ile günlüğün belirgin biçimde ayrıştığı EN SON saat seçilir (gerçek, geçmiş veri).
  const NOW = Math.floor(Date.now() / 3600e3) * 3600e3;
  const ema = (a, n) => { const k = 2 / (n + 1); let e = a[0]; return a.map(v => (e = v * k + e * (1 - k))); };
  const yon = bars => { const c = bars.map(b => b[4]), e = ema(c, 20), L = c.length - 1, m = c[L] / e[L] - 1, sl = e[L] / e[L - 5] - 1;
    return { e, m, sl, y: c[L] > e[L] && e[L] > e[L - 5] ? 'up' : c[L] < e[L] && e[L] < e[L - 5] ? 'down' : 'flat' }; };
  // Anlık fiyat = o saatin kapanışı. Günlük ölçü oluşmakta olan günlük mumu da içerir (o an grafiği açan kişinin gördüğü gibi):
  // oluşan mum dahil ortalamaya göre anlık fiyat belirgin biçimde ters tarafta, kapanmış son günlük mum da aynı tarafta, ortalama o yöne eğimli.
  const hAll = []; for (let k = 3; k >= 0; k--) hAll.push(...await klines('BTCUSDT', '1h', 1000, NOW - k * 1000 * 3600e3 - 1));
  const dAll = await klines('BTCUSDT', '1d', 500, NOW - 1);
  let sec = null, aday = 0;
  for (let END = NOW; END > hAll[0][0] + 450 * 3600e3 && !sec; END -= 3600e3) {
    const hb = hAll.filter(b => b[0] + 3600e3 <= END).slice(-400), db = dAll.filter(b => b[0] + 86400e3 <= END).slice(-400);
    const gun0 = Math.floor(END / 86400e3) * 86400e3, ic = hb.filter(b => b[0] >= gun0);
    if (ic.length < 3 || db.at(-1)[0] + 86400e3 !== gun0) continue;
    const olusan = [gun0, ic[0][1], Math.max(...ic.map(b => b[2])), Math.min(...ic.map(b => b[3])), ic.at(-1)[4], ic.reduce((a, b) => a + b[5], 0), 0];
    const K = yon(hb), Gk = yon(db), gd = [...db, olusan], G = yon(gd), fiyat = ic.at(-1)[4];
    if (K.y === 'flat' || Gk.y === 'flat' || K.y === Gk.y || G.y !== Gk.y) continue;
    const s = Gk.y === 'down' ? 1 : -1;
    if (K.m * s > .006 && G.m * -s > .015 && Gk.m * -s > .015 && Gk.sl * -s > .006 && G.sl * -s > .006) {
      aday++; sec = { END, tf: '1h', ad: 'Saatlik', lab: '1 saat', soz: 'Saatlik', n: 48, all: hb, K, gBitis: gd, G, Gk, gAll: gd, fiyat, kapGun: db.at(-1) };
    }
  }
  if (!sec) throw new Error('Temiz saatlik-günlük çatışması bulunamadı');
  const { END, gBitis, G, Gk, gAll, fiyat, kapGun } = sec;
  const { tf, ad, lab, soz, n, all, K } = sec, sonT = trDay(END) + ' ' + trTime(END);
  const YS = { up: 'yükseliyordu', down: 'düşüyordu', flat: 'yatay gidiyordu' }, YK = { up: 'yükselişte', down: 'düşüşte', flat: 'yatay' };
  const anT = trDay(END) + ' ' + trTime(END), anSoz = trDay(END);
  const harfIdx = ['up', 'down', 'flat'].indexOf(G.y), HARF = 'ABC'[harfIdx];
  console.log('CATISMA-DEGER:', JSON.stringify({ an: anT, saatlikKapanis: Math.round(K.e.length && all.at(-1)[4]), saatlikEma: Math.round(K.e.at(-1)), saatlikEma5: Math.round(K.e.at(-6)), anlikFiyat: Math.round(fiyat),
    kapanmisGun: trDay(kapGun[0]), kapanmisGunKapanis: Math.round(kapGun[4]), gunlukEmaHaric: Math.round(Gk.e.at(-1)), gunlukEmaHaric5: Math.round(Gk.e.at(-6)), gunlukEmaDahil: Math.round(G.e.at(-1)), gunlukEmaDahil5: Math.round(G.e.at(-6)),
    fiyatEmaDahilFark: +(G.m * 100).toFixed(2), kapanisEmaHaricFark: +(Gk.m * 100).toFixed(2), saatlikFark: +(K.m * 100).toFixed(2), egimHaric: +(Gk.sl * 100).toFixed(2), egimDahil: +(G.sl * 100).toFixed(2) }));
  const gc = gBitis.map(b => b[4]), kc = all.map(b => b[4]);
  console.log('CATISMA:', JSON.stringify({ tf, kucuk: K.y, gunluk: G.y, HARF, sonT, km: +(K.m*100).toFixed(2), gm: +(G.m*100).toFixed(2), gsl: +(G.sl*100).toFixed(2), kSon: Math.round(kc.at(-1)), kEma: Math.round(K.e.at(-1)), gSon: Math.round(gc.at(-1)), gEma: Math.round(G.e.at(-1)), gEma5: Math.round(G.e.at(-6)), gGun: trDay(gBitis.at(-1)[0]) }));
  const cmd = "günlük grafiğe 20'lik üssel ortalama çiz";
  D = { kucukYon: K.y, gunlukYon: G.y, kucukAd: lab, kN: n, gN: 60, kBars: all.slice(-n), kEma: K.e.slice(-n), gBars: gBitis.slice(-60), gEma: G.e.slice(-60), harfIdx, HARF, cmd,
    hq: `Saatlik <span class="m">${YK[K.y]}ydi</span>.<br>Günlük ne diyordu?`, tarih: anT, ha: "Gogili'ye<br>tek cümle yazdım",
    hc: `Cevap ${HARF}: günlük<br><span class="g">${YK[G.y]}ydi</span>`,
    kural: "Büyük dilim yönü,<br>küçük dilim dalgayı gösterir.<div style=\"font:600 30px Inter;color:#6B6356;margin-top:10px\">Yön: fiyat, 20'lik üssel ortalamaya göre</div>" };
  TAG = ['', '']; SOURCE = '';
  LINES = [
    [`Saatlik grafik ${YS[K.y]}. Günlük ne diyordu?`, '', 'hook'],
    ['Yükseliş, düşüş ya da yatay?', '', 'ask'],
    ["Gogili'ye tek cümle yazdım.", '', 'ai'],
    [`Cevap ${HARF}: günlük ${YK[G.y]}ydi. Büyük dilim yönü gösterir.`, '', 'comp'],
    ['Gogili. Yeni dersler için takip et.', '', 'end']];
  APP = { bars: gAll, tf: '1d', q: cmd, need: 'ind' };
  CAP = [`${anT}: saatlik grafik ${YS[K.y]}. Günlük grafik ne diyordu? İzlemeden önce tahminini yaz: A (yükseliş), B (düşüş) ya da C (yatay). 20 Saniyede Grafik: zaman dilimi çatışması`,
    `BTC saatlik ve günlük gerçek mumlar, ${anT} anı. Yön ölçüsü: o anki fiyat 20'lik üssel ortalamanın (oluşan mum dahil) üstünde mi altında mı, ortalama hangi yöne eğimli. Cevap videoda. Mumlar Binance'ten.`,
    "Gogili ortalamayı tek Türkçe cümleyle çiziyor. Grafiğe Türkçe yaz, yapay zekâ çizsin. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.",
    'Tahminin tuttu mu? Harfini yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'kesme') {
  // Mekanik sayaç dili, ilk örnek (3 Ocak sabahı): BTC saatlik kapanışı 50.000 $'ı aşağıdan yukarı kaç kez kesti? Cevap ertesi sabah.
  const END = Date.parse(env('KESME_END', '2027-01-02T12:00:00Z')), LEVEL = 50000, GUN = { 14: 'on dört', 21: 'yirmi bir', 30: 'otuz', 40: 'kırk' };
  let sec = null, dene = [];
  for (const gun of [30, 21, 40, 14]) {
    const bars = await klines('BTCUSDT', '1h', gun * 24, END - 1);
    if (bars.length !== gun * 24 || bars.at(-1)[0] !== END - 3600e3) throw new Error('Saatlik mumlar eksik: ' + bars.length);
    const cl = bars.map(b => b[4]), cross = cl.map((v, i) => i && cl[i - 1] < LEVEL && v >= LEVEL ? i : -1).filter(i => i >= 0);
    const yakin = cl.filter(v => Math.abs(v / LEVEL - 1) < 0.0002).length;
    dene.push([gun, cross.length, yakin]);
    if (cross.length >= 3 && cross.length <= 14) { sec = { gun, bars, cl, cross }; break; }
  }
  if (!sec) throw new Error('Uygun dönem yok: ' + JSON.stringify(dene));
  const { gun, bars, cl, cross } = sec, n = cross.length, N = bars.length;
  const half = Math.floor(n / 2), stopFrac = half ? ((cross[half - 1] + cross[half]) / 2) / (N - 1) : (cross[0] / 2) / (N - 1);
  const dd = Math.max(2, Math.round(n * .35)), opts = n - 2 * dd >= 2 ? [n - 2 * dd, n - dd, n] : n - dd >= 1 ? [n - dd, n, n + dd] : [n, n + dd, n + 2 * dd];
  CEVAP = 'ABC'[opts.indexOf(n)];
  const bas = trDay(bars[0][0]) + ' ' + trTime(bars[0][0]), sonT = trDay(END) + ' ' + trTime(END);
  console.log('KESME:', JSON.stringify({ gun, n, opts, CEVAP, stopFrac: +stopFrac.toFixed(3), gosterilen: half, bas, sonT, dene, kes: cross.map(i => trDay(bars[i][0]) + ' ' + trTime(bars[i][0] + 3600e3) + ' ' + Math.round(cl[i - 1]) + '→' + Math.round(cl[i])) }));
  const SAY = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki', 'on üç', 'on dört', 'on beş', 'on altı', 'on yedi', 'on sekiz', 'on dokuz', 'yirmi', 'yirmi bir', 'yirmi iki', 'yirmi üç', 'yirmi dört', 'yirmi beş', 'yirmi altı', 'yirmi yedi', 'yirmi sekiz', 'yirmi dokuz', 'otuz'];
  const buy = w => w[0].toLocaleUpperCase('tr-TR') + w.slice(1);
  const cmd = "kapanışın 50.000'i aşağıdan yukarı kestiği mumları işaretle";
  D = { bars, cl, cross, N, LEVEL, stopFrac, opts, n, cmd, dunku: 'A · 5 kez', plate: `SON ${gun} GÜN · SAATLİK`, gunYazi: `son ${gun} gün · saatlik`,
    hq: 'BTC <span class="m">50 bini</span><br>kaç kez kesti?', ha: "Gogili'ye<br>tek cümle yazdım" };
  TAG = ['', '']; SOURCE = '';
  LINES = [
    [`Son ${GUN[gun]} günde Bitcoin elli bin doları kaç kez yukarı kesti?`, '', 'hook'],
    ["Gogili'ye tek cümle yazdım.", '', 'ai'],
    [`${buy(SAY[opts[0]])}, ${SAY[opts[1]]} ya da ${SAY[opts[2]]}? Harfini yorumlara yaz.`, '', 'ask'],
    ["Gogili. Takip et.", '', 'end']];   // ek almayan kapanış: "Gogili'yi takip et" kulağa "Gogili yitakipet" geliyordu (Utku, 2 Ocak)
  APP = { bars, tf: '1h', q: cmd, need: 'count', expect: n };
  CAP = [`Son ${gun} günde Bitcoin 50 bin doları kaç kez aşağıdan yukarı kesti? Tek harf yaz: A (${opts[0]}), B (${opts[1]}) ya da C (${opts[2]}).`,
    `BTC saatlik kapanışlar, ${bas} – ${sonT}. Sayılan: kapanışın 50.000 doların altından üstüne geçtiği saatler. Sayımı Gogili'nin yapay zekâsı tek Türkçe cümleyle yaptı. Cevap yarın sabah.`,
    'Dünkü "Kaç kez?" sorusunun cevabı A: 5 kez.',
    'Grafiğe Türkçe yaz, yapay zekâ çizsin: Gogili. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'mum') {
  // 2 Ocak sabahı "Kaç kez?": son iki hafta (336 kapanmış saatlik mum, 2 Ocak 09:00 TR'ye kadar); açılışla kapanış farkı eşiği geçen mum sayısı sorulur, cevap ertesi sabah
  const END = Date.parse(env('MUM_END', '2027-01-02T06:00:00Z')), bars = await klines('BTCUSDT', '1h', 336, END - 1);
  if (bars.length !== 336 || bars.at(-1)[0] !== END - 3600e3) throw new Error('Saatlik mumlar eksik: ' + bars.length);
  const pct = b => Math.abs(b[4] / b[1] - 1) * 100;
  const ESIK = [[1, 'yüzde birden', "%1'den"], [1.5, 'yüzde bir buçuktan', "%1,5'tan"], [2, 'yüzde ikiden', "%2'den"], [0.5, 'yüzde yarımdan', "%0,5'ten"]];
  let sec = null; for (const e of ESIK) { const k = bars.filter(b => pct(b) > e[0]); if (k.length >= 4 && k.length <= 15 && !bars.some(b => Math.abs(pct(b) - e[0]) < 0.03)) { sec = [e, k]; break; } }
  if (!sec) throw new Error('Uygun eşik yok: ' + JSON.stringify(ESIK.map(e => [e[0], bars.filter(b => pct(b) > e[0]).length, bars.filter(b => Math.abs(pct(b) - e[0]) < 0.03).length])));
  const [[th, thSoz, thYaz], kim] = sec, n = kim.length, near = bars.filter(b => Math.abs(pct(b) - th) < 0.03);
  if (near.length) throw new Error('Eşiğe çok yakın mum var, sayım belirsiz: ' + JSON.stringify(near.map(b => [b[0], pct(b)])));
  const dd = Math.max(2, Math.round(n * .5)), opts = n - 2 * dd >= 1 ? [n - 2 * dd, n - dd, n] : [n, n + dd, n + 2 * dd];
  CEVAP = 'ABC'[opts.indexOf(n)];
  const bas = trDay(bars[0][0]) + ' ' + trTime(bars[0][0]), sonT = trDay(END) + ' ' + trTime(END);
  console.log('MUM:', JSON.stringify({ th, n, opts, CEVAP, bas, sonT, kim: kim.map(b => new Date(b[0]).toISOString().slice(5, 13) + ' ' + ((b[4] / b[1] - 1) * 100).toFixed(2)) }));
  const SAY = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki', 'on üç', 'on dört', 'on beş', 'on altı', 'on yedi', 'on sekiz', 'on dokuz', 'yirmi', 'yirmi bir', 'yirmi iki', 'yirmi üç', 'yirmi dört', 'yirmi beş', 'yirmi altı', 'yirmi yedi', 'yirmi sekiz', 'yirmi dokuz', 'otuz'];
  const buy = w => w[0].toLocaleUpperCase('tr-TR') + w.slice(1);
  D = { bars, th, thYaz, n, opts };
  TAG = ['GOGİLİ · KAÇ KEZ?', 'Son iki hafta · BTC saatlik · gerçek veri'];
  SOURCE = `Kaynak: Binance BTCUSDT saatlik mumları, ${bas} – ${sonT}.`;
  LINES = [
    [`Son iki haftada Bitcoin tek saatte ${thSoz} fazla kaç kez oynadı?`, `Tek saatte <b>${thYaz} fazla</b> hareket: kaç kez?`, 'hook'],
    ["Gogili'ye tek cümle yazdım.", `Grafiğe yazdım: <b>açılış–kapanış farkı ${thYaz} büyük</b> mumları işaretle.`, 'ai'],
    [`${buy(SAY[opts[0]])}, ${SAY[opts[1]]} ya da ${SAY[opts[2]]}? Harfini yorumlara yaz.`, 'Tek harf yeter: <b>yorumlara yaz.</b>', 'ask'],
    ["Dünkü cevap B. Yenisi yarın sabah, Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '1h', q: `açılışı ile kapanışı arasındaki fark yüzde ${String(th).replace('.', ',')}'den büyük olan mumları işaretle`, need: 'count', expect: n };
  CAP = [`Son iki haftada Bitcoin tek saatte ${thYaz} fazla kaç kez oynadı? Tek harf yaz: A (${opts[0]}), B (${opts[1]}) ya da C (${opts[2]}).`,
    `BTC saatlik gerçek mumlar, ${bas} – ${sonT}. Sayılan: açılışla kapanış arasındaki fark. Mumları Gogili'nin yapay zekâsı tek Türkçe cümleyle saydı. Cevap yarın sabah.`,
    'Dünkü "Sen de dene" sorusunun cevabı B: yapay zekânın çizdiği çizgi.',
    'Grafiğe Türkçe yaz, yapay zekâ çizsin: Gogili. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (TUR === 'yil') {
  // 31 Aralık sabahı "2026 karnesi": kapanmış günler, 1 Ocak – 29 Aralık BTCUSDT günlük mumlar; tek günde %10'dan fazla düşen gün sayısı sorulur, yapay zekânın işareti gösterilmez, cevap ertesi sabah
  const END = Date.parse('2026-12-30T00:00:00Z'), all = await klines('BTCUSDT', '1d', 400, END - 1), bars = all.filter(b => b[0] >= Date.parse('2026-01-01T00:00:00Z'));
  if (bars.at(-1)[0] !== END - 86400e3 || bars.length !== 363) throw new Error('2026 günlük mumları eksik: ' + bars.length);
  const sert = bars.filter(b => b[4] / b[1] - 1 <= -0.10).map(b => new Date(b[0]).toISOString().slice(0, 10) + ' ' + ((b[4] / b[1] - 1) * 100).toFixed(1) + '%');
  if (sert.length !== 3) throw new Error('Yüzde 10 düşüş günü sayısı değişti: ' + JSON.stringify(sert) + '; seçenekler yeniden yazılmalı');
  const ac = bars[0][1], son = bars.at(-1)[4], hiB = bars.reduce((a, b) => b[2] > a[2] ? b : a), loB = bars.reduce((a, b) => b[3] < a[3] ? b : a);
  console.log('2026:', JSON.stringify({ ac, son, zirve: [new Date(hiB[0]).toISOString().slice(0, 10), hiB[2]], dip: [new Date(loB[0]).toISOString().slice(0, 10), loB[3]], sert }));
  const k = v => Math.round(v / 1000);
  D = { bars, ac, son, sert };
  CEVAP = 'A';
  TAG = ['GOGİLİ · 2026 KARNESİ', '1 Ocak – 29 Aralık 2026 · BTC günlük · gerçek veri'];
  SOURCE = "Kaynak: Binance BTCUSDT günlük mumları, 29 Aralık kapanışına kadar.";
  LINES = [
    [`2026'da Bitcoin tek günde yüzde ondan fazla kaç kez düştü?`, `Tek günde <b>%10'dan fazla</b> düşüş: kaç kez?`, 'hook'],
    ["Gogili'ye tek cümle yazdım.", 'Grafiğe yazdım: <b>günlük düşüşü %10\'dan fazla</b> olan mumları işaretle.', 'ai'],
    ['Üç, beş ya da sekiz? Harfini yorumlara yaz.', 'Tek harf yeter: <b>yorumlara yaz.</b>', 'ask'],
    ["Mutlu yıllar! Cevap yarın sabah, kaçırmamak için Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '1d', q: "günlük düşüşü %10'dan fazla olan mumları işaretle", need: 'count', expect: 3 };
  CAP = ["Bitcoin'in 2026 karnesi: tek günde yüzde 10'dan fazla düştüğü kaç gün var? Tek harf yaz: A (3), B (5) ya da C (8).",
    'Mutlu yıllar! Yeni yılın sağlık ve huzurla gelsin.',
    `1 Ocak – 29 Aralık, BTC günlük gerçek mumlar (yıl bitmedi, kapanmış günler). 2026'ya ${Math.round(ac).toLocaleString('tr-TR')} dolardan girdi, 29 Aralık'ı ${Math.round(son).toLocaleString('tr-TR')} dolardan kapattı. Günleri Gogili'nin yapay zekâsı tek Türkçe cümleyle saydı. Cevap yarın sabah.`,
    'Grafiğe Türkçe yaz, yapay zekâ çizsin: Gogili. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin #2026'].join('\n');
} else if (TUR === 'cizgi') {
  // Sabah türü "Sen de dene": 3 saniyelik geri sayımla izleyici trend çizgisini kafasında çizer, sonra yapay zekâ gerçek ekranda çizer.
  // BTCUSDT 1 saatlik, 24 Aralık 22:00 – 27 Aralık 21:00 (TR); uygulamanın algoritması burada 6 dokunuşlu yükselen çizgi buluyor
  const END = Date.parse('2026-12-27T19:00:00Z'), bars = await klines('BTCUSDT', '1h', 400, END - 1);
  if (bars.at(-1)[0] !== END - 3600e3) throw new Error('27 Aralık 21:00 mumu bulunamadı');
  D = { bars };
  TAG = ['GOGİLİ · SEN DE DENE', '24-27 Aralık 2026 · BTC 1 saat · gerçek veri'];
  SOURCE = "Kaynak: Binance BTCUSDT saatlik mumları; çizgilerden biri Gogili'nin yapay zekâsından.";
  LINES = [
    ["Gogili bu grafiğe tek bir trend çizgisi çizdi. Sence hangisi?", 'Yapay zekâ hangisini çizdi? <b>A, B ya da C</b>', 'hook'],
    ['Ona şunu yazdım: yükselen trend çizgisini çiz.', 'Grafiğe yazdım: <b>yükselen trend çizgisini çiz.</b>', 'ai'],
    ['Tek harf yeter. Cevabını yorumlara yaz.', 'Tek harf: <b>A, B ya da C.</b> Yorumlara yaz.', 'ask'],
    ["Dünkü cevap A. Yenisi yarın sabah, Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '1h', q: 'son 72 mumda yükselen trend çizgisini çiz', need: 'trend' };
  CAP = ["Yapay zekâya tek cümle yazdım: yükselen trend çizgisini çiz. Üç çizgiden hangisini çizdi? Tek harf yaz: A, B ya da C.",
    "24-27 Aralık, BTC saatlik gerçek mumlar. Çizgilerden biri Gogili'nin yapay zekâsının çizimi, ikisi değil. Cevap yarın sabah.",
    "Dünkü 2026 karnesi sorusunun cevabı A: 3 gün (5 Şubat, 3 Aralık, 4 Aralık).",
    'Grafiğe Türkçe yaz, yapay zekâ çizsin: Gogili. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else if (ORNEK === 'rontgen') {
  const now = Date.now(), lv = await liqView(24), bars = await klines('BTCUSDT', '1h', 400);
  const L = lv.series.reduce((a, s) => a + s[2], 0), S = lv.series.reduce((a, s) => a + s[3], 0), N = lv.series.reduce((a, s) => a + s[4], 0);
  const buckets = new Map(); for (const s of lv.series) { const b = buckets.get(s[0]) ?? [0, 0]; b[0] += s[2]; b[1] += s[3]; buckets.set(s[0], b); }
  const ser = [...buckets.entries()].sort((a, b) => a[0] - b[0]);
  const big = lv.big[0], last = bars.at(-1)[4], prev = bars.at(-25)[4], ch = (last / prev - 1) * 100;
  const hi24 = Math.max(...bars.slice(-24).map(b => b[2])), lo24 = Math.min(...bars.slice(-24).map(b => b[3]));
  const lastBucket = Math.max(...lv.series.map(s => s[0])) * 1000, lastBar = bars.at(-1)[0];
  if (!lv.series.length || now - lastBucket > 3 * 3600e3) throw new Error('Likidasyon kaydı eski ya da boş (son kayıt ' + new Date(lastBucket).toISOString() + '); röntgen üretilmedi');
  if (now - lastBar > 2 * 3600e3) throw new Error('Mum verisi eski (son mum ' + new Date(lastBar).toISOString() + '); röntgen üretilmedi');
  if (!(L + S > 0) || !big) throw new Error('Likidasyon verisi eksik; röntgen üretilmedi');
  const lp = Math.round(L / (L + S) * 100), sp = 100 - lp;
  D = { L, S, N, ser, big, last, ch, hi24, lo24, lp, sp, bars, at: now, bucket: lv.bucket_min };
  console.log('Röntgen verisi:', JSON.stringify({ L, S, N, lp, ch: ch.toFixed(2), last, big, bucket: lv.bucket_min, buckets: ser.length }));
  const base = big[2].replace(/USDT|USDC$/, ''), side = big[3] === 'long' ? 'long' : 'short';
  const chW = `yüzde ${trN(Math.abs(ch))} ${ch < 0 ? 'düştü' : 'yükseldi'}`;
  const split = lp >= 60 && ch < 0 ? [`Yüzde ${lp}'${ekI(lp)} long. Düşüşte alıcılar sıkıştı.`, `<b>%${lp}</b> long: düşüşte kaldıraçlı alıcılar sıkıştı.`, 'split']
    : sp >= 60 && ch > 0 ? [`Yüzde ${sp}'${ekI(sp)} short. Yükselişte satıcılar sıkıştı.`, `<b>%${sp}</b> short: yükselişte kaldıraçlı satıcılar sıkıştı.`, 'split']
    : [`Yüzde ${lp}'${ekI(lp)} long, yüzde ${sp}'${ekI(sp)} short.`, `<b>%${lp}</b> long · <b>%${sp}</b> short`, 'split'];
  TAG = ['PİYASA RÖNTGENİ', `${trDay(now)} · ${trTime(now)} · son 24 saat`];
  SOURCE = 'Kaynak: Gogili kaydı, Binance ve Bybit zorla kapanmaları. Gerçek toplam daha büyük olabilir.';
  LINES = [
    [`Yirmi dört saatte ${mil(L + S)} milyon dolar zorla kapandı.`, `24 saatte <b>${mil(L + S)} milyon $</b> zorla kapandı.`, 'hook'],
    split,
    ['Grafiğe yazdım: destek ve direnci çiz.', 'Grafiğe yazdım: <b>destek ve direnci çiz.</b>', 'ai'],
    ["Yeni videolar için Gogili'yi takip et.", '', 'end']];
  APP = { bars, tf: '1h', q: 'destek ve direnç seviyelerini çiz', need: 'levels' };
  CAP = [`Son 24 saatte ${mil(L + S)} milyon dolarlık pozisyon zorla kapandı. Piyasa röntgeni, ${trDay(now)}.`,
    `${split[0]} Bitcoin ${chW}. Rakamlar Gogili'nin kaydından.`,
    'Grafiğe Türkçe yaz, yapay zekâ çizsin: Gogili. İlk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
    'Sence bugün kim sıkıştı? Yorumlara yaz.', DISCLAIMER, '', '#keşfet #keşfetteyiz #fyp #viral #bitcoin'].join('\n');
} else throw new Error('ORNEK ders ya da rontgen olmalı');

/* ---------- 2) Gerçek Gogili ekranı + gerçek yapay zekâ ---------- */
async function appShots() {
  const { bars, tf, q, need } = APP, srv = await serve(rootDir), browser = await chromium.launch(), shots = {}; let geo = null;
  let aiJson = null;
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
    const page = await ctx.newPage(), H = { 'access-control-allow-origin': '*' }, step = tf === '1m' ? 60e3 : 3600e3;
    const appSrc = (await readFile(new URL('app.html', root), 'utf8')).replace("if (/[?&]test=1/.test(location.search)) window.__tfa",
      "if (/[?&]test=1/.test(location.search)) window.__geo = (hl) => { const r = base.getBoundingClientRect(), inView = i => { const x = xOf(i); return x >= 0 && x <= pw; };" +
      " const marks = []; for (const ir of indOut) { if (ir.err) continue; for (const i of ir.marks) if (inView(i)) marks.push({ x: r.left + xOf(i), y: r.top + yOf(bars[i].high) - 8, t: bars[i].time }); }" +
      " const lv = aio.filter(o => o.k === 'lv').map(o => ({ name: o.name, p: o.p, y: r.top + yOf(o.p), up: /Direnç/.test(o.name) }));" +
      " const zn = aio.filter(o => o.k === 'zn').map(o => ({ name: o.name, p1: o.p1, p2: o.p2, y1: r.top + yOf(o.p1), y2: r.top + yOf(o.p2) }));" +
      " const ln = aio.filter(o => o.k === 'ln' && o.a && o.b).map(o => { const ia = bars.findIndex(b => b.time === o.a.t), ib = bars.findIndex(b => b.time === o.b.t); return { name: o.name, ta: o.a.t, pa: o.a.p, tb: o.b.t, pb: o.b.p, xa: r.left + xOf(ia), ya: r.top + yOf(o.a.p), xb: r.left + xOf(ib), yb: r.top + yOf(o.b.p) }; });" +
      " let hi = null; if (hl) { let i = bars.findIndex(b => (b.time - 10800) * 1000 === hl); if (i < 0) i = bars.findIndex(b => b.time * 1000 === hl); if (i >= 0 && inView(i)) hi = { x: r.left + xOf(i), yH: r.top + yOf(bars[i].high), yL: r.top + yOf(bars[i].low), bw: view.bw }; }" +
      " const av = aio.filter(o => o.k === 'av').map(o => ({ name: o.name, t0: o.t0, v: avwapAt(bars.findIndex(b => b.time === o.t0)) })); return { canvas: { top: r.top, left: r.left, width: r.width, height: r.height }, pw, marks, lv, zn, ln, av, hi }; };\nif (/[?&]test=1/.test(location.search)) window.__tfa");
    if (!appSrc.includes('window.__geo')) throw new Error('app.html test satırı bulunamadı');
    await page.route(/\/app\.html(\?|$)/, r => r.fulfill({ headers: { 'content-type': 'text/html; charset=utf-8' }, body: appSrc }));
    await page.route(/\/vendor\/supabase-js[^/]*\.js$/, r => r.abort());
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, async route => {
      const u = route.request().url();
      if (/klines|kline/.test(u)) return route.fulfill({ headers: H, json: bars.map(b => [b[0], '' + b[1], '' + b[2], '' + b[3], '' + b[4], '' + b[5], b[0] + step - 1, '0', 10, '' + b[6], '0', '0']) });
      if (/openrouter\.ai\/api\/v1\/chat/.test(u)) {   // uygulamanın kendi isteği, gerçek anahtarla gerçek modele
        const req = route.request(), body = JSON.parse(req.postData() || '{}'); body.model = env('AI_MODEL_ORNEK', 'anthropic/claude-haiku-5.5');
        const r = await fetch(u, { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', 'X-Title': 'Gogili ornek' }, body: JSON.stringify(body) });
        const j = await r.json(); aiJson = j?.choices?.[0]?.message?.content ?? null; return route.fulfill({ headers: H, status: r.status, json: j });
      }
      if (/fonts\.(googleapis|gstatic)/.test(u)) return route.continue();
      if (/depth\?symbol=/.test(u)) return route.fulfill({ headers: H, json: { lastUpdateId: 1, bids: [], asks: [] } });
      return route.fulfill({ headers: H, json: [] });
    });
    await page.addInitScript(([tf]) => {
      window.WebSocket = class { constructor(u) { this.u = u; this.readyState = 1; setTimeout(() => this.onopen && this.onopen(), 10); } send() {} close() {} };
      if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init', '1');
        localStorage.setItem('tfaAIkey', 'sk-ornek'); localStorage.setItem('tfaOnb', '1');
        localStorage.setItem('aiS', JSON.stringify({ ex: 'binance', sym: 'BTCUSDT', tf, view: 'single', mode: 'sade', gh: false, oi: false, xr: false, cn: false, rg: false, hm: false, pr: false, dl: false, ht: false })); }
    }, [tf]);
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style');
      st.textContent = '#hint,#nowBtn{display:none!important}'; document.head.appendChild(st); }));
    await page.goto(srv.url + '/app.html?test=1');
    await page.waitForFunction(() => window.__tfa && window.__tfa.bars() > 300, null, { timeout: 30000 });
    await page.waitForTimeout(900);
    const shot = async id => { shots[id] = (await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'); };
    await shot('grafik');
    for (const f of [0.4, 1]) { await page.fill('#aiQ', q.slice(0, Math.round(q.length * f))); await shot('yaz' + Math.round(f * 100)); }
    let ok = false;
    for (let k = 0; k < 2 && !ok; k++) {
      if (k) { await page.fill('#aiQ', q); }
      await page.press('#aiQ', 'Enter');
      await page.waitForFunction(() => !document.querySelector('#aiOutIn .aiWait'), null, { timeout: 60000 }); await page.waitForTimeout(900);
      const st = await page.evaluate(() => ({ inds: window.__tfa.inds(), aio: window.__tfa.aio().map(o => ({ k: o.k, id: o.id, name: o.name })) }));
      console.log('Yapay zekâ cevabı:', aiJson); console.log('Uygulama durumu:', JSON.stringify(st));
      ok = need === 'ind' ? (st.inds.some(r => !r.err) || st.aio.length > 0) : need === 'av' ? st.aio.some(o => o.k === 'av') : need === 'count' ? st.inds.some(r => !r.err && r.marks === APP.expect) : need === 'marks' ? st.inds.some(r => !r.err && r.marks > 0) : need === 'poc' ? st.aio.some(o => o.id === 'poc') : need === 'trend' ? st.aio.some(o => o.k === 'ln') : st.aio.some(o => /^lv/.test(o.id || '') || /Destek|Direnç/.test(o.name || ''));
    }
    if (!ok) throw new Error('Yapay zekâ beklenen çizimi üretmedi; temsili çizim kullanılmayacak, durdum');
    await page.evaluate(() => { const o = document.querySelector('#aiOut'); if (o) o.hidden = true; }); await page.waitForTimeout(500);
    await shot('cizim');
    geo = await page.evaluate(hl => window.__geo(hl), APP.hl ?? 0);
    console.log('Ekran geometrisi:', JSON.stringify(geo));
  } finally { await browser.close(); await srv.close(); }
  return { shots, aiJson, geo };
}
const { shots, aiJson, geo } = await appShots();
if (TUR === 'profil') { const g = geo.lv.find(l => l.name === 'POC');
  if (!g || Math.abs(g.p - D.POC) > D.w) throw new Error('Uygulamanın POC değeri (' + (g && g.p) + ') hesapla tutmuyor (' + D.POC.toFixed(0) + '); ders üretilmedi'); }
if (TUR === 'avwap') { const g = (geo.av || [])[0];
  if (!g || Math.abs(g.v / D.AV - 1) > .003) throw new Error('Uygulamanın AVWAP değeri (' + (g && g.v) + ') hesapla tutmuyor (' + D.AV.toFixed(0) + '); ders üretilmedi'); }
for (const [k, v] of Object.entries(shots)) await writeFile(`${OUT}/app-${k}.jpg`, Buffer.from(v, 'base64'));

/* ---------- 3) Seslendirme ---------- */
const model = env('TTS_MODEL', 'elevenlabs/eleven-v4-turbo'), voice = env('TTS_VOICE', 'george');
const LL = LINES.map(([say, show, role]) => ({ id: role, say, show }));
let t = 0.05;
// tek bir kaydı yazıya döker (sesi dinleyebilen ilk uygun model); seçim için kullanılır
const sttModeller = async () => { const ml = (await getJson('https://openrouter.ai/api/v1/models')).data.filter(m => (m.architecture?.input_modalities ?? []).includes('audio')).map(m => m.id);
  return [...new Set([env('STT_MODEL'), ...ml.filter(id => /gemini.*flash/.test(id) && !/image|lite|preview/.test(id)), ...ml.filter(id => /gemini/.test(id))].filter(Boolean))].slice(0, 3); };
const sttYaz = async (buf, modeller) => { for (const model of modeller) { try {
  const j = await getJson('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, temperature: 0, messages: [{ role: 'user', content: [
      { type: 'text', text: 'Bu kısa Türkçe ses kaydında konuşulan sözleri kelimesi kelimesine yaz. Yalnızca duyduğun sözleri yaz, tahmin etme, düzeltme yapma.' },
      { type: 'input_audio', input_audio: { data: Buffer.from(buf).toString('base64'), format: 'mp3' } }] }] }) });
  const y = (j?.choices?.[0]?.message?.content ?? '').trim().replace(/\s+/g, ' '); if (y) return y; } catch {} } return ''; };
for (const L of LL) {
  L.f = `${OUT}/${L.id}.mp3`; let v = await tts(KEY, L.say, { model, voice }); if (!v.audio) v = await tts(KEY, L.say, { model, voice });
  if (!v.audio) throw new Error('Seslendirme üretilemedi: ' + v.why);
  // çatışma dersinde cevap cümlesi: birkaç okuma üretilir, anahtar kelimenin (ör. "düşüşteydi") en net duyulduğu okuma seçilir
  if (TUR === 'catisma' && L.id === 'comp') {
    const hedef = (L.say.match(/günlük (\S+ydi)/) || [])[1]?.toLocaleLowerCase('tr'), mods = await sttModeller().catch(() => []), takes = [v.audio];
    for (let k = 0; k < 4; k++) { const w = await tts(KEY, L.say, { model, voice }); if (w.audio) takes.push(w.audio); }
    const puan = []; for (const [k, au] of takes.entries()) { const ys = [await sttYaz(au, mods), await sttYaz(au, mods)];
      const harf = (L.say.match(/Cevap (\w)/) || [])[1]?.toLocaleLowerCase('tr'), p = ys.filter(y => { const w = y.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü ]/g, ' ').split(' ').filter(Boolean); return w.includes(hedef) && w[w.indexOf('cevap') + 1] === harf; }).length; puan.push(p); console.log(`CEVAP-OKUMA ${k + 1}: ${p}/2 · ${ys.join(' | ')}`); }
    const en = puan.indexOf(Math.max(...puan)); v = { audio: takes[en] }; console.log(`CEVAP-OKUMA seçilen: ${en + 1} (hedef "${hedef}")`);
  } await writeFile(L.f, v.audio); L.d = sec(L.f); L.at = t; t += L.d + 0.08 + (L.id === 'ai' ? (ORNEK === 'ders' ? 1.2 : 0.9) : 0);
}
const DUR = +(LL.at(-1).at + LL.at(-1).d + (TUR === 'kesme' || TUR === 'catisma' ? 0.2 : 0.6)).toFixed(2), FR = Math.ceil(DUR * PROMO.fps);
const T = Object.fromEntries(LL.map(L => [L.id, { at: +L.at.toFixed(2), d: +L.d.toFixed(2) }]));
console.log(`Örnek: ${ORNEK} · zaman çizelgesi:`, JSON.stringify(T), 'süre', DUR);
const music = `${OUT}/muzik.wav`, voiceWav = `${OUT}/ses.wav`, sfx = `${OUT}/efekt.wav`, audio = `${OUT}/ses-izi.wav`;
execFileSync('ffmpeg', audioArgs(Math.ceil(DUR), null, music, { music: 0.09 }));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...LL.flatMap(L => ['-i', L.f]), '-filter_complex',
  LL.map((L, i) => `[${i}]adelay=${Math.round(L.at * 1000)}:all=1[a${i}]`).join(';') + ';' + LL.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${LL.length}:normalize=0,apad,atrim=0:${DUR}`, '-ac', '2', '-ar', '44100', voiceWav]);
const S_ = k => T[k].at, bt = (a, b) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`;
const tick = a => `0.22*sin(2*PI*1900*t)*${bt(a, a + .03)}*exp(-60*(t-${a.toFixed(2)}))`;
const ding = a => `0.28*(sin(2*PI*1318*t)+0.6*sin(2*PI*1760*t))*${bt(a, a + 1)}*exp(-4.5*(t-${a.toFixed(2)}))`;
const typing = (a, b) => `0.14*(2*random(1)-1)*${bt(a, b)}*lt(mod(t,0.085),0.012)`;
const ticks = [...Array(14)].map((_, i) => tick(0.05 + i * T.hook.d / 14));
const SFX = TUR === 'catisma' ? catismaSfx(catismaPlan(T, D), T) : TUR === 'kesme' ? sayacSfx(sayacPlan(T, D), T) : [...ticks, typing(S_('ai') + .1, S_('ai') + T.ai.d * .5), ding(S_('ai') + T.ai.d * .58), ding(S_('end') + .05)].join('+');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `aevalsrc='${SFX}':s=44100:d=${DUR}`, '-ac', '2', sfx]);
if (TUR === 'kesme') for (const [ad, f] of [['ses', voiceWav], ['efekt', sfx], ['muzik', music]]) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'volumedetect', '-f', 'null', '-']).stderr.toString();
  console.log('SEVIYE', ad, (r.match(/mean_volume: [-\d.]+ dB/) || [''])[0], (r.match(/max_volume: [-\d.]+ dB/) || [''])[0]);
}
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', music, '-i', voiceWav, '-i', sfx, '-filter_complex', '[0][1][2]amix=inputs=3:normalize=0,alimiter=limit=0.95,atrim=0:' + DUR, '-ac', '2', audio]);

/* ---------- 4) Sahne ---------- */
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
const img = k => `data:image/jpeg;base64,${shots[k]}`;
const X0 = 110, X1 = 970, N_AV = 1000;
let VIS = '', SCRIPT = '';
if (TUR === 'likidasyon') {
  // saniye saniye gerçek kapanmalar (çubuk) ve BTC kapanma fiyatı (nokta)
  const sv = D.V.saniye.filter(x => x[0] >= '13:33:19' && x[0] <= '13:33:42'), n = sv.length, maxU = Math.max(...sv.map(s => s[1])), PX = sv.filter(s => s[2]).map(s => s[2]);
  const pHi = 49720, pLo = 49100, Y0 = 780, Y1 = 1290, bw = (X1 - X0) / n;
  const bx = i => X0 + i * bw + bw * .12, by = u => Y1 - (u / maxU) * (Y1 - Y0 - 60), py = p => Y0 + 20 + (pHi - p) / (pHi - pLo) * (Y1 - Y0 - 120);
  let cum = 0; const cumArr = sv.map(s => (cum += s[1]));
  const bars = sv.map((s, i) => `<rect class="sb" data-i="${i}" x="${bx(i).toFixed(1)}" width="${(bw * .76).toFixed(1)}" y="${by(s[1]).toFixed(1)}" height="${(Y1 - by(s[1])).toFixed(1)}" rx="5" fill="#F0475A"/>`).join('');
  const pts = sv.map((s, i) => s[2] ? [bx(i) + bw * .38, py(s[2]), i] : null).filter(Boolean);
  const pline = `<path id="pl" d="${pts.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" pathLength="1" fill="none" stroke="#22D3EE" stroke-width="7" stroke-linejoin="round"/>` +
    pts.map(p => `<circle class="pd" data-i="${p[2]}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="9" fill="#22D3EE"/>`).join('');
  const axis = [49700, 49500, 49300, 49100].map(p => `<text x="${X1 + 8}" y="${py(p) + 10}" class="ax">${p.toLocaleString('tr-TR')}</text><line x1="${X0}" x2="${X1}" y1="${py(p)}" y2="${py(p)}" stroke="#ffffff14" stroke-width="2"/>`).join('');
  const sLbl = [1, 6, 11, 16, 21].map(i => `<text x="${bx(i) + bw * .38}" y="${Y1 + 42}" text-anchor="middle" class="ax">${sv[i][0].slice(3)}</text>`).join('');
  // temsili kademeler
  const lv = [['50x', 760], ['20x', 930], ['10x', 1100]];
  const casc = `<g id="casc" opacity="0"><text x="540" y="640" text-anchor="middle" class="tmp">TEMSİLİ</text>
    ${lv.map(([k, y], i) => `<g class="lv" data-i="${i}"><line x1="170" x2="910" y1="${y}" y2="${y}" stroke="#F5B301" stroke-width="6" stroke-dasharray="22 14"/><text x="150" y="${y + 14}" text-anchor="end" class="lvk">${k}</text>
      <g class="boom" data-i="${i}" opacity="0"><circle cx="540" cy="${y}" r="70" fill="#F0475A33" stroke="#F0475A" stroke-width="6"/><text x="700" y="${y - 24}" class="sat">+ satış</text></g></g>`).join('')}
    <circle id="ball" cx="540" cy="690" r="30" fill="#22D3EE"/></g>`;
  VIS = `<g id="chart">${axis}${bars}${pline}${sLbl}
    <text x="${X0}" y="${Y0 - 30}" class="lg"><tspan fill="#F0475A">■</tspan> saniyede zorla kapanan long $ · <tspan fill="#22D3EE">●</tspan> BTC kapanma fiyatı</text></g>${casc}`;
  SCRIPT = `const BIGV=null,CUM=${JSON.stringify(cumArr)},N=${n},TOT=${D.V.pencere.usd},CLK=${JSON.stringify(sv.map(x => (+x[0].slice(0, 2) + 3) + x[0].slice(2)))};`;
} else if (TUR === 'zayifalim') {
  // son 41 mum: üstte fiyat (gerçek mumlar), altta CVD; önceki zirveler ve 13:50 mumu
  const W = 41, a0 = D.i - W + 1, B = D.bars.slice(a0), C = D.cvd.slice(a0), n = B.length, bw = (X1 - X0) / n, cx = k => X0 + k * bw + bw / 2;
  const pHi = Math.max(...B.map(b => b[2])), pLo = Math.min(...B.map(b => b[3])), PY0 = 660, PY1 = 1000, py = v => PY0 + (pHi - v) / (pHi - pLo) * (PY1 - PY0);
  const cHi = Math.max(...C), cLo = Math.min(...C), CY0 = 1120, CY1 = 1230, cy = v => CY0 + (cHi - v) / (cHi - cLo) * (CY1 - CY0);
  const dl = B.map(b => 2 * b[6] - b[5]), dMax = Math.max(...dl.map(Math.abs)), DZ = 1285, dh = v => v / dMax * 40;
  const cand = B.map((b, k) => { const up = b[4] >= b[1], col = up ? '#19C37D' : '#F0475A', top = py(Math.max(b[1], b[4])), h = Math.max(3, Math.abs(py(b[1]) - py(b[4])));
    return `<g class="sb" data-i="${k}"><line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${py(b[2]).toFixed(1)}" y2="${py(b[3]).toFixed(1)}" stroke="${col}" stroke-width="3"/><rect x="${(cx(k) - bw * .34).toFixed(1)}" y="${top.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"/></g>`; }).join('');
  const cpath = `<path id="zc" d="${C.map((v, k) => (k ? 'L' : 'M') + cx(k).toFixed(1) + ' ' + cy(v).toFixed(1)).join(' ')}" pathLength="1" fill="none" stroke="#22D3EE" stroke-width="7" stroke-linejoin="round"/>`;
  const dbars = dl.map((v, k) => `<rect class="zd" data-i="${k}" x="${(cx(k) - bw * .3).toFixed(1)}" y="${(v > 0 ? DZ - dh(v) : DZ).toFixed(1)}" width="${(bw * .6).toFixed(1)}" height="${Math.max(1, Math.abs(dh(v))).toFixed(1)}" fill="${v > 0 ? '#19C37D' : '#F0475A'}" opacity="0"/>`).join('');
  const kP = D.jP - a0, kC = D.jC - a0, kT = n - 1, xT = cx(kT);
  const pill = (x, y, w, txt, col) => `<rect x="${x}" y="${y}" width="${w}" height="64" rx="32" fill="${col}"/><text x="${x + w / 2}" y="${y + 45}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="36" fill="#0B0F14">${txt}</text>`;
  const cmp = `<g id="cmp" opacity="0">
    <line x1="${cx(kP)}" x2="${xT + 20}" y1="${py(D.hiP)}" y2="${py(D.hiP)}" stroke="#E6EDF3" stroke-width="4" stroke-dasharray="14 10"/>
    <circle cx="${cx(kP)}" cy="${py(D.hiP)}" r="12" fill="#E6EDF3"/><circle cx="${xT}" cy="${py(D.bars[D.i][4])}" r="14" fill="#19C37D"/>
    ${pill(xT - 300, py(D.bars[D.i][4]) - 100, 230, `+${D.dP} $`, '#19C37D')}
    <line x1="${cx(kC)}" x2="${xT + 20}" y1="${cy(D.hiC)}" y2="${cy(D.hiC)}" stroke="#E6EDF3" stroke-width="4" stroke-dasharray="14 10"/>
    <circle cx="${cx(kC)}" cy="${cy(D.hiC)}" r="12" fill="#E6EDF3"/><circle cx="${xT}" cy="${cy(C[kT])}" r="14" fill="#F0475A"/>
    ${pill(xT - 330, cy(C[kT]) - 20, 270, `−${D.dC} BTC`, '#F0475A')}</g>`;
  const tl = [0, 10, 20, 30, 40].map(k => `<text x="${cx(k)}" y="${PY1 + 40}" text-anchor="middle" class="ax">${trTime(B[k][0])}</text>`).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · 5 dakikalık mumlar</text>${cand}${tl}
    <text x="${X0}" y="${CY0 - 24}" class="lg"><tspan fill="#22D3EE">━</tspan> CVD · agresif alış − agresif satış (toplam)</text>${cpath}
    <line x1="${X0}" x2="${X1}" y1="${DZ}" y2="${DZ}" stroke="#ffffff22" stroke-width="2"/>${dbars}${cmp}</g>`;
  SCRIPT = `const BIGV=${JSON.stringify(Math.round(D.bars[D.i][4]).toLocaleString('tr-TR'))},CUM=[],N=${n},TOT=0,CLK=[];`;
} else if (TUR === 'sahte') {
  // 41 mum: kırılımdan önceki 28, kırılım, sonraki 12; kırılan zirve çizgisi, altta delta çubukları
  const W = 41, a0 = D.i - 28, B = D.bars.slice(a0, a0 + W), DL = D.dl.slice(a0, a0 + W), n = B.length, bw = (X1 - X0) / n, cx = k => X0 + k * bw + bw / 2;
  const pHi = Math.max(...B.map(b => b[2])), pLo = Math.min(...B.map(b => b[3])), PY0 = 660, PY1 = 1040, py = v => PY0 + (pHi - v) / (pHi - pLo) * (PY1 - PY0);
  const dMax = Math.max(...DL.map(Math.abs)), DZ = 1265, dh = v => v / dMax * 65;
  const kB = D.i - a0, kP = D.jP - a0, xB = cx(kB);
  const cand = B.map((b, k) => { const up = b[4] >= b[1], col = up ? '#19C37D' : '#F0475A', top = py(Math.max(b[1], b[4])), h = Math.max(3, Math.abs(py(b[1]) - py(b[4])));
    return `<g class="sb" data-i="${k}"><line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${py(b[2]).toFixed(1)}" y2="${py(b[3]).toFixed(1)}" stroke="${col}" stroke-width="3"/><rect x="${(cx(k) - bw * .34).toFixed(1)}" y="${top.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"/></g>`; }).join('');
  const dbars = DL.map((v, k) => `<rect class="zd" data-i="${k}" x="${(cx(k) - bw * .3).toFixed(1)}" y="${(v > 0 ? DZ - dh(v) : DZ).toFixed(1)}" width="${(bw * .6).toFixed(1)}" height="${Math.max(1, Math.abs(dh(v))).toFixed(1)}" fill="${v > 0 ? '#19C37D' : '#F0475A'}" opacity="0"/>`).join('');
  const pill = (x, y, w, txt, col) => `<rect x="${x}" y="${y}" width="${w}" height="64" rx="32" fill="${col}"/><text x="${x + w / 2}" y="${y + 45}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="34" fill="#0B0F14">${txt}</text>`;
  const lvlY = py(D.hiP), dY = DZ + dh(Math.abs(DL[kB])) + 14;
  const cmp = `<g id="cmp" opacity="0">
    <line x1="${cx(kP)}" x2="${X1}" y1="${lvlY}" y2="${lvlY}" stroke="#F5B301" stroke-width="5" stroke-dasharray="16 10"/>
    <text x="${X1}" y="${lvlY - 18}" text-anchor="end" font-family="JetBrains Mono" font-weight="800" font-size="30" fill="#F5B301">zirve ${Math.round(D.hiP).toLocaleString('tr-TR')}</text>
    <ellipse cx="${xB}" cy="${(py(B[kB][2]) + py(B[kB][3])) / 2}" rx="${bw * .9}" ry="${(py(B[kB][3]) - py(B[kB][2])) / 2 + 26}" fill="none" stroke="#F5B301" stroke-width="6"/>
    <line x1="${xB}" x2="${xB}" y1="${py(B[kB][3]) + 30}" y2="${DZ - 6}" stroke="#F0475A" stroke-width="4" stroke-dasharray="8 8"/>
    ${pill(Math.max(X0, xB - 340), DZ + 12, 300, `delta −${trN(D.dD)}`, '#F0475A')}
    ${pill(X1 - 290, py(D.lo) + 20, 290, `−${D.dF} $`, '#F0475A')}</g>`;
  const tl = [0, 10, 20, 30, 40].map(k => `<text x="${cx(k)}" y="${PY1 + 40}" text-anchor="middle" class="ax">${trTime(B[k][0])}</text>`).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · 5 dakikalık mumlar</text>${cand}${tl}
    <text x="${X0}" y="${DZ - 92}" class="lg"><tspan fill="#19C37D">■</tspan> alış ağır · <tspan fill="#F0475A">■</tspan> satış ağır · delta (BTC)</text>
    <line x1="${X0}" x2="${X1}" y1="${DZ}" y2="${DZ}" stroke="#ffffff22" stroke-width="2"/>${dbars}${cmp}</g>`;
  SCRIPT = `const BIGV=${JSON.stringify(Math.round(D.bars[D.i][4]).toLocaleString('tr-TR'))},CUM=[],N=${n},TOT=0,CLK=[];`;
} else if (TUR === 'fitil') {
  // 01:00-01:44 (TR) 1 dakikalık mumlar; altta dakika dakika zorla kapanan short (yeşil, yukarı) ve long (kırmızı, aşağı)
  const B = D.m1, LQ = D.V.dakika, n = B.length, bw = (X1 - X0) / n, cx = k => X0 + k * bw + bw / 2;
  const pHi = Math.max(...B.map(b => b[2])), pLo = Math.min(...B.map(b => b[3])), PY0 = 640, PY1 = 1020, py = v => PY0 + (pHi - v) / (pHi - pLo) * (PY1 - PY0);
  const lMax = Math.max(...LQ.map(r => Math.max(r[1], r[2]))), DZ = 1225, dh = u => u / lMax * 95;
  const cand = B.map((b, k) => { const col = b[4] >= b[1] ? '#19C37D' : '#F0475A', top = py(Math.max(b[1], b[4])), h = Math.max(3, Math.abs(py(b[1]) - py(b[4])));
    return `<g class="sb" data-i="${k}"><line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${py(b[2]).toFixed(1)}" y2="${py(b[3]).toFixed(1)}" stroke="${col}" stroke-width="3"/><rect x="${(cx(k) - bw * .34).toFixed(1)}" y="${top.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"/></g>`; }).join('');
  const dbars = LQ.map((r, k) => `<rect class="zd" data-i="${k}" x="${(cx(k) - bw * .32).toFixed(1)}" y="${(DZ - dh(r[1])).toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${Math.max(1, dh(r[1])).toFixed(1)}" fill="#19C37D" opacity="0"/>` +
    `<rect class="zd" data-i="${k}" x="${(cx(k) - bw * .32).toFixed(1)}" y="${DZ}" width="${(bw * .64).toFixed(1)}" height="${Math.max(1, dh(r[2])).toFixed(1)}" fill="#F0475A" opacity="0"/>`).join('');
  const k0 = 15, k1 = 29, kT = LQ.findIndex(r => r[0] === D.V.tepe.utc), xa = cx(k0) - bw / 2, xb = cx(k1) + bw / 2;
  const pill = (x, y, wd, txt, col) => `<rect x="${x}" y="${y}" width="${wd}" height="64" rx="32" fill="${col}"/><text x="${x + wd / 2}" y="${y + 45}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="34" fill="#0B0F14">${txt}</text>`;
  const top15 = py(D.b[2]), body15 = py(Math.max(D.b[1], D.b[4]));
  const cmp = `<g id="cmp" opacity="0">
    <rect x="${xa}" y="${top15 - 20}" width="${xb - xa}" height="${PY1 - top15 + 30}" rx="14" fill="#F5B30114" stroke="#F5B301" stroke-width="4" stroke-dasharray="14 10"/>
    <text x="${xa + 10}" y="${PY1 + 4}" font-family="Outfit" font-weight="800" font-size="28" fill="#F5B301">tek 15 dk mum</text>
    <line x1="${xb + 26}" x2="${xb + 26}" y1="${top15}" y2="${body15}" stroke="#F5B301" stroke-width="10" stroke-linecap="round"/>
    ${pill(Math.min(xb + 44, X1 - 220), top15 + (body15 - top15) / 2 - 32, 220, `${Math.round(D.up)} $`, '#F5B301')}
    ${pill(Math.max(X0, cx(kT) - 320), DZ - dh(LQ[kT][1]) - 80, 300, `${trN(LQ[kT][1] / 1e6)} mn $`, '#19C37D')}</g>`;
  const tl = [0, 15, 30, 44].map(k => `<text x="${cx(k)}" y="${PY1 + 44}" text-anchor="middle" class="ax">${trTime(B[k][0])}</text>`).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · 1 dakikalık mumlar</text>${cand}${tl}
    <text x="${X0}" y="${DZ - 120}" class="lg"><tspan fill="#19C37D">■</tspan> zorla kapanan short · <tspan fill="#F0475A">■</tspan> long (dakika)</text>
    <line x1="${X0}" x2="${X1}" y1="${DZ}" y2="${DZ}" stroke="#ffffff22" stroke-width="2"/>${dbars}${cmp}</g>`;
  SCRIPT = `const BIGV=${JSON.stringify(trN(D.V.tepe.short_usd / 1e6))},CUM=[],N=${n},TOT=0,CLK=[];`;
} else if (TUR === 'profil') {
  // solda 72 saatlik mum, sağda aynı fiyat ölçeğinde hacim profili (40 kademe), POC ve değer alanı
  const B = D.P, n = B.length, XC1 = 700, bw = (XC1 - X0) / n, cx = k => X0 + k * bw + bw / 2;
  const PY0 = 640, PY1 = 1280, py = v => PY0 + (D.hi - v) / (D.hi - D.lo) * (PY1 - PY0);
  const cand = B.map((b, k) => { const col = b[4] >= b[1] ? '#19C37D' : '#F0475A', top = py(Math.max(b[1], b[4])), h = Math.max(2, Math.abs(py(b[1]) - py(b[4])));
    return `<g class="sb" data-i="${k}"><line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${py(b[2]).toFixed(1)}" y2="${py(b[3]).toFixed(1)}" stroke="${col}" stroke-width="2"/><rect x="${(cx(k) - bw * .34).toFixed(1)}" y="${top.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"/></g>`; }).join('');
  const vMax = Math.max(...D.v), XV0 = 730, XV1 = 980, bh = (PY1 - PY0) / D.v.length;
  const vbars = D.v.map((x, j) => `<rect class="zd" data-i="${j}" x="${XV0}" y="${(PY1 - (j + 1) * bh + 1).toFixed(1)}" width="${(x / vMax * (XV1 - XV0)).toFixed(1)}" height="${(bh - 2).toFixed(1)}" rx="3" fill="${j === D.poc ? '#F5B301' : (j >= D.l && j <= D.h ? '#22D3EE' : '#22D3EE66')}" opacity="0"/>`).join('');
  const yP = py(D.POC), yA = py(D.va[1]), yB = py(D.va[0]);
  const pill = (x, y, wd, txt, col) => `<rect x="${x}" y="${y}" width="${wd}" height="64" rx="32" fill="${col}"/><text x="${x + wd / 2}" y="${y + 45}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="34" fill="#0B0F14">${txt}</text>`;
  const cmp = `<g id="cmp" opacity="0">
    <rect x="${X0}" y="${yA}" width="${XV1 - X0}" height="${yB - yA}" fill="#22D3EE14" stroke="#22D3EE88" stroke-width="3" stroke-dasharray="12 10"/>
    <line x1="${X0}" x2="${XV1}" y1="${yP}" y2="${yP}" stroke="#F5B301" stroke-width="5"/>
    ${pill(X0 + 10, yP - 80, 280, `POC ${Math.round(D.POC).toLocaleString('tr-TR')}`, '#F5B301')}
    <text x="${X0 + 10}" y="${yA - 14}" font-family="Outfit" font-weight="800" font-size="30" fill="#22D3EE">işlemlerin %70'i bu bantta</text></g>`;
  const tl = [0, 24, 48, 71].map(k => `<text x="${cx(k)}" y="${PY1 + 44}" text-anchor="middle" class="ax">${trDay(B[k][0])}</text>`).join('');
  const opt = [['A', D.va[0]], ['B', D.POC], ['C', D.va[1]]].map(([h, v], k) => { const x = X0 + k * ((X1 - X0) / 3) + 8, w = (X1 - X0) / 3 - 16, ok = h === 'B';
    return `<g class="qh">${ok ? `<rect id="okc" x="${x.toFixed(1)}" y="452" width="${w.toFixed(1)}" height="96" rx="48" fill="#F5B301" opacity="0"/>` : ''}<rect x="${x.toFixed(1)}" y="452" width="${w.toFixed(1)}" height="96" rx="48" fill="none" stroke="#F5B301" stroke-width="4"/>
      <circle cx="${(x + 50).toFixed(1)}" cy="500" r="32" fill="#F5B301"/><text x="${(x + 50).toFixed(1)}" y="514" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="40" fill="#0B0F14">${h}</text>
      <text x="${(x + 96).toFixed(1)}" y="514" font-family="JetBrains Mono" font-weight="800" font-size="38" fill="#E6EDF3">${Math.round(v).toLocaleString('tr-TR')}</text></g>`; }).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · saatlik mumlar · sağda hacim profili</text>${opt}${cand}${tl}${vbars}${cmp}</g>`;
  SCRIPT = `const BIGV='?',CUM=[],N=${n},TOT=0,CLK=[];`;
} else if (TUR === 'avwap') {
  // dipten bugüne 4 saatlik mumlar; AVWAP çizgisi açıklamada soldan sağa çizilir; şıklar ilk kareden, doğrusu karşılaştırmada yanar
  const B = D.bars.slice(D.i0), n = B.length, bw = (X1 - X0) / n, cx = k => X0 + k * bw + bw / 2;
  const pHi = Math.max(...B.map(b => b[2]), ...D.sirali), pLo = Math.min(...B.map(b => b[3]), ...D.sirali), PY0 = 700, PY1 = 1270, py = v => PY0 + (pHi - v) / (pHi - pLo) * (PY1 - PY0);
  const cand = B.map((b, k) => { const col = b[4] >= b[1] ? '#19C37D' : '#F0475A', top = py(Math.max(b[1], b[4])), h = Math.max(2, Math.abs(py(b[1]) - py(b[4])));
    return `<g class="sb" data-i="${k}"><line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${py(b[2]).toFixed(1)}" y2="${py(b[3]).toFixed(1)}" stroke="${col}" stroke-width="2"/><rect x="${(cx(k) - bw * .34).toFixed(1)}" y="${top.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"/></g>`; }).join('');
  const avl = D.run.slice(1).map((v, k) => `<line class="zd" data-i="${Math.round(k / (n - 1) * (N_AV - 1))}" x1="${cx(k).toFixed(1)}" y1="${py(D.run[k]).toFixed(1)}" x2="${cx(k + 1).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="#22D3EE" stroke-width="7" stroke-linecap="round" opacity="0"/>`).join('');
  const yA = py(D.AV), xE = cx(n - 1);
  const cmp = `<g id="cmp" opacity="0"><line x1="${X0}" x2="${X1}" y1="${yA.toFixed(1)}" y2="${yA.toFixed(1)}" stroke="#22D3EE" stroke-width="3" stroke-dasharray="12 10"/>
    <rect x="${(xE - 330).toFixed(1)}" y="${(yA + (D.fark >= 0 ? 20 : -84)).toFixed(1)}" width="320" height="64" rx="32" fill="#22D3EE"/>
    <text x="${(xE - 170).toFixed(1)}" y="${(yA + (D.fark >= 0 ? 64 : -40)).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="34" fill="#0B0F14">AVWAP ${Math.round(D.AV).toLocaleString('tr-TR')}</text></g>`;
  const opt = D.sirali.map((v, k) => { const h = 'ABC'[k], x = X0 + k * ((X1 - X0) / 3) + 8, w = (X1 - X0) / 3 - 16, ok = h === D.HARF;
    return `<g class="qh">${ok ? `<rect id="okc" x="${x.toFixed(1)}" y="452" width="${w.toFixed(1)}" height="96" rx="48" fill="#F5B301" opacity="0"/>` : ''}<rect x="${x.toFixed(1)}" y="452" width="${w.toFixed(1)}" height="96" rx="48" fill="none" stroke="#F5B301" stroke-width="4"/>
      <circle cx="${(x + 50).toFixed(1)}" cy="500" r="32" fill="#F5B301"/><text x="${(x + 50).toFixed(1)}" y="514" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="40" fill="#0B0F14">${h}</text>
      <text x="${(x + 96).toFixed(1)}" y="514" font-family="JetBrains Mono" font-weight="800" font-size="38" fill="#E6EDF3">${Math.round(v).toLocaleString('tr-TR')}</text></g>`; }).join('');
  const tl = [0, Math.round(n / 3), Math.round(2 * n / 3), n - 1].map(k => `<text x="${cx(k)}" y="${PY1 + 44}" text-anchor="middle" class="ax">${trDay(B[k][0])}</text>`).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · 4 saatlik mumlar · 5 Aralık dibinden bugüne</text>${opt}${cand}${tl}${avl}${cmp}</g>`;
  SCRIPT = `const BIGV='?',CUM=[],N=${n},TOT=0,CLK=[];`;
} else if (TUR === 'yil') {
  // yılın günlük kapanış çizgisi soldan sağa çizilir; seçenekler ilk saniyeden ekranda; yapay zekânın işaretleri gösterilmez
  const B = D.bars, n = B.length, cx = k => X0 + (k + .5) * (X1 - X0) / n;
  const pHi = Math.max(...B.map(b => b[2])), pLo = Math.min(...B.map(b => b[3])), PY0 = 760, PY1 = 1250, py = v => PY0 + (pHi - v) / (pHi - pLo) * (PY1 - PY0);
  const d = B.map((b, k) => (k ? 'L' : 'M') + cx(k).toFixed(1) + ' ' + py(b[4]).toFixed(1)).join(' ');
  const ay = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const tl = ay.map((m, i) => { const k = B.findIndex(b => new Date(b[0]).getUTCMonth() === i); return k < 0 ? '' : `<line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${PY0 - 10}" y2="${PY1}" stroke="#8B98A922" stroke-width="2"/><text x="${(cx(k) + 4).toFixed(1)}" y="${PY1 + 42}" class="ax">${m}</text>`; }).join('');
  const yl = (v, lab) => `<line x1="${X0}" x2="${X1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="#8B98A933" stroke-width="2" stroke-dasharray="8 10"/><text x="${X1}" y="${(py(v) - 10).toFixed(1)}" text-anchor="end" class="ax">${lab}</text>`;
  const grid = [100e3, 80e3, 60e3, 40e3].filter(v => v <= pHi * 1.01 && v >= pLo * .99).map(v => yl(v, (v / 1000) + ' bin $')).join('');
  const chips = [['A', '3 gün'], ['B', '5 gün'], ['C', '8 gün']].map(([h, t], k) => { const x = X0 + k * ((X1 - X0) / 3) + 10, w = (X1 - X0) / 3 - 20;
    return `<g class="qh"><rect x="${x.toFixed(1)}" y="560" width="${w.toFixed(1)}" height="110" rx="55" fill="#121A24" stroke="#F5B301" stroke-width="4"/>
      <circle cx="${(x + 58).toFixed(1)}" cy="615" r="38" fill="#F5B301"/><text x="${(x + 58).toFixed(1)}" y="631" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="46" fill="#0B0F14">${h}</text>
      <text x="${(x + 112).toFixed(1)}" y="632" font-family="Outfit" font-weight="800" font-size="48" fill="#E6EDF3">${t}</text></g>`; }).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · 2026 · günlük kapanış</text>${grid}${tl}
    <path id="yl" d="${d}" pathLength="1" fill="none" stroke="#F5B301" stroke-width="5" stroke-linejoin="round"/>${chips}</g>`;
  SCRIPT = `const BIGV='2026',CUM=[],N=1,TOT=0,CLK=[];`;
} else if (TUR === 'kesme' || TUR === 'catisma') {
  VIS = ''; SCRIPT = '';
} else if (TUR === 'mum') {
  // iki haftanın saatlik mumları soldan sağa çizilir; seçenekler ilk saniyeden ekranda; yapay zekânın işaretleri gösterilmez
  const B = D.bars, n = B.length, bw = (X1 - X0) / n, cx = k => X0 + (k + .5) * bw;
  const pHi = Math.max(...B.map(b => b[2])), pLo = Math.min(...B.map(b => b[3])), PY0 = 760, PY1 = 1250, py = v => PY0 + (pHi - v) / (pHi - pLo) * (PY1 - PY0);
  const cand = B.map((b, k) => { const col = b[4] >= b[1] ? '#19C37D' : '#F0475A', top = py(Math.max(b[1], b[4])), h = Math.max(2, Math.abs(py(b[1]) - py(b[4])));
    return `<g class="sb" data-i="${k}"><line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${py(b[2]).toFixed(1)}" y2="${py(b[3]).toFixed(1)}" stroke="${col}" stroke-width="1.4"/><rect x="${(cx(k) - bw * .4).toFixed(2)}" y="${top.toFixed(1)}" width="${(bw * .8).toFixed(2)}" height="${h.toFixed(1)}" fill="${col}"/></g>`; }).join('');
  const st = pHi - pLo > 6000 ? 2000 : 1000, grid = []; for (let v = Math.ceil(pLo / st) * st; v <= pHi; v += st) grid.push(`<line x1="${X0}" x2="${X1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="#8B98A933" stroke-width="2" stroke-dasharray="8 10"/><text x="${X1}" y="${(py(v) - 10).toFixed(1)}" text-anchor="end" class="ax">${(v / 1000).toLocaleString('tr-TR')} bin $</text>`);
  const tl = [0, 112, 224, n - 24].map(k => `<text x="${cx(k).toFixed(1)}" y="${PY1 + 44}" text-anchor="middle" class="ax">${trDay(B[k][0])}</text>`).join('');
  const chips = D.opts.map((v, k) => { const h = 'ABC'[k], x = X0 + k * ((X1 - X0) / 3) + 10, w = (X1 - X0) / 3 - 20;
    return `<g class="qh"><rect x="${x.toFixed(1)}" y="560" width="${w.toFixed(1)}" height="110" rx="55" fill="#121A24" stroke="#F5B301" stroke-width="4"/>
      <circle cx="${(x + 58).toFixed(1)}" cy="615" r="38" fill="#F5B301"/><text x="${(x + 58).toFixed(1)}" y="631" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="46" fill="#0B0F14">${h}</text>
      <text x="${(x + 112).toFixed(1)}" y="632" font-family="Outfit" font-weight="800" font-size="48" fill="#E6EDF3">${v} kez</text></g>`; }).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · son iki hafta · saatlik mumlar</text>${grid.join('')}${tl}${cand}${chips}</g>`;
  SCRIPT = `const BIGV='?',CUM=[],N=${n},TOT=0,CLK=[];`;
} else if (TUR === 'cizgi') {
  // 72 saatlik gerçek mumlar büyük, geri sayım boyunca çizilir
  const B = D.bars.slice(-72), n = B.length, bw = (X1 - X0) / n, cx = k => X0 + k * bw + bw / 2;
  const pHi = Math.max(...B.map(b => b[2])), pLo = Math.min(...B.map(b => b[3])), PY0 = 680, PY1 = 1260, py = v => PY0 + (pHi - v) / (pHi - pLo) * (PY1 - PY0);
  const cand = B.map((b, k) => { const col = b[4] >= b[1] ? '#19C37D' : '#F0475A', top = py(Math.max(b[1], b[4])), h = Math.max(2, Math.abs(py(b[1]) - py(b[4])));
    return `<g class="sb" data-i="${k}"><line x1="${cx(k).toFixed(1)}" x2="${cx(k).toFixed(1)}" y1="${py(b[2]).toFixed(1)}" y2="${py(b[3]).toFixed(1)}" stroke="${col}" stroke-width="3"/><rect x="${(cx(k) - bw * .34).toFixed(1)}" y="${top.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"/></g>`; }).join('');
  const tl = [0, 24, 48, 71].map(k => `<text x="${cx(k)}" y="${PY1 + 44}" text-anchor="middle" class="ax">${trDay(B[k][0])}</text>`).join('');
  // doğru çizgi: uygulamadaki yapay zekânın çizdiği (fiyat-zaman uçlarından); iki yanlış aday aynı mumların gerçek diplerinden
  const ai = (geo.ln || [])[0]; if (!ai) throw new Error('Yapay zekânın çizgisi yok');
  const idxOf = t => { let i = B.findIndex(b => b[0] === t * 1000); if (i < 0) i = B.findIndex(b => b[0] === (t - 10800) * 1000); return i; };
  const ia = idxOf(ai.ta), ib = idxOf(ai.tb); if (ia < 0 || ib < 0 || ib <= ia) throw new Error('Çizginin uçları son 72 mumda değil: ' + JSON.stringify(ai));
  const lnAI = { i: ia, p: ai.pa, m: (ai.pb - ai.pa) / (ib - ia) };
  const piv = []; for (let k = 3; k < n - 3; k++) if (B.slice(k - 3, k + 4).every(b => b[3] >= B[k][3])) piv.push(k);
  const at = (l, k) => l.p + l.m * (k - l.i), endD = (l1, l2) => Math.abs(at(l1, n - 1) - at(l2, n - 1)) / at(l1, n - 1), midD = (l1, l2) => Math.abs(at(l1, (n - 1) / 2) - at(l2, (n - 1) / 2)) / at(l1, n - 1);
  const pairs = []; for (const x of piv) for (const y of piv) if (y - x >= 6 && B[y][3] > B[x][3]) pairs.push({ i: x, p: B[x][3], m: (B[y][3] - B[x][3]) / (y - x) });
  const far = l => endD(l, lnAI) > .008 && midD(l, lnAI) > .004;
  // yanlış adaylar: gerçek dip çiftlerinden en dik ve en yatık olanı; yoksa yapay zekânın çizgisinden belirgin sapan iki çizgi
  let steep = pairs.filter(far).sort((a, b) => b.m - a.m)[0];
  if (!steep) steep = { i: ia, p: ai.pa, m: lnAI.m + at(lnAI, n - 1) * .025 / (n - 1 - ia) };
  let flat = pairs.filter(l => far(l) && endD(l, steep) > .008 && l.m < lnAI.m).sort((a, b) => a.m - b.m)[0];
  if (!flat) { const k0 = B.reduce((m, b, k) => b[3] < B[m][3] ? k : m, 0); flat = { i: k0, p: B[k0][3], m: lnAI.m * .35 }; }
  if (!far(steep) || !far(flat) || endD(steep, flat) < .006) throw new Error('Yanlış aday çizgiler yapay zekânınkinden ayrışmıyor');
  const lines = [{ l: lnAI, ok: true }, { l: steep }, { l: flat }].sort((a, b) => at(b.l, n - 1) - at(a.l, n - 1)).map((o, k) => ({ ...o, h: 'ABC'[k] }));
  CEVAP = lines.find(o => o.ok).h; console.log('CEVAP:', CEVAP, JSON.stringify(lines.map(o => ({ h: o.h, ok: !!o.ok, bas: trDay(B[o.l.i][0]) + ' ' + trTime(B[o.l.i][0]), p: Math.round(o.l.p), son: Math.round(at(o.l, n - 1)) }))));
  const COL = { A: '#22D3EE', B: '#F5B301', C: '#E879F9' };
  const cl3 = lines.map(o => { const x1 = cx(o.l.i), y1 = py(o.l.p), x2 = X1 - 6, y2 = py(at(o.l, (x2 - X0) / bw - .5)), c = COL[o.h];
    return `<g class="qa"><line class="ql" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" pathLength="1" stroke="${c}" stroke-width="7" stroke-linecap="round"/>
      <g class="qh"><circle cx="${(x2 - 36).toFixed(1)}" cy="${(y2 - 46).toFixed(1)}" r="34" fill="${c}"/><text x="${(x2 - 36).toFixed(1)}" y="${(y2 - 32).toFixed(1)}" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="42" fill="#0B0F14">${o.h}</text></g></g>`; }).join('');
  VIS = `<g id="chart"><text x="${X0}" y="${PY0 - 30}" class="lg">BTC · saatlik mumlar · 24-27 Aralık</text>${cand}${tl}${cl3}</g>`;
  SCRIPT = `const BIGV=null,CUM=[],N=${n},TOT=0,CLK=[];`;
} else {
  const ser = D.ser, n = ser.length, mx = Math.max(...ser.map(s => s[1][0] + s[1][1])), Y0 = 800, Y1 = 1220, bw = (X1 - X0) / n;
  let cum = 0; const cumArr = ser.map(s => (cum += s[1][0] + s[1][1]));
  const bars = ser.map((s, i) => { const x = X0 + i * bw, hl = (s[1][0] / mx) * (Y1 - Y0), hs = (s[1][1] / mx) * (Y1 - Y0);
    return `<g class="sb" data-i="${i}"><rect x="${x.toFixed(1)}" y="${(Y1 - hl).toFixed(1)}" width="${(bw * .8).toFixed(1)}" height="${hl.toFixed(1)}" fill="#F0475A"/><rect x="${x.toFixed(1)}" y="${(Y1 - hl - hs).toFixed(1)}" width="${(bw * .8).toFixed(1)}" height="${hs.toFixed(1)}" fill="#19C37D"/></g>`; }).join('');
  const hrs = [0, 6, 12, 18].map(h => { const i = Math.round(n * h / 24); return i < n ? `<text x="${X0 + i * bw}" y="${Y1 + 42}" class="ax">${trTime(ser[i][0] * 1000)}</text>` : ''; }).join('');
  const b24 = D.bars.slice(-25), pmx = Math.max(...b24.map(b => b[2])), pmn = Math.min(...b24.map(b => b[3])), SY0 = 560, SY1 = 980;
  const sp = b24.map((b, i) => [X0 + i * (X1 - X0) / 24, SY0 + (pmx - b[4]) / (pmx - pmn) * (SY1 - SY0)]);
  const spark = `<g id="spark" opacity="0"><path id="spl" d="${sp.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" pathLength="1" fill="none" stroke="${D.ch < 0 ? '#F0475A' : '#19C37D'}" stroke-width="8" stroke-linejoin="round"/>
    <text x="${X0}" y="${SY0 - 50}" class="lg">BTC · son 24 saat · saatlik kapanış</text>
    <text x="${X1}" y="${SY0 - 50}" text-anchor="end" class="chip" fill="${D.ch < 0 ? '#F0475A' : '#19C37D'}">${D.ch < 0 ? '−' : '+'}%${trN(Math.abs(D.ch))}</text>
    <g id="bigc" opacity="0"><rect x="${X0}" y="${SY1 + 70}" width="${X1 - X0}" height="150" rx="28" fill="#121A24" stroke="#F5B30188" stroke-width="3"/>
     <text x="${X0 + 40}" y="${SY1 + 132}" class="lg">En büyük tek kapanma</text>
     <text x="${X0 + 40}" y="${SY1 + 190}" class="bigv">${trN(D.big[5] / 1e6)} milyon $ · ${D.big[2]} ${D.big[3]}</text></g></g>`;
  const split = `<g id="split" opacity="0"><rect x="${X0}" y="620" width="${X1 - X0}" height="70" rx="35" fill="#19C37D"/><rect id="lbar" x="${X0}" y="620" width="${(X1 - X0) * D.lp / 100}" height="70" rx="35" fill="#F0475A"/>
    <text x="540" y="560" text-anchor="middle" class="chip" fill="${D.ch < 0 ? '#F0475A' : '#19C37D'}">BTC 24 saatte ${D.ch < 0 ? '−' : '+'}%${trN(Math.abs(D.ch))}</text><text x="${X0 + 30}" y="670" class="spl">long %${D.lp}</text><text x="${X1 - 30}" y="670" text-anchor="end" class="spl">short %${D.sp}</text></g>`;
  VIS = `<g id="chart">${bars}${hrs}<text x="${X0}" y="${Y0 - 40}" class="lg"><tspan fill="#F0475A">■</tspan> long kapanma · <tspan fill="#19C37D">■</tspan> short kapanma · ${D.bucket} dk'lık dilimler</text></g>${split}`;
  SCRIPT = `const BIGV=null,CUM=${JSON.stringify(cumArr)},N=${n},TOT=${D.L + D.S},CLK=[];`;
}
// yakın plan: grafik tuvali 1000 px genişliğe büyür; işaretler uygulamanın kendi koordinatlarından, üstüne büyük işaret
const cv = geo.canvas, lys = [...geo.lv.map(l => l.y), ...(TUR === 'profil' ? (geo.zn || []).flatMap(z => [z.y1, z.y2]) : [])], fit = (ORNEK !== 'ders' || TUR === 'profil') && lys.length;
const MG = TUR === 'profil' ? 160 : 50, cropTop = fit ? Math.max(cv.top - 6, Math.min(...lys) - MG) : Math.max(0, cv.top - 6), span = fit ? Math.min(cv.top + cv.height + 6, Math.max(...lys) + MG) - cropTop : cv.height + 12;
const K = Math.min(1000 / 390, 1180 / span), ZW = Math.round(390 * K), ZH = Math.min(1180, Math.round(span * K)), ZL = Math.round((1000 - ZW) / 2);
const zx = x => (x * K).toFixed(1), zy = y => ((y - cropTop) * K).toFixed(1);
let OVL = '<svg style="position:absolute;left:0;top:' + (cropTop * K).toFixed(0) + 'px" width="' + ZW + '" height="' + ZH + '" viewBox="0 ' + (cropTop * K).toFixed(0) + ' ' + ZW + ' ' + ZH + '">';
if (TUR === 'cizgi') {
  // yapay zekânın çizdiği çizgi (uygulamanın kendi koordinatları) kalın ve parlak olarak üstten geçilir, sağ kenara kadar uzatılır
  for (const l of geo.ln || []) { const m = (l.yb - l.ya) / (l.xb - l.xa || 1), xe = cv.left + geo.pw, ye = l.ya + m * (xe - l.xa);
    OVL += `<g class="mk"><line x1="${zx(l.xa)}" y1="${(l.ya * K).toFixed(1)}" x2="${zx(xe)}" y2="${(ye * K).toFixed(1)}" stroke="#22D3EE" stroke-width="22" stroke-linecap="round" opacity=".25"/>
      <line x1="${zx(l.xa)}" y1="${(l.ya * K).toFixed(1)}" x2="${zx(xe)}" y2="${(ye * K).toFixed(1)}" stroke="#22D3EE" stroke-width="9" stroke-linecap="round"/>
      <rect x="${(xe * K - 420).toFixed(1)}" y="${(ye * K + 40).toFixed(1)}" width="390" height="60" rx="30" fill="#22D3EE"/>
      <text x="${(xe * K - 225).toFixed(1)}" y="${(ye * K + 81).toFixed(1)}" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="32" fill="#0B0F14">yapay zekânın çizgisi</text></g>`; }
} else if (TUR === 'profil') {
  for (const z of geo.zn || []) { const ya = Math.min(z.y1, z.y2) * K, yb = Math.max(z.y1, z.y2) * K;
    OVL += `<g class="mk"><rect x="0" y="${ya.toFixed(1)}" width="${ZW}" height="${(yb - ya).toFixed(1)}" fill="#F5B3010E" stroke="#F5B301" stroke-width="4" stroke-dasharray="14 10"/></g>`; }
  for (const l of geo.lv.filter(l => l.name === 'POC')) { const y = (l.y * K).toFixed(1);
    OVL += `<g class="mk"><line x1="0" x2="${ZW}" y1="${y}" y2="${y}" stroke="#F5B301" stroke-width="9"/><rect x="24" y="${(l.y * K - 30).toFixed(1)}" width="330" height="60" rx="30" fill="#F5B301"/>
      <text x="189" y="${(l.y * K + 12).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="34" fill="#0B0F14">POC ${Math.round(l.p).toLocaleString('tr-TR')}</text></g>`; }
} else if (TUR === 'avwap') {
  // VWAP çizgisini uygulama kendisi çiziyor; üstüne işaret konmaz
} else if (ORNEK === 'ders') {
  for (const m of geo.marks) OVL += `<g class="mk"><path d="M${zx(m.x)} ${(m.y * K).toFixed(1)} l-22 -34 h44 z" fill="#F5B301" stroke="#0B0F14" stroke-width="4"/></g>`;
  const m33 = geo.marks.find(m => (m.t - 10800) * 1000 === APP.hl) ?? geo.marks.find(m => m.t * 1000 === APP.hl);
  if (m33 && !geo.hi) geo.hi = { x: m33.x, yH: m33.y + 8, yL: m33.y + 8 + 90 };
  if (geo.hi) { const cx = geo.hi.x * K, cy = (geo.hi.yH + geo.hi.yL) / 2 * K, ry = Math.max(70, (geo.hi.yL - geo.hi.yH) / 2 * K + 40);
    OVL += `<g id="hiR"><ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="58" ry="${ry.toFixed(1)}" fill="none" stroke="#F5B301" stroke-width="8"/>
      <rect x="${(cx - 330).toFixed(1)}" y="${(cy + ry + 18).toFixed(1)}" width="300" height="104" rx="22" fill="#F5B301"/>
      <text x="${(cx - 180).toFixed(1)}" y="${(cy + ry + 62).toFixed(1)}" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="36" fill="#0B0F14">${APP.hlLabel[0]}</text>
      <text x="${(cx - 180).toFixed(1)}" y="${(cy + ry + 102).toFixed(1)}" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="30" fill="#0B0F14">${APP.hlLabel[1]}</text></g>`; }
} else {
  for (const l of geo.lv) { const y = (l.y * K).toFixed(1), c = l.up ? '#F0475A' : '#19C37D';
    OVL += `<g class="mk"><line x1="0" x2="${ZW}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="9"/><rect x="24" y="${(l.y * K - 30).toFixed(1)}" width="250" height="60" rx="30" fill="${c}"/>
      <text x="149" y="${(l.y * K + 12).toFixed(1)}" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="34" fill="#0B0F14">${l.name}</text>
      <text x="${ZW - 150}" y="${(l.y * K - 16).toFixed(1)}" text-anchor="end" font-family="JetBrains Mono" font-weight="800" font-size="34" fill="${c}">${Math.round(l.p).toLocaleString('tr-TR')}</text></g>`; }
}
OVL += '</svg>';
if (TUR === 'yil' || TUR === 'avwap' || TUR === 'mum' || TUR === 'kesme' || TUR === 'catisma' ? false : TUR === 'cizgi' ? !(geo.ln || []).length : TUR === 'profil' ? !geo.lv.some(l => l.name === 'POC') : ORNEK === 'ders' ? !geo.marks.length || !geo.hi : !geo.lv.length) throw new Error('Ekranda işaret konumu bulunamadı: ' + JSON.stringify(geo).slice(0, 300));
let FX = '';
if (TUR === 'yil') {
  // havai fişek: her patlama 26 parçacık; üst bantta (şıkların ve grafiğin üstünde kalır), son kartta tüm ekranda
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, CL = ['#F5B301', '#22D3EE', '#19C37D', '#E879F9', '#FFFFFF'];
  const top = [[.05, 230, 150], [.75, 860, 190], [1.5, 520, 120], [2.4, 170, 260], [3.3, 900, 140], [s => s.ask + .15, 280, 160], [s => s.ask + 1.1, 820, 200]];
  const fin = [[s => s.end + .05, 540, 420], [s => s.end + .5, 220, 700], [s => s.end + .9, 860, 560], [s => s.end + 1.4, 380, 1450], [s => s.end + 1.9, 760, 1350], [s => s.end + 2.5, 540, 380]];
  const st = { ask: T.ask.at, end: T.end.at };
  const burst = ([tt, x, y], big) => { const t0 = typeof tt === 'function' ? tt(st) : tt, c = CL[Math.floor(rnd() * CL.length)], R = big ? 260 : 230;
    return `<g class="bu" data-t="${t0.toFixed(2)}" data-x="${x}" data-y="${y}" data-r="${R}">` + [...Array(26)].map((_, k) => `<circle r="${(big ? 7 : 6) + rnd() * 3}" fill="${k % 5 ? c : '#FFFFFF'}" data-a="${(k / 26 * 6.283 + rnd() * .2).toFixed(3)}" data-v="${(.7 + rnd() * .3).toFixed(2)}" opacity="0"/>`).join('') + '</g>'; };
  const conf = [...Array(46)].map(() => `<rect class="cf" width="${10 + rnd() * 8}" height="${16 + rnd() * 12}" rx="3" fill="${CL[Math.floor(rnd() * 4)]}" data-x="${(rnd() * 1080).toFixed(0)}" data-v="${(380 + rnd() * 420).toFixed(0)}" data-d="${(rnd() * 1.2).toFixed(2)}" data-w="${(rnd() * 6.28).toFixed(2)}" opacity="0"/>`).join('');
  FX = `<svg id="fx" viewBox="0 0 1080 1920" width="1080" height="1920">${top.map(b => burst(b, false)).join('')}${fin.map(b => burst(b, true)).join('')}${conf}</svg>`;
}
const BIGNUM = TUR === 'likidasyon' ? ['milyon $', '20 saniyede zorla kapanan long pozisyon'] : TUR === 'zayifalim' ? ['$ · BTC yeni zirve', '26 Aralık · 13:50 · 5 dakikalık mum'] : TUR === 'sahte' ? ['$ · BTC 50.000\'i geçti', '27 Aralık · 17:35 · 5 dakikalık mum'] : TUR === 'fitil' ? ['milyon $', '1 dakikada zorla kapanan short · 23 Aralık 01:23'] : TUR === 'profil' || TUR === 'avwap' ? ['', ''] : TUR === 'cizgi' ? ['hangisi doğru?', ''] : TUR === 'yil' ? ['Bitcoin\'in yılı', '1 Ocak – 29 Aralık'] : TUR === 'mum' ? ['kez', 'son iki hafta · BTC saatlik mum'] : ['milyon $', '24 saatte zorla kapanan pozisyon'];
const MARK = (await readFile(new URL('icons/gogili-mark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
const html = TUR === 'catisma' ? catismaHtml({ D, T, P: catismaPlan(T, D), appImg: img('cizim'), wordmark, mark: MARK, DISCLAIMER }) : TUR === 'kesme' ? sayacHtml({ D, T, P: sayacPlan(T, D), appImg: img('yaz100'), wordmark, mark: (await readFile(new URL('icons/gogili-mark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, ''), DISCLAIMER }) : `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800;900&family=Inter:wght@400;600&family=JetBrains+Mono:wght@600;800&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;background:#0B0F14;position:relative;font-family:Outfit,Inter,sans-serif;color:#E6EDF3}
#bg{position:absolute;inset:0;background:radial-gradient(1200px 900px at 50% 30%,#132033,#0B0F14 70%)}
svg{position:absolute;inset:0}
.ax{font:600 26px 'JetBrains Mono';fill:#8B98A9}.lg{font:600 30px Inter;fill:#8B98A9}.tmp{font:800 34px Outfit;fill:#F5B301;letter-spacing:8px}
.lvk{font:800 44px 'JetBrains Mono';fill:#F5B301}.sat{font:800 40px Outfit;fill:#F0475A}.chip{font:800 54px 'JetBrains Mono'}.bigv{font:800 46px 'JetBrains Mono';fill:#E6EDF3}.spl{font:800 34px Outfit;fill:#0B0F14}
#tag{position:absolute;left:60px;top:90px;right:60px}#tag .a{font:800 34px Outfit;letter-spacing:4px;background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;color:transparent}
#tag .b{font:600 30px Inter;color:#8B98A9;margin-top:8px}
#big{position:absolute;left:0;right:0;top:220px;text-align:center}
#big .v{font:800 200px 'JetBrains Mono';letter-spacing:-6px;line-height:1;color:#F0475A;text-shadow:0 0 60px #F0475A55}
#big .clk{font:800 56px 'JetBrains Mono';color:#22D3EE;margin-top:14px}#big .u{font:800 64px Outfit;margin-top:6px}#big .s{font:600 36px Inter;color:#8B98A9;margin-top:10px}
#sub{position:absolute;left:70px;right:70px;bottom:430px;text-align:center;font:700 62px/1.18 Outfit;text-shadow:0 4px 18px #000}
#sub b{color:#F5B301;font-weight:800}
#src{position:absolute;left:60px;right:60px;bottom:330px;text-align:center;font:500 24px Inter;color:#8B98A9}
#app{position:absolute;left:110px;top:230px;width:860px;height:1240px;border-radius:56px;overflow:hidden;border:6px solid #22D3EE55;box-shadow:0 30px 90px #000a;opacity:0;background:#0B0F14}
#app img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;opacity:0}
#zoom{position:absolute;left:40px;right:40px;top:200px;height:${ZH}px;border-radius:44px;overflow:hidden;border:6px solid #22D3EE88;box-shadow:0 30px 90px #000a;opacity:0;background:#0B0F14}
#zin{position:absolute;left:0;top:0;width:${ZW}px;transform-origin:0 0}#zin img{position:absolute;left:0;top:0;width:${ZW}px;opacity:1}
#zoom .lab,#app .lab{position:absolute;left:24px;top:24px;font:800 30px Outfit;background:#0B0F14cc;padding:10px 20px;border-radius:20px;color:#19C37D;z-index:3}
#take{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 80px;text-align:center;font:800 92px/1.12 Outfit;opacity:0;background:#0B0F14ee}
#take b{background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;color:transparent}
#end{position:absolute;inset:0;background:#0B0F14;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:46px;opacity:0}
#end .wm svg{position:static;width:600px;height:auto}#end .nx{font:700 56px Outfit;text-align:center}#end .nx b{color:#F5B301}#end .d{font:500 34px Inter;color:#8B98A9}
#yr{position:relative;width:520px;height:190px;perspective:900px}#yr span{position:absolute;inset:0;text-align:center;font:900 180px/190px 'JetBrains Mono';color:#F5B301;text-shadow:0 0 70px #F5B30199;backface-visibility:hidden}
#fx{position:absolute;inset:0;pointer-events:none}
#end .f{font:800 60px Outfit;padding:22px 60px;border-radius:60px;background:linear-gradient(90deg,#22D3EE,#19C37D);color:#0B0F14}
</style></head><body><div id="bg"></div>
<div id="tag"><div class="a">${TAG[0]}</div><div class="b">${TAG[1]}</div></div>
<svg viewBox="0 0 1080 1920" width="1080" height="1920" id="vis">${VIS}</svg>
<div id="big"><div class="v" id="bv"${TUR === 'yil' || TUR === 'mum' ? ' style="color:#F5B301;text-shadow:0 0 70px #F5B30188"' : ''}>0</div><div class="u">${BIGNUM[0]}</div><div class="s">${BIGNUM[1]}</div>${TUR === 'likidasyon' ? '<div id="clk" class="clk"></div>' : ''}</div>
<div id="app"><div class="lab">Gogili · gerçek ekran</div><img id="i0" src="${img('grafik')}"><img id="i1" src="${img('yaz40')}"><img id="i2" src="${img('yaz100')}"></div>
<div id="zoom"><div class="lab">Gogili · yapay zekânın çizimi</div><div id="zin" style="top:-${(cropTop * K).toFixed(0)}px;left:${ZL}px"><img id="i3" src="${img('cizim')}">${OVL}</div></div>
<div id="take"><div>${ORNEK === 'ders' ? 'Düşüş, kaldıraca çarptıkça <b>kendini büyütür.</b>' : ''}</div></div>
<div id="sub"></div><div id="src">${SOURCE}</div>
<div id="end">${TUR === 'yil' ? '<div id="yr"><span id="y6">2026</span><span id="y7">2027</span></div>' : ''}<div class="wm">${wordmark}</div><div class="nx">${ORNEK === 'ders' && TUR !== 'cizgi' && TUR !== 'yil' && TUR !== 'mum' ? '<b>20 Saniyede Grafik</b><br>yeni derslerle devam ediyor' : TUR === 'yil' ? '<b>Mutlu yıllar!</b><br>Cevap yarın sabah' : TUR === 'cizgi' ? 'Dünkü cevap: <b>A · 3 gün</b><br>Bugünkü cevap yarın sabah' : TUR === 'mum' ? 'Dünkü cevap: <b>B</b><br>Bugünkü cevap yarın sabah' : '<b>Yeni videolar</b> geliyor'}</div><div class="f">Takip et</div><div class="d">${DISCLAIMER}</div></div>${FX}
<script>
${SCRIPT}
const QZ=${JSON.stringify(TUR === 'cizgi' || TUR === 'yil' || TUR === 'mum')};
const T=${JSON.stringify(T)},SUB=${JSON.stringify(Object.fromEntries(LL.map(L => [L.id, L.show])))},ORN=${JSON.stringify(TUR)};
const $=i=>document.getElementById(i),$$=q=>[...document.querySelectorAll(q)],cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),
 ease=(t,a,b)=>{const p=cl((t-a)/(b-a));return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2},s=k=>T[k].at,e=k=>T[k].at+T[k].d;
const fmt=v=>(v/1e6).toLocaleString('tr-TR',{minimumFractionDigits:TOT>=1e8?0:1,maximumFractionDigits:TOT>=1e8?0:1});
window.frame=t=>{
  $('tag').style.opacity=ease(t,3,3.4);
  const ids=Object.keys(T); let cur=ids[0]; for(const k of ids) if(t>=s(k)-.05) cur=k;
  const sb=$('sub'); const txt=SUB[cur]||''; if(sb.dataset.k!==cur){sb.innerHTML=txt;sb.dataset.k=cur;}
  sb.style.opacity=txt?1:0; sb.style.transform='translateY('+(18*(1-ease(t,s(cur)-.05,s(cur)+.2)))+'px)';
  const H=Math.max(.6,T.hook.d*.95), p=ease(t,0,H), idx=Math.min(N-1,Math.floor(p*(N-1)+.0001));
  $('bv').textContent=ORN==='cizgi'?'A B C':(BIGV??fmt(TOT)); if($('clk')) $('clk').textContent=CLK[idx];
  const big=$('big'), bo=ease(t,e('hook')-.05,e('hook')+.3); big.style.opacity=1-bo;
  big.style.transform='translateY('+(-120*bo)+'px) scale('+(1.06-.06*ease(t,0,.35))+')';
  $$('.sb').forEach(r=>{const i=+r.dataset.i; const a=QZ?(i/N)*.5:(i/N)*H; r.style.opacity=ease(t,a,a+.12);});
  const nxt=ORN==='likidasyon'?'casc':'ai';
  $('chart').setAttribute('opacity',QZ?Math.max(1-ease(t,s('ai')-.1,s('ai')+.2),ease(t,s('ask')-.15,s('ask')+.15)):1-ease(t,s(nxt)-.1,s(nxt)+.2));
  if(ORN==='likidasyon'){
    $('pl').style.strokeDasharray=1; $('pl').style.strokeDashoffset=1-ease(t,s('mech'),e('mech'));
    $$('.pd').forEach(c=>{const i=+c.dataset.i; const a=s('mech')+(i/N)*T.mech.d; c.style.opacity=ease(t,a,a+.1);});
    $('casc').setAttribute('opacity',ease(t,s('casc')-.1,s('casc')+.2)*(1-ease(t,e('casc')+.05,e('casc')+.3)));
    const ys=[760,930,1100], dur=T.casc.d; let by=690;
    for(let k=0;k<3;k++){const a=s('casc')+.15+k*dur*.28, b=a+dur*.22; if(t>=a) by=(k?ys[k-1]:690)+(ys[k]-(k?ys[k-1]:690))*ease(t,a,b); $$('.boom')[k].setAttribute('opacity',ease(t,b,b+.1)); }
    $('ball').setAttribute('cy',by);
  } else if(QZ){
    if($('yl')){$('yl').style.strokeDasharray=1; $('yl').style.strokeDashoffset=1-ease(t,.05,Math.max(1.5,T.hook.d*.85));}
    $$('.ql').forEach((l,k)=>{const a=.15+k*.35; l.style.strokeDasharray=1; l.style.strokeDashoffset=1-ease(t,a,a+.6);});
    $$('.qh').forEach((g,k)=>{const a=.6+k*.35, pu=t>s('ask')?1+.12*Math.max(0,Math.sin((t-s('ask'))*7-k*1.4)):1; g.style.opacity=ease(t,a,a+.15); g.style.transformBox='fill-box'; g.style.transformOrigin='center'; g.style.transform='scale('+pu+')';});
    $('big').style.opacity=Math.max(1-ease(t,e('hook')-.05,e('hook')+.3),ease(t,s('ask')-.1,s('ask')+.2)*(1-ease(t,s('end')-.15,s('end'))));
    if(t>s('ask')-.1) $('big').style.transform='none';
  } else if(ORN==='zayifalim'||ORN==='sahte'||ORN==='fitil'||ORN==='profil'||ORN==='avwap'){
    if($('zc')){$('zc').style.strokeDasharray=1; $('zc').style.strokeDashoffset=1-p;}
    $$('.zd').forEach(r=>{const i=+r.dataset.i; const a=s('mech')+(ORN==='avwap'?i/1000:i/N)*T.mech.d*.8; r.setAttribute('opacity',ease(t,a,a+.1));});
    $('cmp').setAttribute('opacity',ease(t,s('comp')-.05,s('comp')+.3));
    if($('okc')) $('okc').setAttribute('opacity',.35*ease(t,s('comp')-.05,s('comp')+.3));
  } else {
    $('split').setAttribute('opacity',ease(t,s('split')-.05,s('split')+.25)*(1-ease(t,s('ai')-.1,s('ai')+.2)));
    $('lbar').setAttribute('transform','scale('+ease(t,s('split'),s('split')+.6)+' 1)'); $('lbar').style.transformOrigin='110px 0';
  }
  const out=T.take?s('take'):s('end');
  const q1=s('ai')+T.ai.d*.15, q2=s('ai')+T.ai.d*.35, q3=s('ai')+T.ai.d*.55;
  const ap=$('app'), aIn=ease(t,s('ai')-.15,s('ai')+.2); ap.style.opacity=aIn*(1-ease(t,q3,q3+.2)); ap.style.transform='scale('+(0.94+.06*aIn)+')';
  $('i0').style.opacity=1; $('i1').style.opacity=ease(t,q1,q1+.08); $('i2').style.opacity=ease(t,q2,q2+.08);
  const zm=$('zoom'), zIn=QZ?0:ease(t,q3,q3+.25); zm.style.opacity=zIn*(1-ease(t,out-.1,out+.15));
  if(QZ) ap.style.opacity=aIn*(1-ease(t,s('ask')-.15,s('ask')+.1)); zm.style.transform='scale('+(0.96+.04*zIn)+')';
  $$('.mk').forEach((g,k)=>{const a=q3+.3+k*.06; g.style.opacity=ease(t,a,a+.15);});
  if($('hiR')){const a=q3+.6; $('hiR').style.opacity=ease(t,a,a+.2);}
  $('src').style.opacity=1-ease(t,s('ai')-.2,s('ai'));
  if(T.take){ const tk=$('take'); tk.style.opacity=ease(t,s('take')-.05,s('take')+.2)*(1-ease(t,s('end')-.12,s('end')+.05)); tk.style.transform='scale('+(1.08-.08*ease(t,s('take')-.05,s('take')+.4))+')'; }
  $('end').style.opacity=ease(t,s('end')-.12,s('end')+.15);
  $$('.bu').forEach(g=>{const t0=+g.dataset.t,a=(t-t0)/1.5,R=+g.dataset.r,bx=+g.dataset.x,by=+g.dataset.y; for(const c of g.children){ if(a<0||a>1){c.setAttribute('opacity',0);continue;}
    const th=+c.dataset.a,v=+c.dataset.v,r=R*v*(1-Math.pow(1-a,3)); c.setAttribute('cx',(bx+Math.cos(th)*r).toFixed(1)); c.setAttribute('cy',(by+Math.sin(th)*r+90*a*a).toFixed(1)); c.setAttribute('opacity',(1-a).toFixed(2)); }});
  if($('yr')){ const f=s('end')+.9, a=cl((t-f)/.45); $('y6').style.transform='rotateX('+(a*180)+'deg)'; $('y7').style.transform='rotateX('+(180+a*180)+'deg)'; }
  $$('.cf').forEach(r=>{const t0=s('end')+(+r.dataset.d), a=t-t0; if(a<0){r.setAttribute('opacity',0);return;} const y=-40+a*(+r.dataset.v), x=+r.dataset.x+30*Math.sin(a*3+(+r.dataset.w));
    r.setAttribute('x',x.toFixed(1)); r.setAttribute('y',y.toFixed(1)); r.setAttribute('transform','rotate('+((a*200+(+r.dataset.w)*57)%360).toFixed(0)+' '+(x+8).toFixed(1)+' '+(y+12).toFixed(1)+')'); r.setAttribute('opacity',y<1960?.9:0);});
};
window.frame(0);
</script></body></html>`;
await writeFile(`${OUT}/sahne.html`, html);

/* ---------- 5) Kareler → video ---------- */
const mp4 = `${OUT}/video.mp4`, b = await chromium.launch();
try {
  const pg = await b.newPage({ viewport: { width: PROMO.w, height: PROMO.h }, deviceScaleFactor: 1 });
  await pg.setContent(html, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(PROMO.fps), '-c:v', 'mjpeg', '-i', '-', '-i', audio, '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))); });
  for (let f = 0; f < FR; f++) { await pg.evaluate(x => window.frame(x), f / PROMO.fps);
    if (!ff.stdin.write(await pg.screenshot({ type: 'jpeg', quality: 92 }))) await once(ff.stdin, 'drain'); }
  ff.stdin.end(); await done;
} finally { await b.close(); }
const REAL = sec(mp4);
if (TUR === 'catisma') for (const k of [7, 8, 9, 10]) { const j = execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', String(k), '-i', mp4, '-frames:v', '1', '-vf', 'scale=540:-1', '-q:v', '4', '-f', 'mjpeg', '-'], { maxBuffer: 1 << 24 }).toString('base64');
  console.log(`KARE-BASLA ${k}`); for (let i = 0; i < j.length; i += 4000) console.log('K:' + j.slice(i, i + 4000)); console.log('KARE-BITTI'); }
// son cümle anlaşılıyor mu: videonun son 6 saniyesi (müzik ve efektlerle) bir konuşma tanıma modeliyle yazıya dökülür; yalnız kayda geçer, videoyu durdurmaz
try {
  const b64 = execFileSync('ffmpeg', ['-loglevel', 'error', '-sseof', '-6', '-i', mp4, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '64k', '-f', 'mp3', '-'], { maxBuffer: 1 << 24 }).toString('base64');
  // sesi dinleyebilen modeller OpenRouter'ın listesinden seçilir (model adları zamanla değişiyor); Gemini flash önce
  const ml = (await getJson('https://openrouter.ai/api/v1/models')).data.filter(m => (m.architecture?.input_modalities ?? []).includes('audio')).map(m => m.id);
  const aday = [env('STT_MODEL'), ...ml.filter(id => /gemini.*flash/.test(id) && !/image|lite|preview/.test(id)), ...ml.filter(id => /gemini/.test(id)), ...ml].filter(Boolean);
  let yazi = null, kul = null, hata = '';
  for (const model of [...new Set(aday)].slice(0, 4)) {
    try {
      const j = await getJson('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, temperature: 0, messages: [{ role: 'user', content: [
          { type: 'text', text: 'Bu kısa Türkçe ses kaydında konuşulan sözleri kelimesi kelimesine yaz. Yalnızca duyduğun sözleri yaz, tahmin etme; anlaşılmayan yere [anlaşılmadı] yaz. Müzik ve efektleri yazma.' },
          { type: 'input_audio', input_audio: { data: b64, format: 'mp3' } }] }] }) });
      yazi = (j?.choices?.[0]?.message?.content ?? '').trim().replace(/\s+/g, ' '); kul = j?.model ?? model; if (yazi) break;
    } catch (e) { hata += model + ': ' + e.message.slice(0, 120) + ' · '; }
  }
  console.log('SON-SES-YAZI:', yazi ?? ('yazıya dökülemedi: ' + hata), '| model:', kul, '| sesli modeller:', ml.length);
} catch (e) { console.log('SON-SES-YAZI: yazıya dökülemedi:', e.message); }
console.log(`Video: ${mp4}, ${REAL.toFixed(1)} sn`);

// önizleme panosu: baştan sona saniyede bir kare (sessiz kontrol için), ayrıca ilk saniye sık
const ts = [0, .25, .5, .75, ...[...Array(Math.ceil(REAL))].map((_, i) => i + 1)].filter(x => x < REAL - .05);
const W = 180, cells = ts.map((x, i) => { const f = `${OUT}/k${i}.jpg`; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(x), '-i', mp4, '-frames:v', '1', '-vf', `scale=${W}:-2`, f]); return f; });
const cols = Math.ceil(cells.length / 2), rows = [cells.slice(0, cols), cells.slice(cols)];
while (rows[1].length < cols) rows[1].push(cells[0]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...rows.flat().flatMap(f => ['-i', f]), '-filter_complex',
  rows.map((r, j) => r.map((_, i) => `[${j * cols + i}]`).join('') + `hstack=inputs=${cols}[r${j}]`).join(';') + ';[r0][r1]vstack=inputs=2', '-frames:v', '1', '-q:v', '5', `${OUT}/pano.jpg`]);
const pb = (await readFile(`${OUT}/pano.jpg`)).toString('base64');
console.log('PANO-BASLA', JSON.stringify(ts)); for (let i = 0; i < pb.length; i += 4000) console.log('P:' + pb.slice(i, i + 4000)); console.log('PANO-BITTI');

await writeFile(`${OUT}/metin-tiktok.txt`, CAP); await writeFile(`${OUT}/veri.json`, JSON.stringify({ ornek: ORNEK, dur: REAL, T, ai: aiJson }, null, 1));
console.log('\nTikTok:\n' + CAP);
async function tg(method, chat, fields = {}, file) {
  const fd = new FormData(); fd.set('chat_id', chat); for (const [k, v] of Object.entries(fields)) fd.set(k, String(v));
  if (file) fd.set(file.field, new Blob([file.data], { type: file.type }), file.name);
  const j = await (await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/${method}`, { method: 'POST', body: fd })).json().catch(() => ({}));
  if (!j.ok) throw new Error(`Telegram ${method}: ` + (j.description ?? '?'));
}
const me = env('TG_OZEL_CHAT_ID');
if (env('SEND') !== '1') console.log('Gönderim kapalı (SEND=1 değil): yalnızca üretildi.');
else if (!me || !env('TG_BOT_TOKEN')) console.log('::warning::TG_BOT_TOKEN ve TG_OZEL_CHAT_ID yok; gönderilmedi.');
else {
  const ad = TUR === 'likidasyon' ? 'Günün videosu: 20 Saniyede Grafik, likidasyon zinciri' : TUR === 'zayifalim' ? 'Günün videosu: 20 Saniyede Grafik, zirvede zayıf alım' : TUR === 'sahte' ? 'Akşam videosu: 20 Saniyede Grafik, sahte kırılım' : TUR === 'fitil' ? 'Akşam videosu: 20 Saniyede Grafik, uzun fitil' : TUR === 'profil' ? 'Akşam videosu: 20 Saniyede Grafik, hacim profili' : TUR === 'avwap' ? 'Akşam videosu: 20 Saniyede Grafik, AVWAP' : TUR === 'cizgi' ? 'Sabah videosu önerisi (örnek): Sen de dene, trend çizgisi' : TUR === 'yil' ? '31 Aralık sabah videosu önerisi (örnek): 2026 karnesi' : TUR === 'mum' ? '2 Ocak sabah videosu: Kaç kez?' : TUR === 'catisma' ? '3 Ocak akşam dersi (mekanik sayaç, son hali: komut fişi görünür, cevap sesi seçildi): zaman dilimi çatışması' : TUR === 'kesme' ? '3 Ocak sabah videosu, mekanik sayaç (v3: son cümle ve logo düzeltildi): 50 bini kaç kez kesti?' : 'Günün videosu: Piyasa röntgeni';
  await tg('sendVideo', me, { caption: `${env('DUZ') === '1' ? 'Düzeltilmiş sürüm, son cümle netleşti. ' : ''}${ad}, ${REAL.toFixed(0)} sn. Yayına gitmedi. Sıradaki mesaj TikTok açıklaması; mesaja uzun basıp Kopyala de.`, width: PROMO.w, height: PROMO.h, supports_streaming: true },
    { field: 'video', data: await readFile(mp4), type: 'video/mp4', name: `gogili-ornek-${ORNEK}.mp4` });
  await tg('sendMessage', me, { text: CAP });
  if (TUR === 'profil' || TUR === 'avwap' || TUR === 'catisma') await tg('sendMessage', me, { text: `Sabitlenecek ilk yorum (paylaşınca yaz ve sabitle):\nİzlemeden önce tahminini yaz: A, B ya da C.\n\nDoğru cevap ${TUR === 'avwap' || TUR === 'catisma' ? D.HARF : 'B'}, videoda açıklanıyor.` });
  if (TUR === 'cizgi' || TUR === 'yil' || TUR === 'mum' || TUR === 'kesme') await tg('sendMessage', me, { text: `Sabitlenecek ilk yorum (paylaşınca yaz ve sabitle):\nTahminin ne? Tek harf yaz: A, B ya da C. Cevabı yarın sabah burada açıklıyorum.\n\nDoğru cevap (yarın sabaha kadar paylaşma): ${CEVAP}` });
  console.log('Örnek ve TikTok açıklaması özel sohbete gönderildi.');
}
