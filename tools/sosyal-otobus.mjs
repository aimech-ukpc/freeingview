// Otobüs sahnesi denemesi (23 Aralık, Utku: insanlı ortam animasyonu, kendi motorumuzla, seslendirmeye özen).
// Düz renkli çizgi karakterler, seslendirme satır satır üretilir; sahneler her satırın gerçek süresine göre kurulur (ses ve görüntü tam oturur).
// Günlük sıraya girmez; sosyal.yml mod=otobus ile elle çalışır. SEND=1 ve SADECE_OZEL=1 ise yalnız özel sohbete gider.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { audioArgs, PROMO, tts } from './sosyal-tanitim.mjs';
import { DISCLAIMER } from './sosyal-lib.mjs';

const env = (k, d = '') => process.env[k] || d;
const OUT = env('OUT', 'sosyal-cikti'), root = new URL('..', import.meta.url);
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
await mkdir(OUT, { recursive: true });
const sec = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

// 1) Seslendirme: satır satır (ekran yazısı ile söylenen aynı; okunuş için ayrı yazım)
const LINES = [   // 23 Aralık (Utku: "daha yakalayıcı bir giriş"): sona yakın acı an başta (bilinen uyarı), sonra hikâye, sonda yoruma çağıran soru
  { id: 'l1', say: 'Bu uyarıyı tanıyor musun?', show: 'Bu <b>uyarıyı</b> tanıyor musun?' },
  { id: 'l2', say: 'Aynı otobüs, iki yolcu.', show: 'Aynı otobüs. <b>İki yolcu.</b>' },
  { id: 'l3', say: 'Biri çizerken limite takıldı. Fiyat geldi, geçti.', show: 'Biri çizerken <b>limite takıldı.</b>' },
  { id: 'l4', say: 'Öteki, tek cümle yazdı: Yükselen trendi çiz, kesişime alarm kur.', show: 'Öteki <b>tek cümle</b> yazdı.' },
  { id: 'l5', say: 'Sonra telefonu kapattı, müziğine döndü.', show: 'Telefonu kapattı. <b>Müziğine döndü.</b>' },
  { id: 'l6', say: 'Sen hangi koltuktasın?', show: 'Sen hangi koltuktasın? <b>A</b> mı, <b>B</b> mi?' },
  { id: 'l7', say: 'Gogili. Çizim sınırsız ve ücretsiz.', show: '' },
];
const KEY = env('OPENROUTER_KEY'), model = env('TTS_MODEL', 'elevenlabs/eleven-v4-turbo'), voice = env('TTS_VOICE', 'george');
const GAP = 0.15; let t = 0.1;
for (const L of LINES) {
  let v = await tts(KEY, L.say, { model, voice });
  if (!v.audio) v = await tts(KEY, L.say, { model, voice });
  if (!v.audio) throw new Error('Seslendirme üretilemedi: ' + v.why);
  L.f = `${OUT}/${L.id}.mp3`; await writeFile(L.f, v.audio); L.d = sec(L.f); L.at = t; t += L.d + GAP;
  if (L.id === 'l3') t += 0.5; if (L.id === 'l6') t += 0.5;   // sinir anı ve soruya düşünme payı   // sinirli bekleyiş
}
const DUR = Math.ceil(t + 1.2);
const T = Object.fromEntries(LINES.map(L => [L.id, { at: +L.at.toFixed(2), d: +L.d.toFixed(2) }]));
console.log('Zaman çizelgesi:', JSON.stringify(T), 'süre', DUR);

// ses izi: satırlar kendi zamanında + alttan hafif müzik
const music = `${OUT}/muzik.wav`, voiceWav = `${OUT}/ses.wav`, audio = `${OUT}/ses-izi.wav`;
execFileSync('ffmpeg', audioArgs(DUR, null, music, { music: 0.18 }));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...LINES.flatMap(L => ['-i', L.f]), '-filter_complex',
  LINES.map((L, i) => `[${i}]adelay=${Math.round(L.at * 1000)}:all=1[a${i}]`).join(';') + ';' + LINES.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${LINES.length}:normalize=0,apad,atrim=0:${DUR}`, '-ac', '2', '-ar', '44100', voiceWav]);
// efektler: hata vızıltısı, geçiş hışırtısı, A/B balon sesi, yazma tıkırtısı, alarm zili (hepsi üretilmiş, telifsiz)
const S = k => T[k].at, E = k => T[k].at + T[k].d, bt = (a, b) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`;
const buzz = a => `0.22*sgn(sin(2*PI*140*t))*${bt(a, a + .4)}*exp(-4*(t-${a.toFixed(2)}))`;
const whoosh = a => `0.25*(2*random(0)-1)*${bt(a, a + .35)}*sin(PI*(t-${a.toFixed(2)})/0.35)`;
const pop = a => `0.45*sin(2*PI*(700+900*(t-${a.toFixed(2)}))*t)*${bt(a, a + .1)}*exp(-30*(t-${a.toFixed(2)}))`;
const ding = a => `0.32*(sin(2*PI*1318*t)+0.6*sin(2*PI*1760*t))*${bt(a, a + 1)}*exp(-4.5*(t-${a.toFixed(2)}))`;
const tq = S('l4') + T.l4.d * .42, tq1 = E('l4') - .1;
const SFX = [buzz(0.02), whoosh(S('l2') - .12), pop(S('l2') + .35), pop(S('l2') + .6), buzz(S('l3') + T.l3.d * .3), whoosh(S('l4') - .2),
  `0.18*(2*random(1)-1)*${bt(tq, tq1)}*lt(mod(t,0.085),0.012)`, ding(tq1 + .35), whoosh(S('l6') - .15), pop(S('l6') + .25), pop(S('l6') + .45)].join('+');
const sfx = `${OUT}/efekt.wav`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `aevalsrc='${SFX}':s=44100:d=${DUR}`, '-ac', '2', sfx]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', music, '-i', voiceWav, '-i', sfx, '-filter_complex', '[0][1][2]amix=inputs=3:normalize=0,alimiter=limit=0.95,atrim=0:' + DUR, '-ac', '2', audio]);

// 2) Sahne: otobüs içi, iki yolcu (A: kulaklıklı, limit; B: Gogili), telefon yakın çekimleri
const SKIN = '#E8B98F', INK = '#1B2430';
const person = (id, x, o) => `<g id="${id}" transform="translate(${x} 0)">
  <rect x="-125" y="520" width="250" height="430" rx="46" fill="${o.seat}" stroke="${INK}" stroke-width="6"/>
  <rect x="-70" y="900" width="140" height="150" rx="20" fill="#3B4656"/>
  <rect x="-100" y="690" width="200" height="250" rx="60" fill="${o.shirt}" stroke="${INK}" stroke-width="6"/>
  <g id="${id}h">
    <rect x="-22" y="640" width="44" height="60" fill="${SKIN}" stroke="${INK}" stroke-width="6"/>
    <circle cx="-82" cy="590" r="18" fill="${SKIN}" stroke="${INK}" stroke-width="6"/><circle cx="82" cy="590" r="18" fill="${SKIN}" stroke="${INK}" stroke-width="6"/>
    <circle cx="0" cy="580" r="86" fill="${SKIN}" stroke="${INK}" stroke-width="6"/>
    ${o.beanie ? `<path d="M-90 560 Q-90 470 0 470 Q90 470 90 560 Z" fill="${o.hair}" stroke="${INK}" stroke-width="6"/><rect x="-96" y="545" width="192" height="30" rx="14" fill="${o.hair}" stroke="${INK}" stroke-width="6"/><circle cx="0" cy="465" r="16" fill="${o.hair}" stroke="${INK}" stroke-width="6"/>`
      : `<path d="M-86 575 Q-92 490 -20 492 Q40 470 86 520 Q92 548 86 572 Q70 520 30 528 Q-10 540 -50 520 Q-70 540 -86 575 Z" fill="${o.hair}" stroke="${INK}" stroke-width="6"/>`}
    ${o.phones ? `<path d="M-96 590 Q-100 470 0 465 Q100 470 96 590" fill="none" stroke="#222B36" stroke-width="16"/><rect x="-112" y="560" width="34" height="62" rx="14" fill="#F0475A" stroke="${INK}" stroke-width="5"/><rect x="78" y="560" width="34" height="62" rx="14" fill="#F0475A" stroke="${INK}" stroke-width="5"/>` : ''}
    <g id="${id}eN"><ellipse cx="-30" cy="585" rx="9" ry="12" fill="${INK}"/><ellipse cx="30" cy="585" rx="9" ry="12" fill="${INK}"/><path d="M-22 625 Q0 636 22 625" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>
    <g id="${id}eA" opacity="0"><path d="M-50 556 L-14 572 M50 556 L14 572" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><ellipse cx="-30" cy="590" rx="9" ry="10" fill="${INK}"/><ellipse cx="30" cy="590" rx="9" ry="10" fill="${INK}"/><path d="M-26 636 Q0 618 26 636" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/></g>
    <g id="${id}eH" opacity="0"><path d="M-44 588 Q-30 576 -16 588 M16 588 Q30 576 44 588" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M-30 618 Q0 646 30 618" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><ellipse cx="-52" cy="612" rx="14" ry="8" fill="#F29C9C" opacity=".7"/><ellipse cx="52" cy="612" rx="14" ry="8" fill="#F29C9C" opacity=".7"/></g>
  </g>
  <g id="${id}p"><path d="M-80 740 Q-70 800 -20 790 M80 740 Q70 800 20 790" fill="none" stroke="${o.shirt}" stroke-width="40" stroke-linecap="round"/>
    <rect x="-34" y="740" width="68" height="110" rx="12" fill="#0B0F14" stroke="${INK}" stroke-width="5"/><rect x="-26" y="750" width="52" height="88" rx="6" fill="${o.glow}" opacity=".85"/>
    <circle cx="-22" cy="800" r="16" fill="${SKIN}" stroke="${INK}" stroke-width="5"/><circle cx="22" cy="800" r="16" fill="${SKIN}" stroke="${INK}" stroke-width="5"/></g>
  <g id="${id}x" opacity="0"><path d="M-30 760 Q-40 800 -10 830 M30 760 Q40 800 10 830" fill="none" stroke="${o.shirt}" stroke-width="40" stroke-linecap="round"/></g>
</g>`;

const city = [...Array(16)].map((_, i) => { const w = 120 + (i * 37) % 80, h = 120 + (i * 53) % 170, x = i * 170;
  return `<rect x="${x}" y="${520 - h}" width="${w}" height="${h}" fill="${['#8FB3C9', '#A9C4D4', '#7FA2B8'][i % 3]}"/>${[...Array(3)].map((_, k) => `<rect x="${x + 20 + k * 30}" y="${540 - h}" width="16" height="22" fill="#EAF4FA"/>`).join('')}`; }).join('');

const candles = (n, x0, dx, f, w = 24) => [...Array(n)].map((_, i) => { const o = f(i), c = f(i + 1) + (i % 3 === 1 ? 26 : -8), up = c < o, top = Math.min(o, c), h = Math.max(10, Math.abs(c - o)), x = x0 + i * dx;
  return `<line x1="${x}" x2="${x}" y1="${top - 18}" y2="${top + h + 18}" stroke="${up ? '#19C37D' : '#F0475A'}" stroke-width="5"/><rect x="${x - w / 2}" y="${top}" width="${w}" height="${h}" rx="4" fill="${up ? '#19C37D' : '#F0475A'}"/>`; }).join('');
// telefon ekranı: 560×920, sol üst (0,0)
const SA = `<rect width="560" height="920" fill="#151A22"/><text x="30" y="64" font-family="Outfit" font-weight="700" font-size="32" fill="#C9D1DB">BTC/USDT · 4s</text>
  <g>${candles(10, 60, 48, i => 600 - 70 * Math.sin(i * 1.1) - i * 10, 30)}</g>
  <path id="aL1" d="M30 700 L530 520" stroke="#FFB020" stroke-width="6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
  <path id="aL2" d="M30 400 H530" stroke="#4EA1FF" stroke-width="6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
  <path id="aL3" d="M30 640 H300" stroke="#C77DFF" stroke-width="6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
  <g id="aUp" opacity="0"><path d="M500 520 L520 340 L540 190" stroke="#19C37D" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M30 300 H530" stroke="#8B98A9" stroke-width="4" stroke-dasharray="12 10"/><rect x="380" y="170" width="160" height="50" rx="10" fill="#19C37D"/><text x="460" y="205" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="28" fill="#0B0F14">fiyat ↑</text></g>
  <g id="aLim" opacity="0"><rect x="0" y="0" width="560" height="920" fill="#000" opacity=".55"/><rect x="40" y="300" width="480" height="300" rx="26" fill="#fff"/><circle cx="280" cy="360" r="34" fill="#F0475A"/><text x="280" y="374" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="40" fill="#fff">!</text>
    <text x="280" y="440" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="40" fill="#0B0F14">Limitine ulaştın</text><text x="280" y="485" text-anchor="middle" font-family="Inter" font-size="24" fill="#5B6472">Daha fazla çizim için planını yükselt</text>
    <rect x="120" y="515" width="320" height="60" rx="30" fill="#4EA1FF"/><text x="280" y="554" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="28" fill="#fff">Planı yükselt</text></g>`;
const Q1 = 'Yükselen trendi çiz,', Q2 = 'kesişime alarm kur';
const SB = `<rect width="560" height="920" fill="#0B0F14"/><circle cx="50" cy="52" r="16" fill="none" stroke="#22D3EE" stroke-width="6"/><circle cx="64" cy="38" r="5" fill="#19C37D"/><text x="82" y="64" font-family="Outfit" font-weight="700" font-size="32" fill="#E6EDF3">gogili · BTC/USDT</text>
  <g>${candles(10, 60, 48, i => 690 - i * 40 + 30 * Math.sin(i * 1.7), 30)}</g>
  <path id="bTr" d="M40 740 L540 300" stroke="#22D3EE" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
  <g id="bBell" opacity="0" transform="translate(470 330)"><circle r="40" fill="#F5B301"/><path d="M-16 10 Q-16 -22 0 -22 Q16 -22 16 10 Z M-22 10 H22 M-6 18 H6" stroke="#0B0F14" stroke-width="5" fill="#0B0F14"/></g>
  <g id="bToast" opacity="0"><rect x="30" y="100" width="500" height="80" rx="20" fill="#19C37D"/><text x="280" y="150" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="30" fill="#0B0F14">Kesişim alarmı kuruldu</text></g>
  <rect x="24" y="760" width="512" height="130" rx="30" fill="#121A24" stroke="#22D3EE" stroke-width="3"/>
  <text font-family="Inter" font-weight="600" font-size="32" fill="#E6EDF3"><tspan id="bq1" x="50" y="815"></tspan><tspan id="bq2" x="50" y="860"></tspan></text>`;
const phoneBig = (id, screen) => `<g id="${id}" opacity="0"><g transform="translate(250 660)"><rect x="-20" y="-20" width="600" height="960" rx="60" fill="#0B0F14" stroke="#2A3442" stroke-width="8"/>
  <svg x="0" y="0" width="560" height="920" viewBox="0 0 560 920"><clipPath id="${id}c"><rect width="560" height="920" rx="40"/></clipPath><g clip-path="url(#${id}c)">${screen}</g></svg></g></g>`;

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Inter:wght@400;600&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;background:#F3EBDD;position:relative;font-family:Outfit,Inter,sans-serif}
#cap{position:absolute;left:50px;right:50px;top:140px;text-align:center;z-index:3}
#cap b{background:#F5B301;border-radius:12px;padding:0 10px}
#cap span{display:inline-block;background:#fff;color:#0B0F14;font-weight:800;font-size:72px;line-height:1.18;padding:16px 30px;border-radius:24px;box-shadow:0 8px 0 #0B0F1422;opacity:0}
#end{position:absolute;inset:0;background:radial-gradient(circle at 50% 38%,#122033,#0B0F14 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 80px 200px;text-align:center;opacity:0;z-index:4}
#end svg{height:150px;width:auto}#end .tag{font-weight:700;font-size:58px;color:#E6EDF3}#end .free{font-weight:800;font-size:60px;color:#19C37D}#end .url{font-weight:800;font-size:84px;color:#22D3EE}#end .note{color:#8B98A9;font-size:30px;font-family:Inter}
</style></head><body>
<div id="cap">${LINES.slice(0, 6).map(L => `<span id="c${L.id}">${L.show}</span>`).join('')}</div>
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="world">
  <rect x="-400" y="380" width="1880" height="1200" fill="#E7DCC8"/>
  <rect x="-400" y="430" width="1880" height="470" fill="#BFE3F2"/>
  <g id="city" transform="translate(0 380)">${city}<g transform="translate(2720 0)">${city}</g></g>
  ${[-260, 100, 460, 820, 1180].map(x => `<rect x="${x}" y="420" width="40" height="490" fill="#5B6472"/>`).join('')}
  <rect x="-400" y="890" width="1880" height="40" fill="#5B6472"/><rect x="-400" y="1420" width="1880" height="200" fill="#9AA3AE"/>
  <rect x="525" y="380" width="30" height="1060" fill="#F5B301" stroke="#1B2430" stroke-width="5"/>
  <g transform="translate(0 390)">${person('A', 290, { seat: '#2F6FB5', shirt: '#E2574C', hair: '#3A2A20', phones: true, glow: '#7FB7FF' })}${person('B', 800, { seat: '#2F6FB5', shirt: '#3FA37C', hair: '#F5B301', beanie: true, glow: '#22D3EE' })}</g>
  <g id="steam" opacity="0" transform="translate(290 390)"><path d="M-60 470 q-10 -30 10 -50 M0 455 q-10 -30 10 -50 M60 470 q-10 -30 10 -50" stroke="#F0475A" stroke-width="9" fill="none" stroke-linecap="round"/></g>
  <g id="pA" transform="translate(290 800)" opacity="0"><g id="pAs"><circle r="54" fill="#E2574C" stroke="#1B2430" stroke-width="7"/><text y="22" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="64" fill="#fff">A</text></g></g>
  <g id="pB" transform="translate(800 800)" opacity="0"><g id="pBs"><circle r="54" fill="#3FA37C" stroke="#1B2430" stroke-width="7"/><text y="22" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="64" fill="#fff">B</text></g></g>
  <g id="notes" transform="translate(800 390)" opacity="0"><text id="n1" x="90" y="470" font-size="70" fill="#1B2430">♪</text><text id="n2" x="-140" y="440" font-size="60" fill="#1B2430">♫</text></g>
 </g>
 <rect id="dim" x="0" y="0" width="1080" height="1920" fill="#0B0F14" opacity="0"/>
 <rect id="red" x="0" y="0" width="1080" height="1920" fill="#F0475A" opacity="0"/>
 ${phoneBig('PA', SA)}${phoneBig('PB', SB)}
</svg>
<div id="end">${wordmark}<div class="tag">Grafiğe Türkçe yaz, yapay zekâ çizsin.</div><div class="free">Çizim sınırsız ve ücretsiz</div><div class="url">gogili.app</div><div class="note">${DISCLAIMER}</div></div>
<script>
const T=${JSON.stringify(T)},$=i=>document.getElementById(i),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(t,a,b)=>{const p=cl((t-a)/(b-a));return p<.5?4*p*p*p:1-(-2*p+2)**3/2;};
const s=k=>T[k].at,e=k=>T[k].at+T[k].d, Q1=${JSON.stringify(Q1)}, Q2=${JSON.stringify(Q2)};
const pk=(t,a)=>t>=a?1+0.55*Math.exp(-9*(t-a))*Math.sin(16*(t-a)):0;   // balon zıplaması
const cam=(t)=>{ // [başlangıç, fx, fy, ölçek]: her geçiş 0,5 sn
  const K=[[0,330,1010,1.45],[s('l2')-.12,540,1000,1.0],[s('l3')-.1,330,1010,1.45],[s('l4')-.15,780,1010,1.45],[s('l5')+T.l5.d*.55,560,1000,1.1],[s('l6')-.15,540,1000,1.0]];
  let c=K[0].slice(1); for(const k of K.slice(1)) if(t>=k[0]){const p=ease(t,k[0],k[0]+.5); c=c.map((v,j)=>v+(k[j+1]-v)*p);}
  for(const a of [s('l2')-.12,s('l6')-.15]) if(t>=a&&t<a+.6) c[2]*=1+0.22*(1-ease(t,a,a+.45));   // giriş vuruşu
  return c; };
window.frame=t=>{
  const pa1=s('l3')+T.l3.d*.78, angryShake=t>pa1&&t<pa1+.6;
  const [fx,fy,sc]=cam(t), shake=angryShake?Math.sin(t*80)*8:0;
  $('world').setAttribute('transform','translate('+(540+shake)+' 1000) scale('+sc+') translate('+(-fx)+' '+(-fy)+')');
  $('city').setAttribute('transform','translate('+(-(t*140)%2720)+' 380)');
  ${JSON.stringify(LINES.slice(0, 6).map(L => L.id))}.forEach(k=>{const on=(k==='l1'&&t<e(k)+.25)||t>=s(k)-.05&&t<e(k)+.25||(k==='l6'&&t>=s(k)-.05&&t<s('l7')-.1);const el=$('c'+k);el.style.display=on?'inline-block':'none';el.style.opacity=on?1:0;
    el.style.transform=on?'scale('+(1+0.12*(1-ease(t,s(k)-.05,s(k)+.15)))+')':'';});
  // A telefonu: kanca (0 → l2) ve l3 başı → l3 sonu
  const hook=t<s('l2')-.12, pa0=s('l3')+.1, inA=hook||(t>=pa0&&t<pa1);
  $('PA').setAttribute('opacity',hook?1:inA?ease(t,pa0,pa0+.25):(t>=pa1&&t<pa1+.25?1-ease(t,pa1,pa1+.25):0));
  const k=hook?1+0.2*(1-ease(t,0,.25)):1, sx=t<.45?Math.sin(t*90)*14*(1-t/.45):0;
  $('PA').setAttribute('transform','translate('+(540+sx)+' 1130) scale('+k+') translate(-540 -1130)');
  ['aL1','aL2','aL3'].forEach(q=>$(q).style.strokeDashoffset=0);
  $('aLim').setAttribute('opacity',hook||(t>=pa0&&t<s('l3')+T.l3.d*.48)?1:0);
  $('aUp').setAttribute('opacity',t>=s('l3')+T.l3.d*.48&&!hook?ease(t,s('l3')+T.l3.d*.48,s('l3')+T.l3.d*.48+.3):0);
  $('red').setAttribute('opacity',Math.max(t<.5?0.4*(1-t/.5):0, t>=s('l3')+T.l3.d*.3&&t<s('l3')+T.l3.d*.3+.4?0.3*(1-(t-s('l3')-T.l3.d*.3)/.4):0));
  // A yüzü: limitten sonra sinirli
  const ang=t>=pa0; $('AeN').setAttribute('opacity',ang?0:1);$('AeA').setAttribute('opacity',ang?1:0);
  $('steam').setAttribute('opacity',t>pa1?(.6+.4*Math.sin(t*12)):0);
  $('Ah').setAttribute('transform',angryShake?'translate('+Math.sin(t*70)*6+' 0)':'');
  // B telefonu: l4
  const pb0=s('l4')+.3, pb1=e('l4')+.3, tq=s('l4')+T.l4.d*.42, tq1=e('l4')-.1;
  $('PB').setAttribute('opacity',ease(t,pb0,pb0+.25)*(1-ease(t,pb1,pb1+.25)));
  const n=Math.round(cl((t-tq)/(tq1-tq))*(Q1.length+Q2.length)); $('bq1').textContent=Q1.slice(0,n); $('bq2').textContent=n>Q1.length?Q2.slice(0,n-Q1.length):'';
  $('bTr').style.strokeDashoffset=1-ease(t,tq1-.1,tq1+.4);
  $('bBell').setAttribute('opacity',ease(t,tq1+.35,tq1+.5)); $('bBell').setAttribute('transform','translate(470 330) rotate('+(t>tq1+.35&&t<tq1+1?Math.sin(t*40)*16:0)+')');
  $('bToast').setAttribute('opacity',ease(t,tq1+.5,tq1+.65));
  $('dim').setAttribute('opacity',.55*Math.max(Number($('PA').getAttribute('opacity')),Number($('PB').getAttribute('opacity'))));
  // B keyif
  const chill=t>=s('l5')+T.l5.d*.3; $('Bp').setAttribute('opacity',chill?0:1); $('Bx').setAttribute('opacity',chill?1:0);
  $('BeN').setAttribute('opacity',chill?0:1); $('BeH').setAttribute('opacity',chill?1:0);
  $('Bh').setAttribute('transform',chill?'rotate('+(Math.sin(t*6)*4)+' 0 640)':'');
  $('notes').setAttribute('opacity',chill?1:0); $('n1').setAttribute('y',470-((t*60)%60)); $('n2').setAttribute('y',440-((t*50+20)%60));
  // A / B balonları: tanıtımda ve sonda soru
  const lab=(t>=s('l2')+.35&&t<s('l3')-.1)||(t>=s('l6')+.25&&t<s('l7')-.1);
  $('pA').setAttribute('opacity',lab?1:0); $('pB').setAttribute('opacity',lab?1:0);
  const a0=t>=s('l6')?s('l6')+.25:s('l2')+.35, b0=t>=s('l6')?s('l6')+.45:s('l2')+.6, big=t>=s('l6')?1.5:1;
  $('pAs').setAttribute('transform','scale('+big*Math.max(.01,pk(t,a0))+')'); $('pBs').setAttribute('transform','scale('+big*Math.max(.01,pk(t,b0))+')');
  // kapanış
  $('end').style.opacity=ease(t,s('l7')-.15,s('l7')+.2);
};
window.frame(0);
</script></body></html>`;
await writeFile(`${OUT}/sahne.html`, html);

// 3) Kareler → video
const mp4 = `${OUT}/video.mp4`, b = await chromium.launch();
try {
  const pg = await b.newPage({ viewport: { width: PROMO.w, height: PROMO.h }, deviceScaleFactor: 1 });
  await pg.setContent(html, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(PROMO.fps), '-c:v', 'mjpeg', '-i', '-', '-i', audio, '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))); });
  for (let f = 0; f < PROMO.fps * DUR; f++) { await pg.evaluate(x => window.frame(x), f / PROMO.fps);
    if (!ff.stdin.write(await pg.screenshot({ type: 'jpeg', quality: 92 }))) await once(ff.stdin, 'drain'); }
  ff.stdin.end(); await done;
} finally { await b.close(); }
console.log(`Video: ${mp4}, ${DUR} sn`);

// önizleme panosu
const L = k => T[k], ts = [0.15, 0.9, L('l2').at + .7, L('l3').at + L('l3').d * .3, L('l3').at + L('l3').d * .65, L('l3').at + L('l3').d + .3, L('l4').at + L('l4').d * .6, L('l4').at + L('l4').d + .5, L('l5').at + L('l5').d * .8, L('l6').at + .8, L('l7').at + .8].map(x => +x.toFixed(2));
const W = 220, cells = ts.map((x, i) => { const f = `${OUT}/k${i}.jpg`; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(x), '-i', mp4, '-frames:v', '1', '-vf', `scale=${W}:-2`, f]); return f; });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...cells.flatMap(f => ['-i', f]), '-filter_complex', cells.map((_, i) => `[${i}]`).join('') + `hstack=inputs=${cells.length}`, '-frames:v', '1', '-q:v', '5', `${OUT}/pano.jpg`]);
const pb = (await readFile(`${OUT}/pano.jpg`)).toString('base64');
console.log('PANO-BASLA'); for (let i = 0; i < pb.length; i += 4000) console.log('P:' + pb.slice(i, i + 4000)); console.log('PANO-BITTI');

// açıklama ve gönderim
const tt = ['Bu uyarıyı tanıyor musun? Aynı otobüs, iki yolcu.', 'Gogili\'de grafiğe Türkçe yaz, yapay zekâ çizsin. Çizim sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
  'Sen hangi koltuktasın, A mı B mi? Yorumlara yaz.', DISCLAIMER, '', '#kripto #yapayzeka #trader #grafik #otobüs'].join('\n');
await writeFile(`${OUT}/metin-tiktok.txt`, tt); console.log('\nTikTok:\n' + tt);
async function tg(method, chat, fields = {}, file) {
  const fd = new FormData(); fd.set('chat_id', chat); for (const [k, v] of Object.entries(fields)) fd.set(k, String(v));
  if (file) fd.set(file.field, new Blob([file.data], { type: file.type }), file.name);
  const j = await (await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/${method}`, { method: 'POST', body: fd })).json().catch(() => ({}));
  if (!j.ok) throw new Error(`Telegram ${method}: ` + (j.description ?? '?'));
}
const me = env('TG_OZEL_CHAT_ID');
if (env('SEND') !== '1') console.log('Gönderim kapalı (SEND=1 değil): yalnızca üretildi.');
else if (env('SADECE_OZEL') !== '1') console.log('::warning::Deneme yalnız özel sohbete gider; gönderilmedi.');
else if (!me || !env('TG_BOT_TOKEN')) console.log('::warning::TG_BOT_TOKEN ve TG_OZEL_CHAT_ID yok; gönderilmedi.');
else {
  await tg('sendVideo', me, { caption: `Otobüs sahnesi denemesi (${DUR} sn, sesli). Sıradaki mesaj TikTok açıklaması.`, width: PROMO.w, height: PROMO.h, supports_streaming: true },
    { field: 'video', data: await readFile(mp4), type: 'video/mp4', name: 'gogili-otobus.mp4' });
  await tg('sendMessage', me, { text: tt });
  console.log('Otobüs videosu ve açıklaması özel sohbete gönderildi.');
}
