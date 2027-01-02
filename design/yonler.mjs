// Tasarım yönleri denemesi (geçici dal): "Kaç kez?" içeriği, aynı gerçek veriyle üç ayrı görsel yön; her yön için ilk kare ve cevap karesi.
// Veri: Binance BTCUSDT saatlik, 19 Aralık 09:00 – 2 Ocak 09:00 TR (336 mum). Uygulama ekranı: sosyal-strateji.mjs'in gerçek çekimleri (OUT/app-*.jpg, OUT/geo.json).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const OUT = process.env.OUT || 'sosyal-cikti', DIR = 'tasarim';
await mkdir(DIR, { recursive: true });
const END = Date.parse('2027-01-02T06:00:00Z');
const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=336&endTime=${END - 1}`);
const B = (await r.json()).map(b => [b[0], +b[1], +b[2], +b[3], +b[4]]);
if (B.length !== 336) throw new Error('mum eksik ' + B.length);
const mv = B.map(b => (b[4] / b[1] - 1) * 100), TH = 2, hit = mv.map((v, i) => Math.abs(v) > TH ? i : -1).filter(i => i >= 0);
if (hit.length !== 5) throw new Error('sayı değişti ' + hit.length);
const OPTS = [5, 8, 11];
const trDay = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short' });
const trTime = ms => new Date(ms).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
const pc = v => (v > 0 ? '+' : '−') + '%' + Math.abs(v).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const img = async k => 'data:image/jpeg;base64,' + (await readFile(`${OUT}/app-${k}.jpg`)).toString('base64');
const geo = JSON.parse(await readFile(`${OUT}/geo.json`, 'utf8'));
const wordmark = (await readFile('img/gogili-wordmark.svg', 'utf8')).replace(/<\?xml[^>]*>/, '');

const HEAD = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800;900&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@600;800&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;background:#0B0F14;position:relative;font-family:Outfit,Inter,sans-serif;color:#E6EDF3}
.abs{position:absolute}svg{position:absolute;left:0;top:0}.y{color:#F5B301}.g{color:#19C37D}.mut{color:#8B98A9}
</style></head><body>`;
const END_ = '</body></html>';

/* ---------- Yön 1: Grafik sahnenin kendisi (saatlik hareket çubukları + %2 çizgisi) ---------- */
function yon1(cevap) {
  const X0 = 40, X1 = 1040, Y0 = 1250, MAXP = 3.9, H = 640, bw = (X1 - X0) / B.length, y = p => Y0 - p / MAXP * H;
  const bars = B.map((b, i) => { const a = Math.abs(mv[i]), on = a > TH, c = cevap && on ? '#F5B301' : mv[i] >= 0 ? '#19C37D' : '#F0475A';
    const grow = cevap ? 1 : Math.min(1, Math.max(.08, 1.6 - i / B.length * 1.25));   // ilk kare: çubuklar soldan sağa yükselirken
    return `<rect x="${(X0 + i * bw).toFixed(2)}" y="${y(a * grow).toFixed(1)}" width="${(bw * .78).toFixed(2)}" height="${(Y0 - y(a * grow)).toFixed(1)}" fill="${c}" opacity="${cevap && !on ? .35 : 1}"/>`; }).join('');
  const tl = [0, 96, 192, 288].map(i => `<text x="${(X0 + i * bw).toFixed(0)}" y="${Y0 + 48}" font-family="JetBrains Mono" font-weight="600" font-size="30" fill="#8B98A9">${trDay(B[i][0])}</text>`).join('');
  const th = `<line x1="${X0}" x2="${X1}" y1="${y(TH)}" y2="${y(TH)}" stroke="#F5B301" stroke-width="6" stroke-dasharray="22 14"/>
    <rect x="${X0}" y="${y(TH) - 74}" width="150" height="60" rx="30" fill="#F5B301"/><text x="${X0 + 75}" y="${y(TH) - 32}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="36" fill="#0B0F14">%2</text>`;
  const badges = cevap ? hit.map((i, k) => { const x = X0 + (i + .4) * bw, yy = y(Math.abs(mv[i])) - 56;
    return `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="34" fill="#F5B301" stroke="#0B0F14" stroke-width="6"/><text x="${x.toFixed(1)}" y="${(yy + 14).toFixed(1)}" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="40" fill="#0B0F14">${k + 1}</text>`; }).join('') : '';
  const chip = (h, v, k) => { const w = 268, x = 60 + k * (w + 18), on = cevap && k === 0, off = cevap && k;
    return `<div class="abs" style="left:${x}px;top:1350px;width:${w}px;height:130px;border-radius:65px;background:${on ? '#F5B301' : '#121A24'};border:5px solid ${on ? '#F5B301' : '#F5B30199'};opacity:${off ? .35 : 1};display:flex;align-items:center;gap:22px;padding-left:16px">
      <div style="width:96px;height:96px;border-radius:48px;background:${on ? '#0B0F14' : '#F5B301'};color:${on ? '#F5B301' : '#0B0F14'};font:900 58px/96px Outfit;text-align:center">${h}</div>
      <div style="font:800 64px Outfit;color:${on ? '#0B0F14' : '#E6EDF3'}">${v}</div></div>`; };
  return HEAD + `<div class="abs" style="inset:0;background:radial-gradient(1100px 900px at 50% 60%,#13202F,#0B0F14 72%)"></div>
  <div class="abs" style="left:60px;top:170px;right:180px">
    ${cevap ? `<div style="font:900 132px/1 Outfit">Cevap <span class="y">A</span></div><div style="font:800 96px/1.05 Outfit;margin-top:14px"><span class="y">5 kez</span> %2'yi aştı</div>`
      : `<div style="font:900 132px/1 Outfit">Tek saatte <span class="y">%2+</span></div><div style="font:900 132px/1.05 Outfit">kaç kez?</div>`}
    <div style="font:600 36px Inter;color:#8B98A9;margin-top:22px">BTC · son 2 hafta · her çubuk 1 saatlik hareket</div></div>
  <svg width="1080" height="1920" viewBox="0 0 1080 1920">${bars}${th}${badges}${tl}</svg>
  ${OPTS.map((v, k) => chip('ABC'[k], v, k)).join('')}` + END_;
}

/* ---------- Yön 2: Sayaç ve büyük yazı (grafik ince şerit, sayım sahnenin merkezi) ---------- */
function yon2(cevap) {
  const X0 = 60, X1 = 900, SY0 = 1110, SY1 = 1250, cl = B.map(b => b[4]), hi = Math.max(...cl), lo = Math.min(...cl);
  const sx = i => X0 + i / (B.length - 1) * (X1 - X0), sy = v => SY1 - (v - lo) / (hi - lo) * (SY1 - SY0);
  const CUR = 0.42, ci = Math.round(CUR * (B.length - 1));
  const path = cl.map((v, i) => (i ? 'L' : 'M') + sx(i).toFixed(1) + ' ' + sy(v).toFixed(1)).join(' ');
  const dots = hit.filter(i => cevap || i <= ci).map(i => `<circle cx="${sx(i).toFixed(1)}" cy="${sy(cl[i]).toFixed(1)}" r="13" fill="#F5B301" stroke="#0B0F14" stroke-width="4"/>`).join('');
  const strip = cevap ? '' : `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#19C37D"/></linearGradient></defs>
    <path d="${path}" fill="none" stroke="#8B98A955" stroke-width="4"/><path d="${path}" fill="none" stroke="url(#gg)" stroke-width="6" style="clip-path:inset(0 ${(1 - CUR) * 100}% 0 0)"/>
    <line x1="${sx(ci)}" x2="${sx(ci)}" y1="${SY0 - 40}" y2="${SY1 + 30}" stroke="#F5B301" stroke-width="5"/>${dots}
    <text x="${X0}" y="${SY1 + 70}" font-family="JetBrains Mono" font-weight="600" font-size="30" fill="#8B98A9">${trDay(B[0][0])}</text><text x="${X1}" y="${SY1 + 70}" text-anchor="end" font-family="JetBrains Mono" font-weight="600" font-size="30" fill="#8B98A9">${trDay(B.at(-1)[0])}</text></svg>`;
  const found = hit.filter(i => i <= ci).length, R = 200, CX = 480, CY = 820, C = 2 * Math.PI * R;
  const ring = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#19C37D"/></linearGradient></defs>
    <circle cx="${CX}" cy="${CY}" r="${R}" fill="#121A24" stroke="#1E2A38" stroke-width="26"/>
    <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="url(#rg)" stroke-width="26" stroke-linecap="round" stroke-dasharray="${(cevap ? 1 : CUR) * C} ${C}" transform="rotate(-90 ${CX} ${CY})"/>
    ${[...Array(cevap ? 5 : found)].map((_, k) => { const a = -Math.PI / 2 + (k + .5) / 5 * 2 * Math.PI * .5 - Math.PI * .25; return `<circle cx="${(CX + Math.cos(a) * (R + 62)).toFixed(1)}" cy="${(CY + Math.sin(a) * (R + 62)).toFixed(1)}" r="16" fill="#F5B301"/>`; }).join('')}</svg>`;
  const num = cevap ? '5' : String(found), rows = hit.map(i => `<div style="display:flex;justify-content:space-between;font:800 40px 'JetBrains Mono';padding:6px 0;border-bottom:2px solid #1E2A38">
      <span>${trDay(B[i][0])} ${trTime(B[i][0])}</span><span style="color:${mv[i] > 0 ? '#19C37D' : '#F0475A'}">${pc(mv[i])}</span></div>`).join('');
  const sq = (h, v, k) => { const on = cevap && k === 0, off = cevap && k;
    return `<div style="flex:1;height:130px;border-radius:30px;background:${on ? '#19C37D' : '#121A24'};border:5px solid ${on ? '#19C37D' : '#2A3748'};opacity:${off ? .35 : 1};display:flex;flex-direction:column;align-items:center;justify-content:center">
      <div style="font:900 56px/1 Outfit;color:${on ? '#0B0F14' : '#F5B301'}">${h}</div><div style="font:800 40px Outfit;color:${on ? '#0B0F14' : '#E6EDF3'};margin-top:4px">${v} kez</div></div>`; };
  return HEAD + `<div class="abs" style="inset:0;background:#0B0F14"></div>
  <div class="abs" style="left:60px;top:160px;right:180px">
    <div style="font:700 46px Inter;color:#8B98A9">${cevap ? 'Son 2 haftada tek saatte' : 'Bitcoin son 2 haftada tek saatte'}</div>
    <div style="font:900 124px/1.05 Outfit;color:#F5B301;letter-spacing:-3px;white-space:nowrap">%2'den fazla</div>
    <div style="font:800 76px/1.1 Outfit">${cevap ? 'tam <span class="g">5 kez</span> oynadı' : 'kaç kez oynadı?'}</div></div>
  ${ring}<div class="abs" style="left:${CX - R}px;top:${CY - 150}px;width:${2 * R}px;text-align:center;font:800 260px/300px 'JetBrains Mono';color:${cevap ? '#19C37D' : '#E6EDF3'}">${num}</div>
  ${cevap ? `<div class="abs" style="left:60px;right:180px;top:1085px">${rows}</div>` : strip}
  <div class="abs" style="left:60px;right:180px;top:${cevap ? 1420 : 1360}px;display:flex;gap:20px">${OPTS.map((v, k) => sq('ABC'[k], v, k)).join('')}</div>` + END_;
}

/* ---------- Yön 3: Uygulama kahraman (gerçek Gogili ekranı tam ekran, üstünde anket kartı) ---------- */
async function yon3(cevap) {
  const bg = await img(cevap ? 'cizim' : 'yaz100'), K = 1080 / 390;
  const marks = cevap ? (geo.marks || []).map(m => `<circle cx="${(m.x * K).toFixed(1)}" cy="${(m.y * K).toFixed(1)}" r="46" fill="none" stroke="#F5B301" stroke-width="9"/>`).join('') : '';
  const row = (h, v, k) => { const on = cevap && k === 0;
    return `<div style="position:relative;height:104px;border-radius:52px;background:${on ? 'linear-gradient(90deg,#22D3EE,#19C37D)' : '#EEF2F6'};display:flex;align-items:center;padding:0 16px;gap:22px;margin-top:18px;opacity:${cevap && k ? .45 : 1}">
      <div style="width:76px;height:76px;border-radius:38px;background:#0B0F14;color:#F5B301;font:900 46px/76px Outfit;text-align:center">${h}</div>
      <div style="font:800 54px Outfit;color:#0B0F14">${v} kez</div>${on ? '<div style="margin-left:auto;margin-right:22px;font:900 56px Outfit;color:#0B0F14">✓</div>' : ''}</div>`; };
  return HEAD + `<img class="abs" src="${bg}" style="left:0;top:0;width:1080px;height:1920px;object-fit:cover;object-position:50% 0">
  <div class="abs" style="inset:0;background:linear-gradient(#0B0F14cc 0,#0B0F1400 24%,#0B0F1400 52%,#0B0F14ee 80%)"></div>
  <svg width="1080" height="1920" viewBox="0 0 1080 1920">${marks}</svg>
  <div class="abs" style="left:60px;right:180px;top:170px;background:#FFFFFF;border-radius:40px 40px 40px 10px;padding:26px 34px;box-shadow:0 20px 60px #0009">
    <div style="font:700 30px Inter;color:#5B6675">${cevap ? 'Gogili saydı' : 'Gogili\'ye yazıldı'}</div>
    <div style="font:800 52px/1.15 Outfit;color:#0B0F14;margin-top:6px">${cevap ? 'Son 2 haftada %2\'yi aşan saat: <span style="color:#19A463">5</span>' : 'Açılış–kapanış farkı %2\'den büyük mumları işaretle'}</div></div>
  <div class="abs" style="left:60px;right:180px;top:${cevap ? 1130 : 1010}px;background:#FFFFFF;border-radius:44px;padding:34px 30px 40px;box-shadow:0 30px 80px #000b">
    <div style="font:900 60px/1.1 Outfit;color:#0B0F14">Tek saatte %2+ hareket<br>kaç kez?</div>
    ${OPTS.map((v, k) => row('ABC'[k], v, k)).join('')}</div>` + END_;
}

const frames = [['yon1-grafik-sahne-ilk-kare', yon1(false)], ['yon1-grafik-sahne-cevap', yon1(true)],
  ['yon2-sayac-ilk-kare', yon2(false)], ['yon2-sayac-cevap', yon2(true)],
  ['yon3-uygulama-anket-ilk-kare', await yon3(false)], ['yon3-uygulama-anket-cevap', await yon3(true)]];
const br = await chromium.launch();
try {
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [n, h] of frames) {
    await pg.setContent(h, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
    const png = await pg.screenshot({ type: 'png' }); await writeFile(`${DIR}/${n}.png`, png);
    const b64 = png.toString('base64'); console.log('KARE-BASLA ' + n); for (let i = 0; i < b64.length; i += 8000) console.log('K:' + b64.slice(i, i + 8000)); console.log('KARE-BITTI');
  }
} finally { await br.close(); }
console.log('VERI:', JSON.stringify({ hit: hit.map(i => [trDay(B[i][0]) + ' ' + trTime(B[i][0]), mv[i].toFixed(2)]), marks: (geo.marks || []).length }));
