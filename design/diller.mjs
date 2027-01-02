// Tasarım dili denemesi (geçici dal): düzen sabit (soru üstte, dev sayaç ortada, kısa kanıt altta, A/B/C), dört ayrı görsel dil.
// Veri: Binance BTCUSDT saatlik, 19 Aralık 09:00 – 2 Ocak 09:00 TR (336 mum), açılış-kapanış farkı %2'yi aşan 5 saat.
import { writeFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const DIR = 'tasarim-dil'; await mkdir(DIR, { recursive: true });
const END = Date.parse('2027-01-02T06:00:00Z');
const B = (await (await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=336&endTime=${END - 1}`)).json()).map(b => [b[0], +b[1], +b[2], +b[3], +b[4]]);
if (B.length !== 336) throw new Error('mum eksik');
const mv = B.map(b => (b[4] / b[1] - 1) * 100), hit = mv.map((v, i) => Math.abs(v) > 2 ? i : -1).filter(i => i >= 0);
if (hit.length !== 5) throw new Error('sayı değişti ' + hit.length);
const trDay = ms => new Date(ms).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short' });
const trTime = ms => new Date(ms).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
const pc = v => (v > 0 ? '+' : '−') + '%' + Math.abs(v).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const OPTS = [5, 8, 11], SCAN = 0.42, ci = Math.round(SCAN * (B.length - 1)), FOUND = hit.filter(i => i <= ci).length;   // ilk kare: tarama %42'de, 2 bulundu
const cl = B.map(b => b[4]), HI = Math.max(...cl), LO = Math.min(...cl);
// kanıt şeridi: kapanış çizgisi ve aşan saatlerin noktaları
function strip({ x0, x1, y0, y1, line, past, dot, dotR = 12, stroke = 4, cursor, upTo = 1, dotStroke = 'none' }) {
  const sx = i => x0 + i / (B.length - 1) * (x1 - x0), sy = v => y1 - (v - LO) / (HI - LO) * (y1 - y0), n = Math.round(upTo * (B.length - 1));
  const d = (a, b) => cl.slice(a, b + 1).map((v, k) => (k ? 'L' : 'M') + sx(a + k).toFixed(1) + ' ' + sy(v).toFixed(1)).join(' ');
  return `<path d="${d(0, B.length - 1)}" fill="none" stroke="${line}" stroke-width="${stroke}" stroke-linejoin="round"/>` +
    (upTo < 1 ? `<path d="${d(0, n)}" fill="none" stroke="${past}" stroke-width="${stroke + 1}" stroke-linejoin="round"/>` + (cursor ? `<line x1="${sx(n)}" x2="${sx(n)}" y1="${y0 - 30}" y2="${y1 + 20}" stroke="${cursor}" stroke-width="5"/>` : '') : '') +
    hit.filter(i => i <= n).map(i => `<circle cx="${sx(i).toFixed(1)}" cy="${sy(cl[i]).toFixed(1)}" r="${dotR}" fill="${dot}" stroke="${dotStroke}" stroke-width="4"/>`).join('');
}
const HEAD = (bg, extra = '') => `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700;800&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;background:${bg};position:relative;font-family:Outfit,Inter,sans-serif}
.a{position:absolute}svg{position:absolute;left:0;top:0}${extra}</style></head><body>`;
const END_ = '</body></html>';
const SVG = c => `<svg width="1080" height="1920" viewBox="0 0 1080 1920">${c}</svg>`;

/* 1) Gazete */
function gazete(cevap) {
  const INK = '#111111', PAPER = '#F3EFE6', AC = '#0E9F63', R = 230, CX = 480, CY = 860;
  const rows = hit.map(i => `<div style="display:flex;justify-content:space-between;font:600 34px/1.15 Inter;padding:4px 0;border-bottom:2px solid ${INK}"><span>${trDay(B[i][0])} · ${trTime(B[i][0])}</span><span style="font-weight:800">${pc(mv[i])}</span></div>`).join('');
  const opt = (k) => { const on = cevap && k === 0;
    return `<div style="flex:1;text-align:center;padding:14px 0;${k ? `border-left:3px solid ${INK};` : ''}background:${on ? INK : 'transparent'};color:${on ? PAPER : INK};opacity:${cevap && k ? .35 : 1}">
      <span style="font:900 60px/1 Outfit">${'ABC'[k]}</span><span style="font:700 44px Inter;margin-left:14px">${OPTS[k]} kez</span></div>`; };
  return HEAD(PAPER, `body{color:${INK}}`) + `
  <div class="a" style="left:60px;right:180px;top:160px;border-top:6px solid ${INK};border-bottom:2px solid ${INK};padding:12px 0;font:800 30px Inter;letter-spacing:5px">SON 2 HAFTA · BTC · SAATLİK MUM</div>
  <div class="a" style="left:60px;right:180px;top:250px;font:900 104px/1.02 Outfit;letter-spacing:-2px">${cevap ? `Tek saatte <span style="color:${AC}">%2+</span>:<br>tam 5 kez.` : `Tek saatte <span style="color:${AC}">%2+</span>.<br>Kaç kez?`}</div>
  ${SVG(`<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="${CX}" cy="${CY}" r="${R + 18}" fill="none" stroke="${AC}" stroke-width="10" stroke-dasharray="${(cevap ? 1 : SCAN) * 2 * Math.PI * (R + 18)} 9999" transform="rotate(-90 ${CX} ${CY})"/>`)}
  <div class="a" style="left:${CX - R}px;top:${CY - 230}px;width:${2 * R}px;text-align:center;font:900 400px/460px Outfit;letter-spacing:-10px">${cevap ? 5 : FOUND}</div>
  <div class="a" style="left:60px;right:180px;top:1140px;border-top:2px solid ${INK}"></div>
  ${cevap ? `<div class="a" style="left:60px;right:180px;top:1140px">${rows}</div>`
    : SVG(strip({ x0: 60, x1: 900, y0: 1170, y1: 1290, line: '#11111140', past: INK, dot: AC, stroke: 3, cursor: AC, upTo: SCAN }))}
  <div class="a" style="left:60px;right:180px;top:${cevap ? 1420 : 1340}px;display:flex;border-top:6px solid ${INK};border-bottom:2px solid ${INK}">${[0, 1, 2].map(opt).join('')}</div>` + END_;
}

/* 2) Afiş */
function afis(cevap) {
  const BG = cevap ? '#19C37D' : '#F5B301', INK = '#0B0F14';
  const opt = k => { const on = cevap && k === 0;
    return `<div style="flex:1;height:150px;background:${on ? '#FFFFFF' : INK};color:${on ? INK : BG};display:flex;align-items:center;justify-content:center;gap:18px;opacity:${cevap && k ? .3 : 1}">
      <span style="font:900 72px Outfit">${'ABC'[k]}</span><span style="font:800 52px Outfit">${OPTS[k]}</span></div>`; };
  return HEAD(BG, `body{color:${INK}}`) + `
  <div class="a" style="left:60px;right:180px;top:170px;font:900 96px/1 Outfit;letter-spacing:-2px">${cevap ? 'Tek saatte %2+' : 'Tek saatte %2+'}</div>
  <div class="a" style="left:60px;right:180px;top:270px;font:900 96px/1 Outfit;letter-spacing:-2px">${cevap ? 'tam' : 'kaç kez?'}</div>
  ${SVG(`<circle cx="470" cy="880" r="400" fill="none" stroke="${INK}" stroke-width="34"/>`)}
  <div class="a" style="left:70px;width:800px;top:${cevap ? 380 : 380}px;text-align:center;font:900 ${cevap ? 900 : 820}px/1000px Outfit;letter-spacing:-30px">${cevap ? '5' : '?'}</div>
  ${SVG(strip({ x0: 60, x1: 900, y0: 1310, y1: 1400, line: INK, past: INK, dot: '#FFFFFF', dotR: 14, stroke: 6, dotStroke: INK }))}
  <div class="a" style="left:60px;right:180px;top:1440px;display:flex;gap:16px">${[0, 1, 2].map(opt).join('')}</div>` + END_;
}

/* 3) Mekanik sayaç (yaprak çeviren tabela) */
function mekanik(cevap) {
  const n = cevap ? 5 : FOUND, digits = ['0', String(n)];
  const flap = (d, x) => `<div class="a" style="left:${x}px;top:590px;width:300px;height:420px;border-radius:26px;background:linear-gradient(#34322F,#262422 49.6%,#121110 50%,#1E1D1B);box-shadow:inset 0 2px 0 #4A4743,0 18px 30px #000c;overflow:hidden">
    <div style="position:absolute;inset:0;text-align:center;font:800 360px/420px Outfit;color:#F2ECDF;text-shadow:0 3px 0 #000">${d}</div>
    <div style="position:absolute;left:0;right:0;top:208px;height:5px;background:#050505;box-shadow:0 1px 0 #5A5650"></div>
    <div style="position:absolute;left:-8px;top:195px;width:22px;height:30px;border-radius:5px;background:linear-gradient(#8E8A83,#4B4843)"></div><div style="position:absolute;right:-8px;top:195px;width:22px;height:30px;border-radius:5px;background:linear-gradient(#8E8A83,#4B4843)"></div></div>`;
  const screw = (x, y) => `<div class="a" style="left:${x}px;top:${y}px;width:28px;height:28px;border-radius:14px;background:radial-gradient(circle at 35% 35%,#E8E2D6,#7D776C 60%,#3B3833);box-shadow:0 2px 4px #000a"></div>`;
  const btn = k => { const on = cevap && k === 0;
    return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;opacity:${cevap && k ? .45 : 1}">
      <div style="width:120px;height:120px;border-radius:60px;background:${on ? 'radial-gradient(circle at 40% 35%,#8CF5C4,#19C37D 55%,#0C6B43)' : 'radial-gradient(circle at 40% 35%,#F7E3A1,#C99A2E 55%,#6E5214)'};box-shadow:${on ? '0 0 40px #19C37Dcc,inset 0 -6px 10px #0006' : '0 10px 0 #3A2C0C,0 18px 24px #000b,inset 0 -6px 10px #0005'};transform:translateY(${on ? 8 : 0}px);display:flex;align-items:center;justify-content:center;font:900 60px Outfit;color:#1A1307">${'ABC'[k]}</div>
      <div style="font:700 38px Inter;color:#E9E2D3;margin-top:18px">${OPTS[k]} kez</div></div>`; };
  const tape = cevap ? `<div class="a" style="left:120px;width:720px;top:1090px;background:#F4F0E6;border-radius:4px;padding:12px 32px;box-shadow:0 14px 30px #000b;transform:rotate(-1.2deg)">
      ${hit.map(i => `<div style="display:flex;justify-content:space-between;font:700 29px/1.2 'JetBrains Mono';color:#2A2620;padding:2px 0;border-bottom:2px dashed #2A262033"><span>${trDay(B[i][0])} ${trTime(B[i][0])}</span><span>${pc(mv[i])}</span></div>`).join('')}</div>`
    : `<div class="a" style="left:120px;width:720px;top:1090px;height:190px;background:#F4F0E6;border-radius:4px;box-shadow:0 14px 30px #000b;transform:rotate(-1.2deg)">${SVG(strip({ x0: 20, x1: 700, y0: 30, y1: 160, line: '#2A262040', past: '#2A2620', dot: '#19C37D', stroke: 4, cursor: '#C2410C', upTo: SCAN }))}</div>`;
  return HEAD('#15130F', 'body{background:radial-gradient(900px 1200px at 50% 45%,#3A342B,#15130F 70%)}') + `
  <div class="a" style="left:60px;right:180px;top:170px;font:800 92px/1.05 Outfit;color:#F2ECDF">Tek saatte %2+<br>${cevap ? 'tam 5 kez.' : 'kaç kez?'}</div>
  <div class="a" style="left:80px;top:500px;width:780px;height:600px;border-radius:40px;background:linear-gradient(#5A5247,#2E2A24);box-shadow:inset 0 3px 0 #8A7F6E,inset 0 -6px 0 #1A1713,0 40px 60px #000d"></div>
  ${screw(104, 524)}${screw(808, 524)}${screw(104, 1048)}${screw(808, 1048)}
  <div class="a" style="left:360px;top:524px;width:220px;height:46px;border-radius:8px;background:linear-gradient(#D9B968,#9C7A2A);box-shadow:inset 0 1px 0 #F6E3A6;font:800 26px Inter;color:#3A2A08;letter-spacing:4px;text-align:center;line-height:46px">SAAT SAYACI</div>
  ${SVG('<defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#19C37D"/></linearGradient></defs><circle cx="740" cy="547" r="20" fill="none" stroke="url(#rg)" stroke-width="9"/>')}
  ${flap(digits[0], 150)}${flap(digits[1], 490)}
  ${tape}
  <div class="a" style="left:60px;right:180px;top:${cevap ? 1370 : 1320}px;display:flex">${[0, 1, 2].map(btn).join('')}</div>` + END_;
}

/* 4) Gogili koyu, süzülmüş */
function koyu(cevap) {
  const R = 300, CX = 480, CY = 860, C = 2 * Math.PI * R;
  const opt = k => { const on = cevap && k === 0;
    return `<div style="flex:1;text-align:center;opacity:${cevap && k ? .28 : 1}"><span style="font:800 64px Outfit;color:${on ? '#19C37D' : '#E6EDF3'}">${'ABC'[k]}</span><span style="font:600 52px Outfit;color:${on ? '#19C37D' : '#8B98A9'};margin-left:16px">${OPTS[k]}</span>
      ${on ? '<div style="width:14px;height:14px;border-radius:7px;background:#19C37D;margin:14px auto 0"></div>' : ''}</div>`; };
  return HEAD('#0B0F14', 'body{color:#E6EDF3}') + `
  <div class="a" style="left:60px;right:180px;top:180px;font:700 80px/1.12 Outfit">Tek saatte <span style="color:#22D3EE">%2+</span><br>${cevap ? 'tam <span style="color:#19C37D">5 kez</span>.' : 'kaç kez?'}</div>
  ${SVG(`<defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#19C37D"/></linearGradient></defs>
    <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#1B2430" stroke-width="14"/>
    <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="url(#rg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(cevap ? 1 : SCAN) * C} ${C}" transform="rotate(-90 ${CX} ${CY})"/>
    ${strip({ x0: 60, x1: 900, y0: 1290, y1: 1370, line: '#2A3645', past: '#8B98A9', dot: '#19C37D', dotR: 10, stroke: 3, upTo: cevap ? 1 : SCAN })}`)}
  <div class="a" style="left:${CX - R}px;top:${CY - 200}px;width:${2 * R}px;text-align:center;font:700 340px/400px Outfit;color:${cevap ? '#19C37D' : '#E6EDF3'}">${cevap ? 5 : FOUND}</div>
  <div class="a" style="left:60px;top:1395px;font:500 32px Inter;color:#8B98A9">${cevap ? hit.map(i => trDay(B[i][0])).filter((v, k, a) => a.indexOf(v) === k).join(' · ') : '19 Ara → 2 Oca · saatlik'}</div>
  <div class="a" style="left:60px;right:180px;top:1460px;display:flex">${[0, 1, 2].map(opt).join('')}</div>` + END_;
}

const frames = [];
for (const [n, f] of [['1-gazete', gazete], ['2-afis', afis], ['3-mekanik-sayac', mekanik], ['4-gogili-koyu-sade', koyu]])
  for (const c of [false, true]) frames.push([`${n}-${c ? 'cevap' : 'ilk-kare'}`, f(c)]);
const br = await chromium.launch();
try {
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [n, h] of frames) {
    await pg.setContent(h, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
    const png = await pg.screenshot({ type: 'png' }); await writeFile(`${DIR}/${n}.png`, png);
    const b64 = png.toString('base64'); console.log('KARE-BASLA ' + n); for (let i = 0; i < b64.length; i += 8000) console.log('K:' + b64.slice(i, i + 8000)); console.log('KARE-BITTI');
  }
} finally { await br.close(); }
console.log('VERI:', JSON.stringify({ found: FOUND, hit: hit.map(i => trDay(B[i][0]) + ' ' + trTime(B[i][0]) + ' ' + mv[i].toFixed(2)) }));
