// TikTok hikâye görselleri (geçici dal, main'e girmez). Gerçek veri: Binance BTCUSDT mumları (data-api.binance.vision).
// 1080×1920, alt-orta bölge anket çıkartması için boş. Görseller kayda base64 basılır; tools/tiktok-hikaye-gonder.txt "1" ise
// yalnız 1. hikâye, yapıştırılacak metinle birlikte özel sohbete (TG_OZEL_CHAT_ID) bir kez gider. TikTok'a hiçbir şey gitmez.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const env = (k, d = '') => process.env[k] || d, OUT = 'hikaye-cikti', root = new URL('..', import.meta.url);
await mkdir(OUT, { recursive: true });
const getJson = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); const t = await r.text(); if (!r.ok) throw new Error(u.split('?')[0] + ' ' + r.status + ' ' + t.slice(0, 100)); return JSON.parse(t); };
const klines = (tf, n, endTime) => getJson(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=${tf}&limit=${n}${endTime ? '&endTime=' + endTime : ''}`)
  .then(a => a.map(b => ({ t: b[0], o: +b[1], h: +b[2], l: +b[3], c: +b[4], v: +b[5], d: 2 * +b[9] - +b[5] })));
const trTime = ms => new Date(ms).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
const trDay = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long' });
const N0 = v => Math.round(v).toLocaleString('tr-TR');
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');

const candles = (B, x0, x1, y0, y1, hiIdx) => {
  const hi = Math.max(...B.map(b => b.h)), lo = Math.min(...B.map(b => b.l)), bw = (x1 - x0) / B.length, cx = k => x0 + k * bw + bw / 2, py = v => y0 + (hi - v) / (hi - lo) * (y1 - y0);
  const svg = B.map((b, k) => { const col = b.c >= b.o ? '#19C37D' : '#F0475A', top = py(Math.max(b.o, b.c)), h = Math.max(3, Math.abs(py(b.o) - py(b.c))), dim = hiIdx != null && k !== hiIdx ? ' opacity="0.5"' : '';
    return `<g${dim}><line x1="${cx(k)}" x2="${cx(k)}" y1="${py(b.h)}" y2="${py(b.l)}" stroke="${col}" stroke-width="3"/><rect x="${cx(k) - bw * .34}" y="${top}" width="${bw * .68}" height="${h}" fill="${col}"/></g>`; }).join('');
  return { svg, cx, py, bw };
};
const page = body => `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800;900&family=Inter:wght@400;600&family=JetBrains+Mono:wght@600;800&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;background:radial-gradient(1200px 900px at 50% 30%,#132033,#0B0F14 70%);font-family:Outfit,Inter,sans-serif;color:#E6EDF3;position:relative}
svg.full{position:absolute;inset:0}.tag{position:absolute;left:70px;top:220px;font:800 34px Outfit;letter-spacing:5px;background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;color:transparent}
.wm{position:absolute;right:70px;top:196px;width:150px}.wm svg{width:100%;height:auto}
h1{position:absolute;left:70px;right:70px;top:290px;font:800 82px/1.08 Outfit}h2{position:absolute;left:70px;right:70px;font:800 54px/1.15 Outfit;color:#F5B301}
.ax{font:600 26px 'JetBrains Mono';fill:#8B98A9}.lg{font:600 28px Inter;fill:#8B98A9}
.foot{position:absolute;left:70px;right:70px;top:1650px;text-align:center}.foot .a{font:800 46px Outfit}.foot .b{font:600 28px Inter;color:#8B98A9;margin-top:14px}</style></head><body>${body}</body></html>`;

/* ---------- 1. hikâye: 29 Aralık akşamı · "Bu kırılım gerçek mi?" (cevap 30 Aralık akşamki derste) ---------- */
const TGT = Date.parse('2026-12-27T14:35:00Z');
const K1 = await klines('5m', 60, TGT + 5 * 60e3 - 1);
if (K1.at(-1).t !== TGT) throw new Error('17:35 mumu bulunamadı');
const i1 = K1.length - 1, prev = K1.slice(i1 - 20, i1), hiP = Math.max(...prev.map(b => b.h));
if (!(K1[i1].c > hiP && K1[i1].d < 0)) throw new Error('17:35 mumunda ters deltalı kırılım yok');
const B1 = K1.slice(-29), X0 = 90, X1 = 940, c1 = candles(B1, X0, X1, 540, 1050), k1 = B1.length - 1, jP = B1.findIndex(b => b.h === hiP);
const dMax = Math.max(...B1.map(b => Math.abs(b.d))), DZ = 1250, dh = v => v / dMax * 55;
const dbars = B1.map((b, k) => `<rect x="${c1.cx(k) - c1.bw * .3}" y="${b.d > 0 ? DZ - dh(b.d) : DZ}" width="${c1.bw * .6}" height="${Math.max(1, Math.abs(dh(b.d)))}" fill="${b.d > 0 ? '#19C37D' : '#F0475A'}" opacity="${k === k1 ? 1 : .55}"/>`).join('');
const lvY = c1.py(hiP), xB = c1.cx(k1);
const svg1 = `<svg class="full" viewBox="0 0 1080 1920">
  <text x="${X0}" y="500" class="lg">BTC · 5 dakikalık mumlar</text>${c1.svg}
  <line x1="${c1.cx(Math.max(0, jP))}" x2="${X1 + 30}" y1="${lvY}" y2="${lvY}" stroke="#F5B301" stroke-width="5" stroke-dasharray="16 10"/>
  <text x="${X0}" y="${lvY - 16}" font-family="JetBrains Mono" font-weight="800" font-size="30" fill="#F5B301">önceki zirve ${N0(hiP)}</text>
  <ellipse cx="${xB}" cy="${(c1.py(B1[k1].h) + c1.py(B1[k1].l)) / 2}" rx="${c1.bw * 1.1}" ry="${(c1.py(B1[k1].l) - c1.py(B1[k1].h)) / 2 + 28}" fill="none" stroke="#F5B301" stroke-width="6"/>
  <rect x="${xB - 270}" y="${c1.py(B1[k1].h) - 40}" width="220" height="76" rx="22" fill="#F5B301"/>
  <text x="${xB - 160}" y="${c1.py(B1[k1].h) + 10}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="40" fill="#0B0F14">${N0(B1[k1].c)}</text>
  ${[0, 10, 20, 28].map(k => `<text x="${c1.cx(k)}" y="1100" text-anchor="middle" class="ax">${trTime(B1[k].t)}</text>`).join('')}
  <text x="${X0}" y="1170" class="lg"><tspan fill="#F5B301">İpucu:</tspan> delta · agresif alış − agresif satış</text>
  <line x1="${X0}" x2="${X1}" y1="${DZ}" y2="${DZ}" stroke="#ffffff22" stroke-width="2"/>${dbars}</svg>`;
const html1 = page(`${svg1}<div class="tag">TAHMİN ET</div><div class="wm">${wordmark}</div>
  <h1>Bitcoin 50.000'i geçti.</h1><h2 style="top:390px">Gerçek kırılım mı, sahte mi?</h2>
  <div class="foot"><div class="a">Cevap yarın akşamki videoda</div><div class="b">27 Aralık 2026 · 17:35 · BTC 5 dk · Binance verisi</div></div>`);

/* ---------- 2. hikâye: 30 Aralık akşamı · "Perşembe akşamı hangi ders?" ---------- */
const K2 = await klines('1h', 168), now2 = K2.at(-1).t;
let wI = 0, wV = 0; K2.forEach((b, k) => { const w = Math.max(b.h - Math.max(b.o, b.c), Math.min(b.o, b.c) - b.l); if (k >= 6 && k < K2.length - 6 && w > wV) { wV = w; wI = k; } });
const BW = K2.slice(wI - 6, wI + 7), cw = candles(BW, 620, 990, 550, 830, 6), wb = K2[wI];
const P = K2.slice(-72), pHi = Math.max(...P.map(b => b.h)), pLo = Math.min(...P.map(b => b.l)), NB = 24, bins = Array(NB).fill(0), step = (pHi - pLo) / NB;
for (const b of P) { const a = Math.floor((b.l - pLo) / step), z = Math.min(NB - 1, Math.floor((b.h - pLo) / step)); for (let j = a; j <= z; j++) bins[j] += b.v / (z - a + 1); }
const poc = bins.indexOf(Math.max(...bins)), bMax = bins[poc], VY0 = 950, VY1 = 1250, bh = (VY1 - VY0) / NB;
const vbars = bins.map((v, j) => `<rect x="620" y="${VY1 - (j + 1) * bh + 2}" width="${v / bMax * 370}" height="${bh - 4}" rx="4" fill="${j === poc ? '#F5B301' : '#22D3EE'}" opacity="${j === poc ? 1 : .55}"/>`).join('');
const card = (y, h, t, s, note) => `<rect x="60" y="${y}" width="960" height="${h}" rx="40" fill="#121A24" stroke="#22D3EE55" stroke-width="4"/>
  <text x="100" y="${y + 90}" font-family="Outfit" font-weight="800" font-size="56" fill="#E6EDF3">${t}</text>
  ${s.map((l, i) => `<text x="100" y="${y + 160 + i * 50}" font-family="Inter" font-weight="600" font-size="36" fill="#F5B301">${l}</text>`).join('')}
  <text x="100" y="${y + h - 40}" class="lg">${note}</text>`;
const svg2 = `<svg class="full" viewBox="0 0 1080 1920">
  ${card(510, 360, '1. Uzun fitil', ['O iğnede', 'kimler sıkıştı?'], `${trDay(wb.t)} ${trTime(wb.t)} · ${N0(wV)} $'lık iğne`)}${cw.svg}
  ${card(910, 380, '2. Hacim profili', ['Fiyat en çok', 'nerede el değiştirdi?'], `son 3 gün · en yoğun ${N0(pLo + (poc + .5) * step)}`)}${vbars}</svg>`;
const html2 = page(`${svg2}<div class="tag">DERSİ SEN SEÇ</div><div class="wm">${wordmark}</div>
  <h1>Perşembe akşamı<br>hangi ders?</h1>
  <div class="foot"><div class="a">Çok oy alan ders perşembe akşamı</div><div class="b">BTC 1 saatlik · Binance verisi · ${trDay(now2)} ${trTime(now2)}'e kadar</div></div>`);
console.log('Hikâye 2 verisi:', JSON.stringify({ igne: { t: new Date(wb.t).toISOString(), boy: Math.round(wV) }, profil: { poc: Math.round(pLo + (poc + .5) * step), lo: pLo, hi: pHi } }));

/* ---------- 3. hikâye: 31 Aralık akşamı · "Grafikte önce neye bakıyorsun?" ---------- */
const K3 = await klines('1h', 48, Date.parse('2026-12-30T06:00:00Z') - 1), c3 = candles(K3, 90, 990, 580, 950);
const v3Max = Math.max(...K3.map(b => b.v)), VZ = 1290, vb3 = K3.map((b, k) => `<rect x="${c3.cx(k) - c3.bw * .32}" y="${VZ - b.v / v3Max * 230}" width="${c3.bw * .64}" height="${b.v / v3Max * 230}" fill="${b.c >= b.o ? '#19C37D' : '#F0475A'}" opacity=".75"/>`).join('');
const svg3 = `<svg class="full" viewBox="0 0 1080 1920">
  <rect x="60" y="510" width="960" height="470" rx="36" fill="none" stroke="#22D3EE88" stroke-width="4"/>
  <text x="90" y="555" font-family="Outfit" font-weight="800" font-size="40" fill="#22D3EE">1 · Mumlar</text>${c3.svg}
  <rect x="60" y="1010" width="960" height="310" rx="36" fill="none" stroke="#F5B30188" stroke-width="4"/>
  <text x="90" y="1055" font-family="Outfit" font-weight="800" font-size="40" fill="#F5B301">2 · Hacim</text>${vb3}</svg>`;
const html3 = page(`${svg3}<div class="tag">SEN NASIL BAKIYORSUN?</div><div class="wm">${wordmark}</div>
  <h1>Grafikte önce<br>neye bakıyorsun?</h1>
  <div class="foot"><div class="a">Cevaplar sonraki derslere</div><div class="b">BTC 1 saatlik · son 48 saat · ${trDay(K3.at(-1).t)} ${trTime(K3.at(-1).t + 36e5)}'e kadar · Binance verisi</div></div>`);

/* ---------- 4. hikâye: 1 Ocak akşamı · "Yılbaşı gecesi kim daha çok sıkıştı?" (Gogili'nin likidasyon kaydı, Supabase liq_log, 1 Ocak 00:00–06:00 TR) ---------- */
// Toplamlar 1 Ocak'ta kayıttan okundu: long 2.419 pozisyon 7.604.297 $, short 1.872 pozisyon 7.027.713 $ (Binance + Bybit). Dağılım görselde gizli; cevap: Long (%52).
const L4 = 7604297, S4 = 7027713, T4 = L4 + S4, N4 = 2419 + 1872;
const K4 = await klines('15m', 24, Date.parse('2027-01-01T03:00:00Z') - 1); if (K4[0].t !== Date.parse('2026-12-31T21:00:00Z')) throw new Error('yılbaşı mumları eksik');
const c4 = candles(K4, 90, 990, 700, 1130);
const svg4 = `<svg class="full" viewBox="0 0 1080 1920">
  <text x="90" y="660" class="lg">BTC · 15 dakikalık mumlar · 00:00–06:00</text>${c4.svg}
  ${[0, 8, 16, 23].map(k => `<text x="${c4.cx(k)}" y="1180" text-anchor="middle" class="ax">${trTime(K4[k].t)}</text>`).join('')}
  <text x="540" y="1290" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="44" fill="#E6EDF3">6 saatte ${(T4 / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} milyon $ zorla kapandı</text>
  <rect x="90" y="1330" width="900" height="90" rx="45" fill="#121A24" stroke="#8B98A966" stroke-width="3"/>
  <rect x="90" y="1330" width="450" height="90" rx="45" fill="#F0475A" opacity=".35"/><rect x="540" y="1330" width="450" height="90" rx="45" fill="#19C37D" opacity=".35"/>
  <text x="315" y="1390" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="46" fill="#E6EDF3">Long %?</text>
  <text x="765" y="1390" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="46" fill="#E6EDF3">Short %?</text></svg>`;
const html4 = page(`${svg4}<div class="tag">YILBAŞI GECESİ</div><div class="wm">${wordmark}</div>
  <h1>Kim daha çok<br>sıkıştı?</h1>
  <div class="foot"><div class="a">Cevap yarın</div><div class="b">1 Ocak 00:00–06:00 · ${N4.toLocaleString('tr-TR')} zorla kapanma · Gogili kaydı (Binance, Bybit)</div></div>`);

/* ---------- 5. hikâye: 2 Ocak akşamı · "Grafiğe ne yazdırmak isterdin?" (soru çıkartması; en iyi cevap sonraki derste yapay zekâya yazılır) ---------- */
const K5 = await klines('1h', 72), c5 = candles(K5, 90, 990, 560, 1000);
const svg5 = `<svg class="full" viewBox="0 0 1080 1920">
  <text x="90" y="520" class="lg">BTC · saatlik mumlar · son 3 gün</text>${c5.svg}
  <rect x="70" y="1090" width="940" height="150" rx="40" fill="#121A24" stroke="#22D3EE" stroke-width="5"/>
  <text x="120" y="1182" font-family="Inter" font-weight="600" font-size="44" fill="#8B98A9">Grafiğe yaz…</text>
  <rect x="870" y="1115" width="110" height="100" rx="30" fill="#22D3EE"/><path d="M905 1165 h40 m-16 -18 l18 18 l-18 18" stroke="#0B0F14" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const html5 = page(`${svg5}<div class="tag">SIRA SENDE</div><div class="wm">${wordmark}</div>
  <h1>Grafiğe ne<br>yazdırmak isterdin?</h1>
  <div class="foot"><div class="a">En iyi cevap sonraki derste</div><div class="b">BTC 1 saatlik · Binance verisi · ${trDay(K5.at(-1).t)} ${trTime(K5.at(-1).t + 36e5)}'e kadar</div></div>`);

/* ---------- 6. hikâye: 3 Ocak akşamı · mekanik sayaç dili · "Grafiğe önce hangisinden bakıyorsun?" (görüş anketi, doğru cevabı yok) ---------- */
const mark6 = (await readFile(new URL('icons/gogili-mark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
const flap6 = (x, lab) => `<div style="position:absolute;left:${x}px;top:660px;width:300px;height:430px;border-radius:24px;overflow:hidden;background:linear-gradient(#3A3834,#272522 49.6%,#121110 50%,#1E1D1B);box-shadow:0 18px 30px #000c">
    <div style="position:absolute;inset:0;text-align:center;font:800 330px/430px Outfit;color:#F2ECDF;text-shadow:0 3px 0 #000">?</div><div style="position:absolute;left:0;right:0;top:213px;height:5px;background:#050505"></div></div>
  <div style="position:absolute;left:${x + 40}px;top:1110px;width:220px;height:52px;border-radius:8px;background:linear-gradient(#D9B968,#9C7A2A);font:800 30px/52px Inter;color:#3A2A08;letter-spacing:2px;text-align:center">${lab}</div>`;
const scr6 = (x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:28px;height:28px;border-radius:14px;background:radial-gradient(circle at 35% 35%,#E8E2D6,#7D776C 60%,#3B3833)"></div>`;
const html6 = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&family=Inter:wght@600;700;800&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;position:relative;font-family:Outfit,Inter,sans-serif;color:#F2ECDF;background:radial-gradient(900px 1250px at 50% 42%,#3A342B,#15130F 70%)}</style></head><body>
<div style="position:absolute;left:60px;top:150px;width:96px;height:96px">${mark6.replace('<svg', '<svg width="96" height="96"')}</div>
<div style="position:absolute;left:60px;right:120px;top:290px;font:800 100px/1.05 Outfit;letter-spacing:-1px">Grafiğe önce<br><span style="color:#E9C46A">hangisinden</span><br>bakıyorsun?</div>
<div style="position:absolute;left:80px;top:580px;width:780px;height:620px;border-radius:40px;background:linear-gradient(#5A5247,#2E2A24);box-shadow:inset 0 3px 0 #8A7F6E,inset 0 -6px 0 #1A1713,0 40px 60px #000d"></div>
${scr6(104, 604)}${scr6(808, 604)}${scr6(104, 1148)}${scr6(808, 1148)}
<div style="position:absolute;left:250px;top:598px;width:440px;height:50px;border-radius:8px;background:linear-gradient(#D9B968,#9C7A2A);font:800 30px/50px Inter;color:#3A2A08;letter-spacing:3px;text-align:center">YÖN SAYACI</div>
${flap6(150, '1 SAAT')}${flap6(490, '1 GÜN')}
<div style="position:absolute;left:60px;right:60px;top:1600px;text-align:center;font:700 34px Inter;color:#CFC6B5">Bu akşamki ders: zaman dilimi çatışması</div>
</body></html>`;

/* ---------- çizim ---------- */
const br = await chromium.launch(), shots = [];
try {
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [i, h] of [html1, html2, html3, html4, html5, html6].entries()) { await pg.setContent(h, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready);
    const b = await pg.screenshot({ type: 'jpeg', quality: 90 }); shots.push(b); await writeFile(`${OUT}/hikaye-${i + 1}.jpg`, b);
    const s = b.toString('base64'); console.log(`HIKAYE${i + 1}-BASLA`); for (let k = 0; k < s.length; k += 4000) console.log('H:' + s.slice(k, k + 4000)); console.log(`HIKAYE${i + 1}-BITTI`); }
} finally { await br.close(); }

const METIN1 = ['Hikâye 1 · bu akşam (29 Aralık), 21:00 civarı',
  '1) Görseli TikTok\'ta Hikâye olarak paylaş.',
  '2) Alttaki boşluğa Anket çıkartması ekle:',
  'Soru: Bu kırılım gerçek mi?', 'Şık 1: Gerçek', 'Şık 2: Sahte',
  'Anket çıkmazsa aynı boşluğa şu yazıyı ekle: Gerçek mi, sahte mi? Bana mesajla G ya da S yaz.',
  'Cevap yarın akşamki "Sahte kırılım" dersinde. Görsel 27 Aralık 17:35 BTC 5 dakikalık gerçek mumlar.'].join('\n');
await writeFile(`${OUT}/hikaye-1.txt`, METIN1);
const METIN3 = ['Hikâye 3 · 31 Aralık akşamı, 21:00 civarı',
  '1) Görseli TikTok\'ta Hikâye olarak paylaş.',
  '2) Alttaki boşluğa Anket çıkartması ekle:',
  'Soru: Grafikte önce neye bakıyorsun?', 'Şık 1: Mumlar', 'Şık 2: Hacim',
  'Anket çıkmazsa aynı boşluğa şu yazıyı ekle: Önce neye bakıyorsun? Bana mesajla M ya da H yaz.',
  'Görsel BTC saatlik gerçek mumlar ve hacim (27-30 Aralık). Cevaplar sonraki ders konularına gider.'].join('\n');
const METIN4 = ['Hikâye 4 · bu akşam (1 Ocak), 21:00 civarı',
  '1) Görseli TikTok\'ta Hikâye olarak paylaş.',
  '2) Alttaki boşluğa Anket çıkartması ekle:',
  'Soru: Yılbaşı gecesi kim daha çok sıkıştı?', 'Şık 1: Long', 'Şık 2: Short',
  'Anket çıkmazsa aynı boşluğa şu yazıyı ekle: Kim daha çok sıkıştı? Bana mesajla L ya da S yaz.',
  'Cevap (yarına kadar paylaşma): Long, yüzde 52. 1 Ocak 00:00-06:00 arası long 7,6 milyon $, short 7,0 milyon $ zorla kapandı (Gogili kaydı, Binance ve Bybit).'].join('\n');
const METIN5 = ['Hikâye 5 · 2 Ocak akşamı, 21:00 civarı',
  '1) Görseli TikTok\'ta Hikâye olarak paylaş.',
  '2) Alttaki boşluğa Soru çıkartması (Q&A) ekle:',
  'Soru: Grafiğe ne yazdırmak isterdin?',
  'Soru çıkartması yoksa aynı boşluğa şu yazıyı ekle: Grafiğe ne yazdırmak isterdin? Bana mesajla yaz.',
  'Gelen en iyi cevap sonraki derste Gogili\'ye yazılır; cevap gelmezse yedek konu hazır (kaç kez test edildi). Uydurma izleyici cevabı kullanılmaz.'].join('\n');
const METIN6 = ['Hikâye 6 · 3 Ocak akşamı, 21:00 civarı',
  '1) Görseli TikTok\'ta Hikâye olarak paylaş.',
  '2) Sayacın altındaki boşluğa Anket çıkartması ekle:',
  'Soru: Grafiğe önce hangisinden bakıyorsun?', 'Şık 1: Saatlik', 'Şık 2: Günlük',
  'Anket çıkmazsa aynı boşluğa şu yazıyı ekle: Önce hangisine bakıyorsun? Bana mesajla S ya da G yaz.',
  'Doğru cevabı olmayan görüş anketi; bu akşamki "zaman dilimi çatışması" dersine bağlanıyor. Sonuç sonraki içerik seçimine gider.'].join('\n');
const secim = (await readFile(new URL('tools/tiktok-hikaye-gonder.txt', root), 'utf8').catch(() => '')).trim();
const gonder = ['1', '3', '4', '5', '6'].includes(secim), gi = secim === '6' ? 5 : secim === '5' ? 4 : secim === '4' ? 3 : secim === '3' ? 2 : 0, METIN = secim === '6' ? METIN6 : secim === '5' ? METIN5 : secim === '4' ? METIN4 : secim === '3' ? METIN3 : METIN1;
if (!gonder) console.log('Gönderim kapalı (tools/tiktok-hikaye-gonder.txt "1" ya da "3" değil).');
else {
  const tg = async (method, fields, file) => { const fd = new FormData(); fd.set('chat_id', env('TG_OZEL_CHAT_ID')); for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    if (file) fd.set('photo', new Blob([file], { type: 'image/jpeg' }), `gogili-hikaye-${gi + 1}.jpg`);
    const j = await (await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/${method}`, { method: 'POST', body: fd })).json().catch(() => ({})); if (!j.ok) throw new Error('Telegram ' + method + ': ' + (j.description ?? '?')); };
  await tg('sendPhoto', { caption: 'Bu akşamın TikTok hikâyesi. Yayına gitmedi. Sıradaki mesajda anketin metni var.' }, shots[gi]);
  await tg('sendMessage', { text: METIN });
  console.log(`${gi + 1}. hikâye ve metni özel sohbete gönderildi.`);
}
