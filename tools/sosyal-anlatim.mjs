// Çizimli anlatım: hikâye ve ardından Gogili bölümü, tüm ekranı kaplayan düz çizimlerle ve kelime kelime ilerleyen altyazıyla anlatılır.
// Yapay zekâ videosu değil, koddan çizilen animasyon (ek ücret yok). drawnHtml tam sayfa üretir (window.frame(t)), tools/sosyal.mjs bunu kareler hâlinde videoya döker.
// Sahneler metindeki anahtar kelimelere bağlanır (ör. "pizza" denince kutular düşer); kelime bulunamazsa eşit aralıkla gelir, isteğe bağlı sahne hiç gelmez.
// Çizim öğeleri bildirimseldir: data-in (sahne), data-fx (efekt), data-d (gecikme), data-t (süre), data-out / data-outfx / data-od (çıkış), data-dim (soluklaşma).
import { esc, DISCLAIMER, base } from './sosyal-lib.mjs';
import { SERI_DRAWN, pill } from './sosyal-seri.mjs';
import { outroFor } from './sosyal-kapanis.mjs';
import { AI_FREE } from './sosyal-lib.mjs';
import { INK, PAPER, WH, YL, GN, RD, CY, GY, LG, SW, FONT, T, a, coin, panel, cal, building, arrow, doc, stamp, line, dot, candle, cube } from './sosyal-kalem.mjs';

/* Kelime zamanları: ses dosyası kelime zamanı vermediği için karakter oranıyla (seslendirme düz hızda okunur) */
export function wordTimes(script, voiceSec, voiceAt = 0.5) {
  const words = [], re = /\S+/g, total = script.length || 1, sec = voiceSec || script.length / 15;
  for (let m; (m = re.exec(script));) words.push({ w: m[0], t: voiceAt + sec * m.index / total, e: voiceAt + sec * (m.index + m[0].length) / total });
  return words;
}

/* Altyazı satırları: en çok ~22 karakter, cümle sonunda yeni satır */
export function captionChunks(words, max = 22) {
  const out = []; let cur = [];
  const len = c => c.reduce((n, x) => n + x.w.length + 1, 0);
  for (const w of words) {
    if (cur.length && len(cur) + w.w.length > max) { out.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?]$/.test(w.w)) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out.map(c => ({ t: c[0].t, e: c[c.length - 1].e, words: c }));
}

const low = w => w.w.toLocaleLowerCase('tr').replace(/^["'“‘(]+/, '');

/* Hikâye sahnelerinin başlangıçları: her sahnenin cue'su metinde ilk geçtiği kelimenin zamanı; bulunamazsa eşit aralık. Sırası korunur. */
export function sceneCues(scenes, words, until, start = 0.3, { maxGap = 5 } = {}) {
  const n = scenes.length, even = i => start + (until - start) * i / n;
  // kanca cümlesi sonraki sahnelerin kelimelerini erken söyler, o yüzden atlanır; uzun kancada ekranı maxGap canlı tutar
  const hook = words.find(w => /[.!?]$/.test(w.w)), skip = hook ? hook.e - 0.8 : start;
  let from = Math.max(-1, skip), prev = start;
  return scenes.map((s, i) => {
    if (i === 0) return start;
    const w = s.cue ? words.find(x => x.t > from + 0.8 && x.t < until - 1 && s.cue.test(low(x))) : null;
    if (!w && s.opt) return null;                                                      // isteğe bağlı sahne: kelimesi geçmiyorsa hiç gelmez
    const want = Math.min(w ? w.t - 0.15 : even(i), Math.max(prev + maxGap, i === 1 && hook ? hook.e + 0.1 : 0));  // kanca bitmeden ikinci sahne gelmez                  // ekran uzun süre donmasın
    return (from = prev = Math.max(prev + (i > 1 ? 1.6 : 0.8), want));
  });
}

/* Gogili bölümünün sahneleri: köprü cümlesinde (from–to arası) kelimeye bağlı, en az 1,4 sn arayla */
export function productCues(scenes, words, from, to) {
  const n = scenes.length; let last = from;
  return scenes.map((s, i) => {
    if (i === 0) return from;
    const w = words.find(x => x.t > last + 1.2 && x.t < to - 0.6 && s.cue.test(low(x)));
    return (last = Math.max(last + 1.4, w ? w.t - 0.15 : from + (to - from) * i / n));
  });
}

/* ───── Çizim yardımcıları (tüm çizimler 1080×820 alanda) ───── */

const fmtUsd = v => v >= 1e9 ? `≈ ${(v / 1e9).toFixed(1).replace('.', ',')} milyar $` : v >= 1e6 ? `≈ ${Math.round(v / 1e6)} milyon $` : `≈ ${Math.round(v).toLocaleString('tr-TR')} $`;
const px = v => v >= 1000 ? Math.round(v).toLocaleString('tr-TR') : v.toLocaleString('tr-TR', { maximumFractionDigits: v >= 10 ? 1 : 4 });
const say1 = v => Math.abs(v).toFixed(1).replace('.', ',');
const NAMES = { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP', DOGE: 'Dogecoin' };

/* ───── Hikâyelerin çizimleri ───── */
const PIZZA = () => {
  const pile = [[505, 604], [569, 604], [633, 604], [697, 604], [537, 548], [601, 548], [665, 548], [569, 492], [633, 492], [601, 436]];
  return `
  <g${a('masa', 'rise', { out: 'grafik' })}><rect x="70" y="640" width="940" height="26" rx="8" fill="#C8925F" ${SW}/><rect x="120" y="666" width="24" height="130" fill="#A87446" ${SW}/><rect x="936" y="666" width="24" height="130" fill="#A87446" ${SW}/></g>
  <g${a('masa', 'rise', { d: .1, out: 'grafik' })}><path d="M100 640 L450 640 L420 604 L130 604 Z" fill="#B8C2CE" ${SW}/>
   <rect x="140" y="350" width="270" height="254" rx="14" fill="#2A3442" ${SW}/><rect x="158" y="368" width="234" height="214" rx="4" fill="#E9F6FA"/>
   <rect x="174" y="386" width="100" height="16" rx="8" fill="${CY}"/>
   ${[[420, 196], [450, 166], [480, 200], [510, 124]].map(([y, w], i) => `<rect${a('masa', 'growx', { d: .5 + i * .35, t: .4 })} x="174" y="${y}" width="${w}" height="13" rx="6" fill="${GY}"/>`).join('')}
   <rect${a('masa', 'blink', { d: .2 })} x="174" y="540" width="14" height="22" fill="${INK}"/></g>
  <g${a('pizza', 'drop', { out: 'grafik' })}><rect x="740" y="586" width="250" height="52" rx="6" fill="#F7E7C6" ${SW}/><path d="M805 612 h120" stroke="${RD}" stroke-width="8" stroke-linecap="round"/></g>
  <g${a('pizza', 'drop', { d: .25, out: 'grafik' })}><rect x="752" y="530" width="226" height="52" rx="6" fill="#F7E7C6" ${SW}/><path d="M838 538 L865 576 L892 538 Z" fill="${YL}" stroke="${INK}" stroke-width="4"/><circle cx="857" cy="549" r="5" fill="${RD}"/><circle cx="874" cy="553" r="5" fill="${RD}"/></g>
  ${[800, 900].map((x, i) => `<path${a('pizza', 'steam', { d: .8 + i * .3, out: 'grafik' })} d="M${x} 510 q-16 -26 0 -52 q16 -26 0 -52" fill="none" stroke="${GY}" stroke-width="7" stroke-linecap="round"/>`).join('')}
  ${pile.map(([x, y], i) => `<g${a('pizza', 'drop', { d: .55 + i * .12, t: .45, out: 'grafik' })}>${coin(x, y, 31)}</g>`).join('')}
  <g${a('etiket', 'pop wobble', { out: 'grafik' })}><g transform="translate(520 180)"><path d="M0 0 L190 0 L226 48 L190 96 L0 96 Z" fill="${GN}" ${SW}/><circle cx="190" cy="48" r="10" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>${T(92, 66, '41 $', 56)}</g></g>
  <g${a('grafik', 'rise', { dim: 'gun' })}>${panel(80, 50, 920, 690)}<path d="M130 640 H950" stroke="${LG}" stroke-width="5"/>${T(130, 700, '2010', 40, '#6B7584', 'start')}${T(950, 700, 'bugün', 40, '#6B7584', 'end')}
   <g${a('grafik', 'draw', { d: .2, t: 1.8 })}>${line([[140, 620], [230, 612], [300, 590], [370, 520], [420, 552], [500, 430], [560, 470], [640, 330], [700, 380], [770, 250], [830, 300], [890, 160], [940, 120]], GN, 12, 'pzl')}</g>
   <g${a('grafik', 'follow', { d: .2, t: 1.8, path: 'pzl' })}>${coin(0, 0, 30)}</g></g>
  <g${a('gun', 'pop')}>${cal(540, 400, 'MAYIS', '22', 340)}<path d="M650 500 L688 556 L726 500 Z" fill="${YL}" stroke="${INK}" stroke-width="5"/><circle cx="676" cy="515" r="7" fill="${RD}"/><circle cx="700" cy="521" r="7" fill="${RD}"/></g>`;
};

const GENESIS = () => {
  const links = (x1, x2, y) => `<path d="M${x1} ${y} H${x2}" stroke="${INK}" stroke-width="10" stroke-dasharray="26 16" stroke-linecap="round"/>`;
  return `
  <g${a('blok', 'pop breathe', { out: 'gazete' })}>${cube(270, 240, 190)}<g${a('sifir', 'pop')}>${T(188, 470, '0', 150)}</g></g>
  ${[[590, 1], [780, 2], [950, 3]].map(([x, n], i) => `<g${a('sifir', 'slideR', { d: .2 + i * .2, out: 'gazete' })}>${links(x - 150, x - 85, 380)}${cube(x, 330, 80, '#FBF8F2', '#E3DACB', '#CFC5B3')}${T(x - 35, 440, String(n), 54, '#8A8170')}</g>`).join('')}
  <g${a('gazete', 'pop', { out: 'kurtarma' })}><g transform="translate(540 400) rotate(-4)">${panel(-330, -300, 660, 600)}
   <text x="0" y="-205" text-anchor="middle" font-family="DejaVu Serif,Georgia,serif" font-weight="700" font-size="76" fill="${INK}">The Times</text>
   <path d="M-290 -170 H290 M-290 -158 H290" stroke="${INK}" stroke-width="4"/>${T(0, -112, '3 OCAK 2009', 30, '#6B7584')}
   <rect${a('gazete', 'fade', { d: .5, t: .6 })} x="-300" y="-92" width="600" height="96" rx="10" fill="${YL}" fill-opacity=".45"/>
   <rect x="-290" y="-80" width="580" height="30" rx="6" fill="${INK}"/><rect x="-290" y="-34" width="420" height="30" rx="6" fill="${INK}"/>
   ${[0, 1].map(c => [...Array(6)].map((_, i) => `<rect x="${-290 + c * 300}" y="${40 + i * 38}" width="${i === 5 ? 160 : 270}" height="14" rx="7" fill="${LG}"/>`).join('')).join('')}</g></g>
  <g${a('kurtarma', 'rise', { out: 'zincir' })}>${building(330, 290, 420, 460, 'BANKA')}</g>
  <g${a('kurtarma', 'drop', { d: .4, out: 'zincir' })}><g transform="translate(540 190)"><circle r="110" fill="none" stroke="${RD}" stroke-width="44"/><circle r="110" fill="none" stroke="${WH}" stroke-width="44" stroke-dasharray="58 115"/><circle r="132" fill="none" stroke="${INK}" stroke-width="6"/><circle r="88" fill="none" stroke="${INK}" stroke-width="6"/></g></g>
  <g${a('kurtarma', 'pop', { d: .9, out: 'zincir' })}><g transform="translate(830 170)"><circle r="70" fill="${YL}" ${SW}/>${T(0, 22, '2.', 66)}</g></g>
  <g${a('zincir', 'pop')}>${cube(290, 240, 170)}${T(216, 456, '0', 136)}</g>
  <g${a('zincir', 'slideR', { d: .3 })}>${links(470, 620, 420)}<g transform="translate(790 400) rotate(6)">${panel(-150, -130, 300, 260)}<text x="0" y="-66" text-anchor="middle" font-family="DejaVu Serif,Georgia,serif" font-weight="700" font-size="42" fill="${INK}">The Times</text><rect x="-115" y="-34" width="230" height="22" rx="5" fill="${INK}"/>${[0, 1, 2].map(i => `<rect x="-115" y="${12 + i * 32}" width="230" height="12" rx="6" fill="${LG}"/>`).join('')}</g></g>`;
};

const HODL = () => `
  <g${a('dusus', 'rise', { dim: 'forum' })}>${panel(80, 40, 920, 400)}<g${a('dusus', 'draw', { d: .2, t: 1.4 })}>${line([[130, 110], [250, 130], [330, 120], [420, 200], [480, 180], [600, 300], [680, 280], [800, 380], [950, 400]], RD, 12)}</g>
   <g${a('dusus', 'pop', { d: 1.3 })}>${arrow(860, 110, 930, 250)}</g></g>
  <g${a('forum', 'rise')}><g transform="translate(110 300)">${panel(0, 0, 760, 330)}<circle cx="70" cy="70" r="36" fill="${LG}" ${SW}/><rect x="130" y="48" width="200" height="18" rx="9" fill="${GY}"/><rect x="130" y="80" width="120" height="14" rx="7" fill="${LG}"/>
   <text${a('forum', 'type', { d: .4, t: 1.2 })} x="40" y="190" ${FONT} font-size="78" fill="${INK}">I AM HODLING</text>
   ${[0, 1].map(i => `<rect x="40" y="${232 + i * 34}" width="${i ? 420 : 640}" height="16" rx="8" fill="${LG}"/>`).join('')}</g></g>
  <g${a('viski', 'pop wobble')}><g transform="translate(930 640)"><path d="M-70 -110 L70 -110 L58 60 L-58 60 Z" fill="#FFFFFF" fill-opacity=".7" ${SW}/><path d="M-63 -20 L63 -20 L58 60 L-58 60 Z" fill="#D98E2B"/><rect x="-40" y="-52" width="38" height="38" rx="6" fill="#EAF7FB" stroke="${INK}" stroke-width="4" transform="rotate(14)"/><rect x="8" y="-46" width="36" height="36" rx="6" fill="#EAF7FB" stroke="${INK}" stroke-width="4" transform="rotate(-10)"/><path d="M-70 -110 L70 -110 L58 60 L-58 60 Z" fill="none" ${SW}/></g></g>
  <g${a('slogan', 'draw', { t: .8 })}><ellipse cx="560" cy="465" rx="230" ry="72" fill="none" stroke="${RD}" stroke-width="10" transform="rotate(-3 560 465)"/></g>
  <g${a('slogan', 'stamp', { d: .7 })}>${stamp(520, 740, 'HODL', GN, -8, 100)}</g>`;

const MTGOX = () => `
  <g${a('borsa', 'rise breathe', { dim: 'kayip' })}>${building(290, 70, 500, 640, 'MT. GOX')}<rect x="480" y="470" width="120" height="200" rx="8" fill="#5B4636" ${SW}/></g>
  <g${a('durdu', 'draw', { t: .7, dim: 'kayip' })}><path d="M440 520 Q540 590 640 520 M440 600 Q540 670 640 600" fill="none" stroke="#6B7584" stroke-width="14" stroke-linecap="round" stroke-dasharray="22 10"/></g>
  <g${a('durdu', 'drop', { d: .5, dim: 'kayip' })}><g transform="translate(540 600)"><path d="M-40 -40 V-80 a40 40 0 0 1 80 0 V-40" fill="none" stroke="${INK}" stroke-width="16"/><rect x="-64" y="-46" width="128" height="104" rx="16" fill="${YL}" ${SW}/><circle cx="0" cy="0" r="12" fill="${INK}"/><rect x="-5" y="0" width="10" height="30" fill="${INK}"/></g></g>
  <g${a('durdu', 'stamp', { d: 1, out: 'kayip' })}>${stamp(540, 280, 'KAPALI', RD, -8, 70)}</g>
  ${[[380, 380], [470, 330], [560, 360], [650, 320], [730, 380], [430, 440], [610, 430], [520, 410]].map(([x, y], i) => `<g${a('kayip', 'pop', { d: i * .12, out: 'kayip', od: .6 + i * .12, outfx: 'up' })}>${coin(x, y, 38)}</g>`).join('')}
  <g${a('kayip', 'pop', { d: 1.4 })}>${T(540, 420, '?', 260, RD)}</g>
  <g${a('bekle', 'pop flip', { o: '900 600' })}><g transform="translate(900 600)"><path d="M-70 -120 H70 M-70 120 H70" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M-56 -112 Q-56 -20 0 0 Q56 -20 56 -112 Z M-56 112 Q-56 20 0 0 Q56 20 56 112 Z" fill="#EAF7FB" ${SW}/><path d="M-36 100 Q0 40 36 100 Z" fill="${YL}"/></g></g>`;

const KARA = () => {
  const dom = [...Array(8)].map((_, i) => { const x = 130 + i * 108;
    return `<g${a('likid', 'tip', { d: .3 + i * .2, t: .45, r: 64, o: `${x + 60} 770` })}><rect x="${x}" y="560" width="60" height="210" rx="10" fill="${WH}" ${SW}/><path d="M${x + 6} 665 H${x + 54}" stroke="${INK}" stroke-width="5"/><circle cx="${x + 30}" cy="612" r="9" fill="${INK}"/><circle cx="${x + 30}" cy="718" r="9" fill="${INK}"/></g>`; }).join('');
  const cs = [[160, 180, 160, 150, 200], [220, 170, 210, 160, 230], [280, 215, 250, 205, 290], [340, 250, 320, 240, 360], [400, 320, 300, 280, 330], [460, 300, 380, 290, 400], [520, 380, 430, 370, 450]];
  return `
  <g${a('gun', 'pop breathe', { out: 'dusus' })}>${cal(360, 420, 'MART', '12', 380, INK)}</g>
  <g${a('gun', 'pop float', { d: .4, out: 'dusus' })}><g transform="translate(800 240)"><path d="M-150 40 a70 70 0 0 1 40 -120 a95 95 0 0 1 175 -10 a70 70 0 0 1 75 130 Z" fill="#6B7584" ${SW}/><path d="M-10 50 L-50 140 L0 140 L-30 220" fill="none" stroke="${YL}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/></g></g>
  <g${a('dusus', 'rise', { dim: 'likid' })}>${panel(80, 30, 920, 470)}${cs.map(c => candle(...c)).join('')}
   <g${a('dusus', 'draw', { d: .3, t: 1.2 })}>${line([[540, 420], [640, 380], [700, 450], [790, 410], [860, 470], [940, 480]], RD, 12)}</g>
   <g${a('dusus', 'pop', { d: 1.3 })}>${arrow(820, 100, 920, 290)}</g></g>
  ${dom}
  ${[[280, 520], [520, 510], [760, 520]].map(([x, y], i) => `<g${a('likid', 'pop', { d: .8 + i * .4, out: 'likid', od: 1.4 + i * .4, outfx: 'up' })}><g transform="translate(${x} ${y})"><path d="M0 -40 L12 -12 L42 -10 L18 10 L26 40 L0 22 L-26 40 L-18 10 L-42 -10 L-12 -12 Z" fill="${YL}" stroke="${RD}" stroke-width="6" stroke-linejoin="round"/></g></g>`).join('')}`;
};

const LUNA = () => `
  <g${a('ust', 'rise', { out: 'luna' })}><rect x="150" y="300" width="80" height="400" rx="10" fill="${LG}" ${SW}/><rect x="110" y="680" width="160" height="40" rx="10" fill="${LG}" ${SW}/><g transform="translate(190 260)">${panel(-90, -60, 180, 120, WH)}${T(0, 26, '1 $', 72)}</g></g>
  <path${a('ust', 'draw', { d: .4, t: .6, out: 'bag', od: .2 })} d="M240 360 Q360 470 450 400" fill="none" stroke="${INK}" stroke-width="10" stroke-dasharray="18 10" stroke-linecap="round"/>
  <g${a('ust', 'pop float', { d: .2, out: 'bag', od: .4, outfx: 'fall' })}>${coin(540, 400, 95, 'UST', CY)}</g>
  <g${a('ust', 'pop float', { d: .5, out: 'luna', outfx: 'fall' })}><g transform="translate(850 380)"><circle r="95" fill="#FFE08A" ${SW}/><path d="M20 -60 a62 62 0 1 0 30 112 a74 74 0 1 1 -30 -112 Z" fill="#B48CF2" stroke="${INK}" stroke-width="5"/>${T(0, 150, 'LUNA', 46)}</g></g>
  <g${a('bag', 'pop', { d: .1, out: 'luna' })}><path d="M330 400 L360 440 L340 450 L372 500" fill="none" stroke="${RD}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>${T(540, 200, '1 $ ?', 96, RD)}</g>
  <g${a('luna', 'rise', { out: 'silin' })}>${panel(80, 40, 920, 700)}<g${a('luna', 'draw', { d: .2, t: 1.6 })}>${line([[140, 120], [300, 140], [420, 200], [520, 380], [600, 470], [700, 600], [820, 660], [940, 680]], RD, 14)}</g>${T(150, 720, 'LUNA', 40, '#6B7584', 'start')}</g>
  <g${a('luna', 'pop', { d: 1.4, out: 'silin' })}>${T(760, 300, '−%99', 120, RD)}</g>
  <g${a('silin', 'grow wipe', { o: '540 720' })}>${[...Array(6)].map((_, i) => `<rect x="380" y="${640 - i * 92}" width="320" height="80" rx="10" fill="#9BD8B4" ${SW}/><circle cx="540" cy="${680 - i * 92}" r="22" fill="none" stroke="${INK}" stroke-width="5"/>`).join('')}</g>
  <g${a('silin', 'erase', { d: .7 })}><g transform="translate(540 120) rotate(-20)"><rect x="-80" y="-50" width="160" height="100" rx="18" fill="#F2A0B0" ${SW}/><rect x="-80" y="10" width="160" height="40" rx="10" fill="#7EA6D8" ${SW}/></g></g>
  <g${a('silin', 'fade', { d: 2.3, t: .8 })}>${[...Array(6)].map((_, i) => `<rect x="380" y="${640 - i * 92}" width="320" height="80" rx="10" fill="none" stroke="#B5AC9B" stroke-width="5" stroke-dasharray="18 12"/>`).join('')}</g>
  <g${a('silin', 'drop wobble float', { d: 2.8, o: '820 640' })}>${coin(820, 640, 70, 'UST', '#7EA6D8')}<path d="M800 590 L826 632 L808 660 L834 700" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>`;

const FTX = () => `
  <g${a('borsa', 'rise', { dim: 'iflas' })}>${building(80, 160, 440, 580, 'FTX')}<rect x="250" y="520" width="100" height="180" rx="8" fill="#5B4636" ${SW}/></g>
  <g${a('saat', 'pop', { dim: 'iflas' })}><g transform="translate(800 230)"><circle r="150" fill="${WH}" ${SW}/>${[...Array(12)].map((_, i) => `<path d="M0 -128 V-108" stroke="${INK}" stroke-width="${i % 3 ? 5 : 9}" transform="rotate(${i * 30})"/>`).join('')}<circle r="12" fill="${INK}"/></g>
   <path${a('saat', 'hand', { o: '800 230' })} d="M800 230 V125" stroke="${RD}" stroke-width="10" stroke-linecap="round"/><path${a('saat', 'hand', { o: '800 230', r: 1 })} d="M800 230 H870" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>${T(800, 440, '72 SAAT', 48)}</g>
  ${[...Array(7)].map((_, i) => `<g${a('cekim', 'fly', { d: i * .17, out: 'iflas' })}><g transform="translate(330 610) rotate(${-8 + i * 3})"><rect x="-56" y="-30" width="112" height="60" rx="8" fill="#9BD8B4" ${SW}/><circle r="14" fill="none" stroke="${INK}" stroke-width="5"/></g></g>`).join('')}
  <g${a('iflas', 'pop')}>${doc(560, 420, 420, 520, 4)}</g>
  <g${a('iflas', 'stamp', { d: .6 })}>${stamp(560, 430, 'İFLAS', RD, -12, 96)}</g>`;

const ETF = () => {
  const box = (x, i) => `<g${a('onay', 'drop', { d: .5 + i * .08, t: .4 })}><g transform="translate(${x} 720)"><rect x="-34" y="-46" width="68" height="92" rx="10" fill="${WH}" ${SW}/>${T(0, 16, '₿', 44, '#C98F00')}</g></g>`;
  return `
  <g${a('sec', 'rise', { out: 'islem' })}>${building(80, 110, 420, 480, 'SEC')}</g>
  <g${a('sec', 'pop', { d: .3, out: 'islem' })}>${doc(780, 350, 360, 460, 3)}</g>
  <g${a('onay', 'stamp', { out: 'islem' })}>${stamp(780, 380, 'ONAY', GN, -12, 84)}</g>
  ${[...Array(11)].map((_, i) => box(110 + i * 86, i)).join('')}
  <g${a('islem', 'rise')}>${panel(110, 40, 860, 560, '#121A24')}
   ${[[200, 470, 430, 410, 490], [270, 430, 450, 400, 470], [340, 450, 380, 360, 470], [410, 380, 330, 300, 400], [480, 340, 360, 320, 380], [550, 360, 280, 260, 380], [620, 280, 300, 250, 320], [690, 300, 220, 200, 320], [760, 220, 240, 190, 260], [830, 240, 160, 130, 250]].map((c, i) => `<g${a('islem', 'grow', { d: .2 + i * .1, t: .3 })}>${candle(...c)}</g>`).join('')}
   <g${a('islem', 'pop', { d: 1.4 })}>${arrow(860, 300, 930, 120, GN)}</g></g>`;
};

const HALVING = () => {
  const half = side => `<path d="M540 180 A200 200 0 0 ${side > 0 ? 1 : 0} 540 580 Z" fill="${YL}" ${SW}/>`;
  const stack = (x, n, lab, d) => `<g${a('odul', 'grow', { d, t: .9 })}>${[...Array(n)].map((_, i) => `<ellipse cx="${x}" cy="${640 - i * 46}" rx="110" ry="30" fill="${YL}" ${SW}/>`).join('')}</g><g${a('odul', 'pop', { d: d + .7 })}>${T(x, 740, lab, 64)}</g>`;
  return `
  <g${a('dort', 'pop', { out: 'tarih' })}>${half(-1)}${T(470, 440, '₿', 190, '#C98F00')}</g>
  <g${a('dort', 'pop', { out: 'dort', od: 1.4, outfx: 'away' })}>${half(1)}</g>
  <path${a('dort', 'draw', { d: .6, t: .7, out: 'tarih' })} d="M540 130 V630" stroke="${RD}" stroke-width="10" stroke-dasharray="26 16" stroke-linecap="round"/>
  <g${a('dort', 'pop breathe', { d: 1.6, out: 'tarih' })}><g transform="translate(830 380)"><circle r="90" fill="${WH}" ${SW}/>${T(0, 26, '÷ 2', 74, RD)}</g></g>
  <g${a('tarih', 'pop', { out: 'odul' })}>${cal(310, 330, 'NİSAN', '20', 340)}</g>
  <g${a('tarih', 'fade', { out: 'odul' })}><path d="M600 560 H980" stroke="${LG}" stroke-width="10" stroke-linecap="round"/>${[0, 1, 2, 3].map(i => `<g${a('tarih', 'pop', { d: .3 + i * .25 })}><g transform="translate(${630 + i * 110} 560)"><circle r="${i === 3 ? 48 : 34}" fill="${i === 3 ? GN : WH}" ${SW}/>${T(0, i === 3 ? 17 : 13, String(i + 1), i === 3 ? 48 : 36)}</g></g>`).join('')}${T(800, 680, 'yarılanma', 44, '#6B7584')}</g>
  ${stack(300, 8, '6,25', 0)}${stack(780, 4, '3,125', .9)}
  <g${a('odul', 'draw', { d: .8, t: .5 })}><path d="M440 420 Q540 360 640 420" fill="none" stroke="${RD}" stroke-width="12" stroke-linecap="round"/></g>`;
};

const YUZBIN = d => `
  <g${a('tarih', 'rise')}>${panel(80, 40, 920, 700)}</g>
  <g${a('tarih', 'growx', { d: .4, t: .7 })}><path d="M120 250 H960" stroke="${YL}" stroke-width="10" stroke-dasharray="30 18"/></g>
  <g${a('tarih', 'pop', { d: .8 })}><g transform="translate(130 190)"><rect width="300" height="74" rx="37" fill="${YL}" ${SW}/>${T(150, 52, '100.000 $', 46)}</g></g>
  <g${a('tarih', 'draw', { d: .5, t: 1.6 })}>${line([[130, 690], [220, 650], [290, 670], [380, 560], [450, 590], [540, 420], [600, 440], [650, 300]], GN, 12)}</g>
  <g${a('esik', 'draw', { t: 1 })}>${line([[650, 300], [700, 210], [760, 240], [840, 160], [940, 120]], GN, 12)}</g>
  <g${a('esik', 'pop', { d: .5 })}><g transform="translate(700 210)"><path d="M0 0 V-150" stroke="${INK}" stroke-width="8"/><path d="M0 -150 L110 -120 L0 -90 Z" fill="${RD}" ${SW}/></g></g>
  ${[[620, 140, YL], [780, 110, CY], [860, 300, RD], [580, 330, GN], [900, 220, YL], [740, 330, CY]].map(([x, y, c], i) => `<rect${a('esik', 'pop float', { d: .7 + i * .08 })} x="${x}" y="${y}" width="26" height="14" rx="4" fill="${c}" transform="rotate(${i * 37} ${x} ${y})"/>`).join('')}
  <g${a('bugun', 'pop')}><g transform="translate(560 600)"><rect x="-200" y="-56" width="400" height="112" rx="56" fill="${GN}" ${SW}/>${T(0, 22, `${px(d.btc || 0)} $`, 58)}</g></g>`;

const TODAY = m => {
  const cl = m.closes?.length > 1 ? m.closes : [m.lo, m.hi], lo = Math.min(...cl), hi = Math.max(...cl), up = m.ch24 >= 0, col = up ? GN : RD;
  const X = i => 140 + 800 * i / (cl.length - 1), Y = v => 520 - 340 * (v - lo) / ((hi - lo) || 1);
  const pts = cl.map((v, i) => [Math.round(X(i)), Math.round(Y(v))]), sym = base(m.sym);
  const buy = m.buy3 != null ? Math.max(0, Math.min(100, m.buy3)) : null;
  return `
  <g${a('coin', 'pop spin float', { out: 'yuzde', outfx: 'up' })}>${coin(540, 380, 190, sym.slice(0, 4), up ? '#9BE3BE' : '#F4A9A1')}</g>
  <g${a('yuzde', 'rise')}>${panel(80, 40, 920, 580)}<g${a('yuzde', 'draw', { d: .2, t: 1.6 })}>${line(pts, col, 10, 'tdl')}</g>
   <g${a('yuzde', 'follow', { d: .2, t: 1.6, path: 'tdl' })}>${dot(col, 15)}</g>${T(140, 590, '24 saat', 36, '#6B7584', 'start')}${T(940, 590, sym, 36, '#6B7584', 'end')}</g>
  <g${a('aralik', 'growx', { t: .6 })}><path d="M120 180 H960" stroke="${GN}" stroke-width="6" stroke-dasharray="20 14"/></g>
  <g${a('aralik', 'growx', { d: .2, t: .6 })}><path d="M120 520 H960" stroke="${RD}" stroke-width="6" stroke-dasharray="20 14"/></g>
  <g${a('aralik', 'pop', { d: .5 })}><g transform="translate(980 180)"><rect x="-230" y="-34" width="230" height="68" rx="34" fill="${WH}" stroke="${GN}" stroke-width="6"/>${T(-115, 14, px(m.hi), 36)}</g><g transform="translate(980 520)"><rect x="-230" y="-34" width="230" height="68" rx="34" fill="${WH}" stroke="${RD}" stroke-width="6"/>${T(-115, 14, px(m.lo), 36)}</g></g>
  ${buy == null ? '' : `<g${a('alici', 'rise')}><rect x="80" y="660" width="920" height="90" rx="45" fill="${RD}" ${SW}/><rect${a('alici', 'growx', { d: .2, t: 1 })} x="80" y="660" width="${Math.max(90, 9.2 * buy)}" height="90" rx="45" fill="${GN}" ${SW}/>${T(115, 722, `alıcı %${buy}`, 44, INK, 'start')}${T(965, 722, `satıcı %${100 - buy}`, 44, INK, 'end')}</g>`}`;
};

/* Sahne tanımları. big = çizimin üstündeki büyük yazı, count = [baş, son, biçim, lin|log], cue = sahneyi başlatan kelime, opt = kelimesi yoksa gelmez */
/* Bitcoin makalesi, Dogecoin ve Ethereum (18 Aralık) */
const MAKALE = () => `
  <g${a('eposta', 'rise', { out: 'nakit' })}><g transform="translate(540 300)">${panel(-330, -200, 660, 400)}<path d="M-330 -178 L0 40 L330 -178" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/></g></g>
  <g${a('eposta', 'pop', { d: .5, out: 'nakit' })}>${pill(540, 600, 'kriptografi e-posta listesi', YL, 36)}</g>
  <g${a('makale', 'drop', { out: 'nakit' })}>${doc(540, 400, 460, 520, -3)}<text x="540" y="210" text-anchor="middle" font-family="DejaVu Serif,Georgia,serif" font-weight="700" font-size="44" fill="${INK}" transform="rotate(-3 540 400)">Bitcoin</text></g>
  <g${a('makale', 'stamp', { d: .5, out: 'nakit' })}>${stamp(820, 640, '9 SAYFA', RD, -10, 56)}</g>
  <g${a('nakit', 'pop')}>${[[230, '#7EA6D8'], [850, '#F2A0B0']].map(([x, c]) => `<g transform="translate(${x} 380)"><circle cy="-60" r="60" fill="${c}" ${SW}/><rect x="-80" y="10" width="160" height="150" rx="60" fill="${c}" ${SW}/></g>`).join('')}</g>
  <g${a('nakit', 'fly', { d: .3, out: 'kim' })}>${coin(330, 360, 50)}</g>
  <g${a('nakit', 'draw', { d: .2, t: .8 })}><path d="M330 470 H750" stroke="${INK}" stroke-width="10" stroke-dasharray="24 16" stroke-linecap="round" fill="none"/></g>
  <g${a('nakit', 'pop', { d: .8 })}>${building(430, 560, 220, 220, 'BANKA')}<path d="M400 560 L680 800 M680 560 L400 800" stroke="${RD}" stroke-width="18" stroke-linecap="round"/></g>
  <g${a('kim', 'pop breathe')}><g transform="translate(540 230)"><circle r="110" fill="${GY}" ${SW}/>${T(0, 60, '?', 170, WH)}</g></g>
  <g${a('kim', 'pop', { d: .4 })}>${pill(540, 410, 'Satoshi Nakamoto', YL, 44)}</g>`;

const SHIBA = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-130 -60 L-110 -190 L-40 -110 Z M130 -60 L110 -190 L40 -110 Z" fill="#E8A35C" ${SW}/><path d="M-110 -80 L-100 -160 L-60 -110 Z M110 -80 L100 -160 L60 -110 Z" fill="#F7E7C6"/>
  <ellipse rx="150" ry="140" fill="#E8A35C" ${SW}/><path d="M-120 20 Q-100 130 0 136 Q100 130 120 20 Q60 -10 0 10 Q-60 -10 -120 20 Z" fill="#FBF8F2"/>
  <ellipse cx="-52" cy="-30" rx="14" ry="16" fill="${INK}"/><ellipse cx="52" cy="-30" rx="14" ry="16" fill="${INK}"/><path d="M-80 -62 Q-52 -78 -28 -60 M28 -60 Q52 -78 80 -62" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <ellipse cy="28" rx="26" ry="18" fill="${INK}"/><path d="M-30 60 Q0 82 30 60" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
const DOGE = () => `
  <g${a('tarih', 'pop', { out: 'kopek' })}>${cal(300, 330, 'ARALIK', '6', 300)}</g>
  ${[['</>', 690, 250, CY], ['</>', 830, 420, '#B48CF2']].map(([s, x, y, c], i) => `<g${a('tarih', 'pop', { d: .3 + i * .3, out: 'kopek' })}>${pill(x, y, s, c, 56)}</g>`).join('')}
  <g${a('saka', 'pop wobble', { out: 'kopek' })}><g transform="translate(560 640)"><ellipse rx="300" ry="110" fill="${WH}" ${SW}/>${T(0, 30, 'HA HA HA', 90, RD)}</g></g>
  <g${a('kopek', 'pop breathe')}>${SHIBA(420, 400, 1.3)}</g>
  <g${a('kopek', 'drop', { d: .5 })}>${coin(820, 300, 90, 'Ð')}</g>
  <g${a('kopek', 'pop', { d: .8 })}>${pill(820, 470, 'meme', YL, 40)}</g>
  <g${a('tuttu', 'stamp')}>${stamp(560, 720, 'ŞAKA TUTTU', GN, -8, 64)}</g>`;

const ETHD = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -170 L-104 10 L0 70 Z" fill="#8C8CEA" ${SW}/><path d="M0 -170 L104 10 L0 70 Z" fill="#5E5EC4" ${SW}/><path d="M0 92 L-104 32 L0 180 Z" fill="#8C8CEA" ${SW}/><path d="M0 92 L104 32 L0 180 Z" fill="#5E5EC4" ${SW}/></g>`;
const ETHEREUM = () => `
  <g${a('genc', 'rise', { out: 'sozlesme' })}><rect x="140" y="280" width="420" height="280" rx="18" fill="#2A3442" ${SW}/><rect x="162" y="302" width="376" height="236" rx="6" fill="#E9F6FA"/><path d="M110 560 H590 L560 600 H140 Z" fill="#B8C2CE" ${SW}/>
   ${[[330, 200], [370, 150], [410, 240], [450, 120]].map(([y, w], i) => `<rect${a('genc', 'growx', { d: .4 + i * .25, t: .4 })} x="186" y="${y}" width="${w}" height="16" rx="8" fill="${i % 2 ? CY : GY}"/>`).join('')}</g>
  <g${a('genc', 'pop', { d: .6, out: 'sozlesme' })}>${pill(780, 300, '19 yaşında', YL, 52)}</g>
  <g${a('makale', 'drop', { out: 'sozlesme' })}>${doc(800, 520, 300, 360, 4)}</g>
  <g${a('makale', 'stamp', { d: .4, out: 'sozlesme' })}>${stamp(800, 700, '2013', RD, -8, 56)}</g>
  ${[0, 1, 2, 3].map(i => `<g${a('sozlesme', 'slideR', { d: i * .2, out: 'frontier' })}>${cube(200 + i * 230, 330, 90)}${T(200 + i * 230, 440, '{ }', 54, INK)}</g>`).join('')}
  ${[0, 1, 2].map(i => `<g${a('sozlesme', 'draw', { d: .3 + i * .2, t: .3, out: 'frontier' })}><path d="M${290 + i * 230} 380 H${340 + i * 230}" stroke="${INK}" stroke-width="10" stroke-dasharray="18 12" stroke-linecap="round" fill="none"/></g>`).join('')}
  <g${a('sozlesme', 'pop', { d: 1, out: 'frontier' })}>${pill(540, 620, 'akıllı sözleşme', CY, 48)}</g>
  <g${a('frontier', 'pop')}>${cal(300, 400, 'TEMMUZ', '30', 320)}</g>
  <g${a('frontier', 'pop', { d: .4 })}>${pill(760, 300, 'Frontier', GN, 52)}</g>
  <g${a('frontier', 'pop', { d: .7 })}>${pill(760, 420, '2015', YL, 52)}</g>
  <g${a('eth', 'pop breathe', { d: .2 })}>${ETHD(760, 600, .9)}</g>`;

export const DRAWN = {
  pizza: { title: 'Bitcoin Pizza Günü', svg: PIZZA, scenes: d => [
    { id: 'masa', big: '22 Mayıs 2010', small: 'bir yazılımcı, bir forum mesajı' },
    { id: 'pizza', cue: /^pizza/, big: '10.000 BTC', small: 'iki pizza için', count: [0, 10000, 'btc'] },
    { id: 'etiket', cue: /^41\b|^dolar/, big: '≈ 41 $', small: 'o günkü değeri' },
    { id: 'grafik', cue: /^bugün|^milyon|^milyar/, big: fmtUsd(10000 * d.btc), small: 'aynı 10.000 BTC bugün', count: [41, 10000 * d.btc, 'usd', 'log'] },
    { id: 'gun', opt: true, cue: /^22\b|^mayıs/, big: 'Her yıl 22 Mayıs', small: 'Bitcoin Pizza Günü' }] },
  genesis: { title: 'İlk blok', svg: GENESIS, scenes: () => [
    { id: 'blok', big: '3 Ocak 2009', small: 'Bitcoin\'in ilk bloğu' },
    { id: 'sifir', cue: /^blok|^genesis|^ilk/, big: 'Blok 0', small: 'genesis blok' },
    { id: 'gazete', cue: /^times|^gazete|^manşet/, big: 'The Times', small: 'o günün manşeti bloğun içinde' },
    { id: 'kurtarma', cue: /^kurtarma|^banka|^ikinci|^maliye/, big: 'Bankalara 2. kurtarma', small: 'manşet bunu söylüyordu' },
    { id: 'zincir', opt: true, cue: /^hâlâ|^hala|^zincir|^başında/, big: 'Hâlâ zincirde', small: 'en baştaki blokta' }] },
  hodl: { title: 'HODL nasıl doğdu', svg: HODL, scenes: () => [
    { id: 'dusus', big: '18 Aralık 2013', small: 'fiyat sert düşüyor' },
    { id: 'forum', cue: /^forum|^tutuyorum|^yazdı|^kullanıcı/, big: 'I AM HODLING', small: '"tutuyorum" yerine' },
    { id: 'viski', opt: true, cue: /^viski/, big: 'Bir bardak viski', small: 'yazarken içiyormuş' },
    { id: 'slogan', cue: /^slogan|^sabr|^hodl\b|^hata/, big: 'HODL', small: 'yazım hatası slogan oldu' }] },
  mtgox: { title: 'Mt. Gox', svg: MTGOX, scenes: () => [
    { id: 'borsa', big: 'Şubat 2014', small: 'en büyük borsalardan biri' },
    { id: 'durdu', cue: /^çekim|^durdur|^iflas/, big: 'Çekimler durdu', small: 'ardından iflas başvurusu' },
    { id: 'kayip', cue: /^850|^kayb|^kaybol/, big: '850.000 BTC', small: 'kayboldu', count: [0, 850000, 'btc'] },
    { id: 'bekle', opt: true, cue: /^yıllarca|^bekle/, big: 'Yıllarca bekleme', small: 'paralarını geri almak için' }] },
  karapersembe: { title: 'Kara Perşembe', svg: KARA, scenes: () => [
    { id: 'gun', big: '12 Mart 2020', small: 'Kara Perşembe' },
    { id: 'dusus', cue: /^yüzde|^37|^24|^düş|^kaybet|^üçte/, big: '−%37', small: '24 saatte', count: [0, 37, 'pctm'] },
    { id: 'likid', cue: /^kaldıraç|^likid|^zorla|^pozisyon/, big: 'Likidasyon zinciri', small: 'kapanışlar düşüşü büyüttü' }] },
  luna: { title: 'UST ve LUNA', svg: LUNA, scenes: () => [
    { id: 'ust', big: 'Mayıs 2022', small: '1 dolarda sabit kalmalıydı' },
    { id: 'bag', cue: /^bağ|^dolara/, big: '1 $ → ?', small: 'UST bağını kaybetti' },
    { id: 'luna', cue: /^luna|^yüzde|^99|^kardeş/, big: '−%99', small: 'LUNA, birkaç günde', count: [0, 99, 'pctm'] },
    { id: 'silin', cue: /^40|^milyar|^silin/, big: '≈ 40 milyar $', small: 'silinen değer' }] },
  ftx: { title: 'FTX\'in son üç günü', svg: FTX, scenes: () => [
    { id: 'borsa', big: 'Kasım 2022', small: 'FTX borsası' },
    { id: 'saat', cue: /^72|^üç|^saat/, big: '72 saat', small: 'çekim dalgası' },
    { id: 'cekim', cue: /^6\b|^altı|^milyar|^çekim/, big: '≈ 6 milyar $', small: 'çekildi', count: [0, 6e9, 'usd'] },
    { id: 'iflas', cue: /^11\b|^iflas|^durdur/, big: '11 Kasım', small: 'iflas başvurusu' }] },
  etf: { title: 'Spot Bitcoin ETF', svg: ETF, scenes: () => [
    { id: 'sec', big: '10 Ocak 2024', small: 'ABD, SEC' },
    { id: 'onay', cue: /^onay|^spot|^etf|^on\b|^11\b/, big: '11 spot ETF', small: 'onaylandı', count: [0, 11, 'etf'] },
    { id: 'islem', cue: /^ertesi|^borsa|^işlem/, big: 'Ertesi gün', small: 'borsada işlem' }] },
  halving: { title: 'Yarılanma', svg: HALVING, scenes: () => [
    { id: 'dort', big: 'Her ~4 yıl', small: 'blok ödülü yarıya iner' },
    { id: 'tarih', cue: /^20\b|^nisan|^dördüncü/, big: '20 Nisan 2024', small: 'dördüncü yarılanma' },
    { id: 'odul', cue: /^6,25|^altı/, big: '6,25 → 3,125', small: 'BTC blok ödülü' }] },
  yuzbin: { title: '100 bin dolar eşiği', svg: YUZBIN, scenes: d => [
    { id: 'tarih', big: '5 Aralık 2024', small: 'Bitcoin, ilk kez' },
    { id: 'esik', cue: /^100|^yüz\b|^eşi/, big: '100.000 $', small: 'eşik geçildi', count: [60000, 100000, 'usdp'] },
    { id: 'bugun', opt: true, cue: /^bugün/, big: `${px(d.btc || 0)} $`, small: 'bugün' }] },
  bugun: { kicker: 'BUGÜN PİYASADA', title: st => `Günün hareketi: ${NAMES[base(st.item.sym)] ?? base(st.item.sym)}`, svg: (d, st) => TODAY(st.item), scenes: (d, st) => {
    const m = st.item, name = NAMES[base(m.sym)] ?? base(m.sym);
    return [
      { id: 'coin', big: name, small: 'son 24 saatin en çok oynayanı' },
      { id: 'yuzde', cue: /^yüzde|^%/, big: `${m.ch24 >= 0 ? '+' : '−'}%${say1(m.ch24)}`, small: '24 saatte', count: [0, Math.abs(m.ch24), m.ch24 >= 0 ? 'pctp' : 'pctn'] },
      { id: 'aralik', cue: /^en\b|^yüksek|^düşük|^arasında/, big: `${px(m.lo)} – ${px(m.hi)} $`, small: 'gün içi aralık' },
      ...(m.buy3 != null ? [{ id: 'alici', opt: true, cue: /^alıcı|^işlem/, big: `%${m.buy3} alıcı`, small: 'son 3 saatte işlemler' }] : [])]; } },
  makale: { title: 'Bitcoin\'in makalesi', svg: MAKALE, scenes: () => [
    { id: 'eposta', big: '31 Ekim 2008', small: 'bir e-posta' },
    { id: 'makale', cue: /^makale|^whitepaper/, big: '9 sayfa', small: 'Bitcoin\'in makalesi' },
    { id: 'nakit', cue: /^eşten|^elektronik|^nakit|^aracı/, big: 'Eşten eşe nakit', small: 'bankasız, aracısız para' },
    { id: 'kim', opt: true, cue: /^kim\b|^bilinmiyor|^kimliği/, big: 'Satoshi kim?', small: 'hâlâ bilinmiyor' }] },
  doge: { title: 'Doge şakası', svg: DOGE, scenes: () => [
    { id: 'tarih', big: '6 Aralık 2013', small: 'iki yazılımcı' },
    { id: 'saka', cue: /^dalga|^çılgın|^alay/, big: 'Bir şaka', small: 'kripto çılgınlığına' },
    { id: 'kopek', cue: /^shiba|^köpe|^logo|^meme/, big: 'Shiba Inu', small: 'logo bir internet meme\'i' },
    { id: 'tuttu', opt: true, cue: /^tuttu|^bugün|^herkes/, big: 'Şaka tuttu', small: 'en bilinen coinlerden' }] },
  ethereum: { title: 'Ethereum\'un doğuşu', svg: ETHEREUM, scenes: () => [
    { id: 'genc', big: '19 yaşında', small: 'Vitalik Buterin' },
    { id: 'makale', cue: /^2013|^makale/, big: '2013', small: 'Ethereum\'un makalesi' },
    { id: 'sozlesme', cue: /^akıllı|^sözleşme/, big: 'Akıllı sözleşme', small: 'zincirde çalışan program' },
    { id: 'frontier', cue: /^30|^temmuz|^frontier/, big: '30 Temmuz 2015', small: 'Frontier: ana ağ açıldı' },
    { id: 'eth', opt: true, cue: /^ether|^eth\b/, big: 'ETH', small: 'ağın kendi parası' }] },
  ...SERI_DRAWN,
};

/* ───── Gogili bölümü: sade çizilmiş uygulama ekranı, köprü cümlesine göre (ürün gerçekleri sosyal-hikaye BRIDGE ile aynı) ───── */
const CANDLES = (() => { const out = []; let v = 420;
  for (let i = 0; i < 13; i++) { const o = v, c = v + Math.round(Math.sin(i * 1.9) * 38 - 16), h = Math.min(o, c) - 18 - (i * 7) % 20, l = Math.max(o, c) + 16 + (i * 11) % 18; out.push([200 + i * 56, o, c, h, l]); v = c; }
  return out; })();
/* Mumlara gerçekten dokunan çizgiler: destek dipleri (fitil uçları) alttan, direnç tepeleri üstten birleştirir; hiçbir mumu kesmez.
   SVG'de y aşağı doğru büyür: dip = l (büyük y), tepe = h (küçük y). Çizgi kalınlığı kadar dışarı kaydırılır ki fitile değsin, üstüne binmesin. */
const hull = (pts, below) => { let best = null;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[j], k = (y2 - y1) / (x2 - x1), at = x => y1 + k * (x - x1);
    if (pts.every(([x, y]) => below ? y <= at(x) + .01 : y >= at(x) - .01) && (!best || x2 - x1 > best.span)) best = { k, at, span: x2 - x1 };
  } return best; };
const LINE = (below, off = 7, x0 = 170, x1 = 920) => { const L = hull(CANDLES.map(([x, , , h, l]) => [x, below ? l : h]), below), d = below ? off : -off;
  return `M${x0} ${Math.round(L.at(x0) + d)} L${x1} ${Math.round(L.at(x1) + d)}`; };
export const SUPPORT = LINE(true), RESIST = LINE(false), LOW = Math.max(...CANDLES.map(c => c[4])), HIGH = Math.min(...CANDLES.map(c => c[3]));
const SCREEN = () => `
  <g${a('p0', 'rise', { t: .5 })}>${panel(110, 30, 860, 520, '#0B0F14')}
   <circle cx="162" cy="84" r="20" fill="none" stroke="${CY}" stroke-width="8"/><circle cx="178" cy="68" r="6" fill="${GN}"/>${T(200, 98, 'BTC/USDT', 38, '#E6EDF3', 'start')}
   <path d="M160 500 H930" stroke="#26313F" stroke-width="3"/>
   ${CANDLES.map((c, i) => `<g${a('p0', 'grow', { d: .3 + i * .06, t: .25 })}>${candle(...c)}</g>`).join('')}</g>`;
export const PRODUCT = {
  koz: { kicker: 'GOGİLİ', title: 'Çiz, sor, sınır yok', scenes: [
    { id: 'p0', big: 'Gogili', small: 'çizim sınırsız ve ücretsiz' },
    { id: 'p1', cue: /^limit|^uyarı|^yükselt|^kart/, big: 'Limit yok', small: '"limitine ulaştın" uyarısı çıkmaz' },
    { id: 'p2', cue: /^grafiğe|^türkçe|^yapay|^sor/, big: 'Grafiğe çizsin', small: 'yapay zekâ · ' + AI_FREE }],
    svg: () => `${SCREEN()}
    ${[[SUPPORT, CY], [RESIST, YL]].map(([dd, c], i) => `<g${a('p0', 'draw', { d: .6 + i * .45, t: .45 })}><path${i ? '' : ' id="kzl"'} d="${dd}" stroke="${c}" stroke-width="8" stroke-linecap="round" fill="none"${i === 1 ? ' stroke-dasharray="22 14"' : ''}/></g>`).join('')}
    <g${a('p0', 'follow', { d: .6, t: .45, path: 'kzl' })}><g transform="rotate(30) translate(0 -96)"><rect x="-14" y="0" width="28" height="64" fill="${YL}" stroke="${INK}" stroke-width="4"/><path d="M-14 64 L0 92 L14 64 Z" fill="#F7E7C6" stroke="${INK}" stroke-width="4"/><rect x="-14" y="-14" width="28" height="16" fill="#F2A0B0" stroke="${INK}" stroke-width="4"/></g></g>
    <g${a('p0', 'pop breathe', { d: 1.6, out: 'p1' })}><g transform="translate(540 680)"><rect x="-260" y="-70" width="520" height="140" rx="70" fill="${GN}" ${SW}/><path transform="translate(-70 0)" d="M-150 0 C-150 -40 -105 -40 -80 0 C-55 40 -10 40 -10 0 C-10 -40 -55 -40 -80 0 C-105 40 -150 40 -150 0 Z" fill="none" stroke="${INK}" stroke-width="12"/>${T(95, 20, 'ücretsiz', 54)}</g></g>
    <g${a('p1', 'pop wobble', { out: 'p2', outfx: 'fall' })}><g transform="translate(540 300)">${panel(-300, -150, 600, 300)}<g transform="translate(-190 20) scale(1.3)"><path d="M-30 -30 V-60 a30 30 0 0 1 60 0 V-30" fill="none" stroke="${INK}" stroke-width="12"/><rect x="-48" y="-34" width="96" height="78" rx="12" fill="${YL}" ${SW}/><circle cy="2" r="9" fill="${INK}"/></g>${T(80, -30, 'Limitine', 52)}${T(80, 30, 'ulaştın', 52)}<g transform="translate(80 100)"><rect x="-150" y="-30" width="300" height="60" rx="30" fill="${YL}" ${SW}/>${T(0, 12, 'Planını yükselt', 30)}</g></g></g>
    <g${a('p1', 'draw', { d: .7, t: .5, out: 'p2', outfx: 'fall' })}><path d="M250 160 L830 440 M830 160 L250 440" stroke="${RD}" stroke-width="22" stroke-linecap="round" fill="none"/></g>
    <g${a('p1', 'stamp', { d: 1.2, out: 'p2' })}>${T(540, 700, 'Burada yok.', 72, INK)}</g>
    <g${a('p2', 'rise', { t: .4 })}><g transform="translate(980 640)"><path d="M-520 -56 H-30 a30 30 0 0 1 30 30 V30 L24 64 L-30 56 H-520 a30 30 0 0 1 -30 -30 V-26 a30 30 0 0 1 30 -30 Z" fill="${WH}" ${SW}/><text${a('p2', 'type', { d: .2, t: .8 })} x="-510" y="16" ${FONT} font-size="46" fill="${INK}">Destek nerede?</text></g></g>
    <g${a('p2', 'draw', { d: .9, t: .8 })}><path d="M160 ${LOW + 7} H930" stroke="${GN}" stroke-width="8" fill="none"/></g>
    <g${a('p2', 'pop', { d: 1.3 })}><g transform="translate(180 ${LOW + 16})"><rect width="180" height="50" rx="25" fill="${GN}"/>${T(90, 36, 'Destek', 32, '#0B0F14')}</g></g>` },
  sinirsiz: { kicker: 'GOGİLİ', title: 'Çiz, alarm kur', scenes: [
    { id: 'p0', big: 'Gogili', small: 'grafik ücretsiz' },
    { id: 'p1', cue: /^çiz|^seviye|^grafi/, big: 'Sınırsız çizim', small: 'ücretsiz' },
    { id: 'p2', cue: /^alarm|^bildirim|^haber|^telefon/, big: 'Fiyat alarmı', small: 'seviyene gelince bildirim' }],
    svg: () => `${SCREEN()}
    <g${a('p1', 'draw', { t: .9 })}><path id="tl" d="${SUPPORT}" stroke="${CY}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
    <g${a('p1', 'follow', { t: .9, path: 'tl' })}><g transform="rotate(30) translate(0 -96)"><rect x="-14" y="0" width="28" height="64" fill="${YL}" stroke="${INK}" stroke-width="4"/><path d="M-14 64 L0 92 L14 64 Z" fill="#F7E7C6" stroke="${INK}" stroke-width="4"/><rect x="-14" y="-14" width="28" height="16" fill="#F2A0B0" stroke="${INK}" stroke-width="4"/></g></g>
    <g${a('p2', 'growx', { t: .6 })}><path d="M160 ${HIGH - 34} H930" stroke="${YL}" stroke-width="7" stroke-dasharray="22 14"/></g>
    <g${a('p2', 'pop ring', { d: .3, o: '890 120' })}><g transform="translate(890 150)"><path d="M-34 24 Q-34 -40 0 -40 Q34 -40 34 24 L44 34 H-44 Z" fill="${YL}" stroke="${INK}" stroke-width="5"/><circle cy="44" r="10" fill="${YL}" stroke="${INK}" stroke-width="5"/></g></g>
    <g${a('p2', 'drop', { d: .6, t: .55 })}><g transform="translate(540 670)">${panel(-400, -70, 800, 140)}<circle cx="-330" cy="0" r="30" fill="#121A24"/><circle cx="-330" cy="0" r="14" fill="none" stroke="${CY}" stroke-width="5"/>${T(-280, -10, 'Gogili', 38, INK, 'start')}${T(-280, 38, 'BTC alarm seviyene geldi', 34, '#6B7584', 'start')}</g></g>` },
  ai: { kicker: 'GOGİLİ', title: 'Grafiğe Türkçe sor', scenes: [
    { id: 'p0', big: 'Gogili', small: 'Türkçe konuşan asistan' },
    { id: 'p1', cue: /^sor|^türkçe|^soru/, big: 'Türkçe sor', small: 'grafiği okusun' },
    { id: 'p2', cue: /^çiz|^okus|^anlat|^cevap|^grafi/, big: 'Grafiğe çizsin', small: AI_FREE }],
    svg: () => `${SCREEN()}
    <g${a('p1', 'rise', { t: .4 })}><g transform="translate(980 600)"><path d="M-520 -56 H-30 a30 30 0 0 1 30 30 V30 L24 64 L-30 56 H-520 a30 30 0 0 1 -30 -30 V-26 a30 30 0 0 1 30 -30 Z" fill="${WH}" ${SW}/><text${a('p1', 'type', { d: .3, t: .9 })} x="-510" y="16" ${FONT} font-size="46" fill="${INK}">Destek nerede?</text></g></g>
    <g${a('p2', 'draw', { t: .8 })}><path d="M160 ${LOW + 7} H930" stroke="${GN}" stroke-width="8" fill="none"/></g>
    <g${a('p2', 'pop', { d: .5 })}><g transform="translate(180 ${LOW + 16})"><rect width="180" height="50" rx="25" fill="${GN}"/>${T(90, 36, 'Destek', 32, '#0B0F14')}</g></g>
    <g${a('p2', 'rise', { d: .3, t: .4 })}><g transform="translate(110 738)"><path d="M30 -56 H700 a30 30 0 0 1 30 30 V26 a30 30 0 0 1 -30 30 H30 L-14 70 L0 26 V-26 a30 30 0 0 1 30 -30 Z" fill="#121A24" ${SW}/><circle cx="54" cy="0" r="20" fill="none" stroke="${CY}" stroke-width="7"/><text${a('p2', 'type', { d: .6, t: 1 })} x="94" y="14" ${FONT} font-size="40" fill="#E6EDF3">Grafiğe çizdim, buraya bak.</text></g></g>` },
  nabiz: { kicker: 'GOGİLİ', title: 'Mumun arkasını gör', scenes: [
    { id: 'p0', big: 'Gogili', small: 'piyasanın içi, grafiğin üstünde' },
    { id: 'p1', cue: /^emir|^duvar|^bekleyen|^alıcı|^satıcı|^baskı/, big: 'Emir duvarları', small: 'bekleyen alış ve satış' },
    { id: 'p2', cue: /^likid|^ham|^hesapl/, big: 'Likidasyonlar', small: 'ham veriden, ücretsiz' }],
    svg: () => `${SCREEN()}
    ${[[150, 120, RD], [200, 200, RD], [250, 90, RD], [400, 160, GN], [450, 240, GN], [500, 130, GN]].map(([y, w, c], i) => `<rect${a('p1', 'growxr', { d: i * .1, t: .4 })} x="${950 - w}" y="${y - 40}" width="${w}" height="34" rx="6" fill="${c}" fill-opacity=".85"/>`).join('')}
    ${[[312, 330, 34, RD], [480, 300, 22, GN], [592, 360, 40, RD], [760, 260, 26, GN], [424, 420, 30, RD]].map(([x, y, r, c], i) => `<circle${a('p2', 'pop', { d: i * .15 })} cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity=".55" stroke="${c}" stroke-width="6"/>`).join('')}
    <g${a('p2', 'rise', { d: .6 })}><rect x="110" y="630" width="860" height="80" rx="40" fill="${RD}" ${SW}/><rect${a('p2', 'growx', { d: .8, t: .8 })} x="110" y="630" width="500" height="80" rx="40" fill="${GN}" ${SW}/>${T(150, 684, 'alıcı', 40, INK, 'start')}${T(930, 684, 'satıcı', 40, INK, 'end')}</g>` },
  kasa: { kicker: 'GOGİLİ', title: 'Sadece ölçer', scenes: [
    { id: 'p0', big: 'Gogili', small: 'para tutmaz, kart istemez' },
    { id: 'p1', cue: /^kart|^para|^tutmaz|^yatır|^hesab/, big: 'Kart yok', small: 'hesabına para yatırılmaz' },
    { id: 'p2', cue: /^ölç|^grafi|^çizim|^göster|^ücretsiz/, big: 'Sadece ölçer', small: 'grafik ve çizim ücretsiz' }],
    svg: () => `${SCREEN()}
    <g${a('p1', 'pop', { out: 'p2' })}><g transform="translate(320 690) rotate(-6)"><rect x="-170" y="-100" width="340" height="200" rx="22" fill="#7EA6D8" ${SW}/><rect x="-170" y="-56" width="340" height="40" fill="${INK}"/><rect x="-130" y="30" width="80" height="50" rx="8" fill="${YL}" stroke="${INK}" stroke-width="4"/></g></g>
    <g${a('p1', 'draw', { d: .4, t: .5, out: 'p2' })}><path d="M150 590 L490 790 M490 590 L150 790" stroke="${RD}" stroke-width="18" stroke-linecap="round"/></g>
    <g${a('p1', 'pop', { d: .7, out: 'p2' })}><g transform="translate(770 690)">${coin(0, 0, 80, '₺', '#F7E7C6')}<path d="M-90 -90 L90 90" stroke="${RD}" stroke-width="18" stroke-linecap="round"/></g></g>
    <g${a('p2', 'growx', { t: .5 })}><path d="M520 ${CANDLES[3][4]} H840" stroke="${CY}" stroke-width="5" stroke-dasharray="14 10"/></g>
    <g${a('p2', 'grow', { d: .3, t: .6 })}><path d="M820 ${CANDLES[12][3]} V${CANDLES[3][4]}" stroke="${CY}" stroke-width="8" stroke-linecap="round"/></g>
    <g${a('p2', 'pop', { d: .8 })}><g transform="translate(540 690)"><rect x="-260" y="-60" width="520" height="120" rx="60" fill="${CY}" ${SW}/>${T(0, 20, 'ölçüm ücretsiz', 52)}</g></g>` },
};

export const hasDrawn = st => !!DRAWN[st?.id];

/* Tam sayfa çizimli video sahnesi. st: resolveStory sonucu, dur: video süresi, until: köprü (Gogili bölümü) başlangıcı */
export function drawnHtml(st, script, voiceSec, dur, until, { wordmarkSvg = '', wordmarkLightSvg = '', no = 1, voiceAt = 0.5, sample = false, fonts = true, endT = 3.2 } = {}) {
  const def = DRAWN[st.id], d = st.d ?? {}, prod = outroFor(st) ?? PRODUCT[st.bridge] ?? PRODUCT.koz, endAt = dur - endT;
  const scenes = def.scenes(d, st), words = wordTimes(script, voiceSec, voiceAt);
  const c0 = sceneCues(scenes, words, until, 0), pc = productCues(prod.scenes, words, until + 0.1, endAt);
  const SC = [...scenes.map((s, i) => ({ ...s, at: c0[i] })), ...prod.scenes.map((s, i) => ({ ...s, at: pc[i] }))];
  const AT = Object.fromEntries(SC.map(s => [s.id, s.at]));
  const chunks = captionChunks(words.filter(w => w.t < endAt - 0.15));
  const title = typeof def.title === 'function' ? def.title(st) : def.title, kicker = def.kicker ?? `KRİPTO TARİHİ · ${no}. BÖLÜM`;
  // kanca: ilk cümle ilk kareden itibaren büyük yazıyla ekranda (kaydırırken durduran an), söylenip bitince sahneye geçer
  const hw = words.find(w => /[.!?]$/.test(w.w)), hookText = hw ? script.slice(0, script.indexOf(hw.w, script.indexOf(words[0]?.w ?? '')) + hw.w.length).trim() : '';
  const HK = hookText && hookText.length <= 90 && hw.e < until - 1 ? hw.e + 0.15 : -1;
  // 21 Aralık (Utku: "seyircinin baştan yakalamasını sağlamak lazım"): ilk 3 saniyede logo ve başlık yok; kanca kelime kelime sesle birlikte düşer
  // 24 Aralık (TikTok verisi: izleyicinin yarısı ilk 1-2 saniyede gidiyor): kanca ilk karede tam ekranda, kelimeler aynı anda vurarak düşer
  const HW = HK > 0 ? words.slice(0, words.indexOf(hw) + 1).map(w => ({ w: w.w, t: 0 })) : [];
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
${fonts ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700;800&family=Inter:wght@400;600&display=block">' : ''}
<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;background:radial-gradient(circle at 50% 40%,#F8F4EC,#ECE5D6 80%);color:${INK};font-family:Inter,system-ui,sans-serif;overflow:hidden;position:relative}
#wm{position:absolute;left:0;right:0;top:84px;text-align:center}#wm svg{height:54px;width:auto}
#hd{position:absolute;left:0;right:0;top:170px;height:160px;text-align:center}
#hd .h{position:absolute;left:0;right:0;top:0}
#hd .k{display:inline-block;border:4px solid ${INK};border-radius:999px;padding:6px 26px;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:30px;letter-spacing:4px}
#hd .t{display:none;margin-top:16px;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:62px;letter-spacing:-1px;white-space:nowrap}
#hk{position:absolute;left:50px;right:50px;top:150px;text-align:center;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:104px;line-height:1.12;letter-spacing:-2px}
#hk span{background:none!important;padding:0!important}
#hk .hw{display:inline-block;opacity:0;margin:0 .1em;padding:0 .12em;background:linear-gradient(transparent 58%,#F5B301AA 58%,#F5B301AA 92%,transparent 92%)}
#hk span{background:linear-gradient(transparent 58%,#F5B301AA 58%,#F5B301AA 92%,transparent 92%);-webkit-box-decoration-break:clone;box-decoration-break:clone;padding:0 12px}
#big{position:absolute;left:40px;right:40px;top:350px;text-align:center}
#big .b{display:inline-block;white-space:nowrap;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:104px;line-height:1.05;letter-spacing:-3px;padding:0 18px;background:linear-gradient(transparent 58%,#F5B30188 58%,#F5B30188 92%,transparent 92%)}
#big .s{margin-top:6px;font-size:40px;color:#6B6355;font-weight:600}
#ill{position:absolute;left:0;top:540px;width:1080px;height:820px;overflow:visible}
#ill [data-fx]{transform-box:fill-box;transform-origin:50% 50%}
#cc{position:absolute;left:30px;right:30px;top:1390px;height:120px}
#cc .ln{position:absolute;left:0;right:0;top:0;text-align:center;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:70px;line-height:1.2;letter-spacing:-1px;opacity:0;white-space:nowrap}
#cc span{color:#B5AC9B;padding:0 8px;border-radius:14px}#cc span.on{background:${YL};color:${INK}}#cc span.past{color:${INK}}
#end{position:absolute;inset:0;background:radial-gradient(circle at 50% 38%,#122033,#0B0F14 70%);color:#E6EDF3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 80px 230px;text-align:center;opacity:0}
#end svg{height:150px;width:auto}
#end .tag{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:62px}
#end .cta{background:linear-gradient(90deg,#22D3EE,#19C37D);color:#0B0F14;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:60px;padding:22px 56px;border-radius:999px}
#end .url{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:76px;color:#22D3EE}
#end .note{color:#8B98A9;font-size:32px}
.sample{position:absolute;top:30px;left:50%;transform:translateX(-50%);background:${YL};color:#0B0F14;font-weight:700;font-size:26px;padding:6px 20px;border-radius:999px;z-index:5}
</style></head><body>
<div id="wm">${wordmarkLightSvg || wordmarkSvg}</div>
<div id="hd"><div class="h" id="h1"><div class="k">${esc(kicker)}</div><div class="t">${esc(title)}</div></div>
<div class="h" id="h2" style="opacity:0"><div class="k">${esc(prod.kicker)}</div><div class="t">${esc(prod.title)}</div></div></div>
${HK > 0 ? `<div id="hk"><span>${HW.map((w, i) => `<b class="hw" id="hw${i}" style="font-weight:800">${esc(w.w)}</b>`).join(' ')}</span></div>` : ''}
<div id="big"><div class="b" id="bigb"></div><div class="s" id="bigs"></div></div>
<svg id="ill" viewBox="0 0 1080 820" width="1080" height="820" xmlns="http://www.w3.org/2000/svg"><g id="gs">${def.svg(d, st)}</g><g id="gp">${prod.svg()}</g></svg>
<div id="cc">${chunks.map((c, i) => `<div class="ln" id="cc${i}">${c.words.map((w, j) => `<span id="w${i}_${j}">${esc(w.w)}</span>`).join(' ')}</div>`).join('')}</div>
<div id="end">${wordmarkSvg}<div class="tag">Sor. Çizsin. Ölçsün.</div><div class="cta">Ücretsiz başla</div><div class="url">gogili.app</div><div class="note">${esc(DISCLAIMER)}</div></div>
${sample ? '<div class="sample">ÖRNEK VERİ</div>' : ''}
<script>${ENGINE}
start(${JSON.stringify(SC.filter(s => s.at != null).map(s => ({ id: s.id, at: s.at, big: s.big, small: s.small, count: s.count ?? null }))).replace(/</g, '\\u003c')},
  ${JSON.stringify(AT)}, ${JSON.stringify(chunks.map(c => ({ t: c.t, w: c.words.map(w => [w.t, w.e]) })))}, ${until.toFixed(2)}, ${endAt.toFixed(2)}, ${HK.toFixed(2)}, ${JSON.stringify(HW.map(w => w.t))});
</script></body></html>`;
  return { html, scenes: SC, until, endAt, hook: HK > 0 ? { text: hookText, until: HK } : null };
}

/* Sayfa motoru: her karede sahne, efekt, büyük yazı ve altyazı durumunu t'ye göre baştan kurar (geri sarılabilir) */
const ENGINE = `
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), $ = id => document.getElementById(id);
const ease = (t, a, b) => 1 - (1 - cl((t - a) / (b - a))) ** 3, io = p => p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
const back = p => { const c = 1.9; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; };
const bounce = p => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; };
const tr = n => Math.round(n).toLocaleString('tr-TR');
const FMT = { btc: v => tr(v) + ' BTC', int: tr, usdp: v => tr(v) + ' $', etf: v => Math.round(v) + ' spot ETF', pctm: v => '−%' + tr(v), pctp: v => '+%' + v.toFixed(1).replace('.', ','), pctn: v => '−%' + v.toFixed(1).replace('.', ','),
  usd: v => v >= 1e9 ? '≈ ' + (v / 1e9).toFixed(1).replace('.', ',') + ' milyar $' : v >= 1e6 ? '≈ ' + Math.round(v / 1e6) + ' milyon $' : '≈ ' + tr(v) + ' $' };
const ORIG = { grow: '50% 100%', growx: '0% 50%', growxr: '100% 50%', wipe: '50% 100%' };
function start(SC, AT, CH, U, END, HK = -1, HWT = []) {
  const ELS = [...document.querySelectorAll('#ill [data-in]')].map(el => { const ds = el.dataset, fx = (ds.fx || 'fade').split(' '), A = AT[ds.in], O = ds.out ? AT[ds.out] : null, D = ds.dim ? AT[ds.dim] : null;
    if (ds.o) { el.style.transformBox = 'view-box'; el.style.transformOrigin = ds.o.split(' ').map(v => v + 'px').join(' '); }
    else { const o = fx.map(f => ORIG[f]).find(Boolean); if (o) el.style.transformOrigin = o; }
    const geo = fx.includes('draw') ? (el.getTotalLength ? [el] : [...el.querySelectorAll('path,polyline,line,ellipse,circle')]).map(g => { const L = g.getTotalLength(); g.style.strokeDasharray = L + ' ' + L; return [g, L]; }) : null;
    return { el, fx, at: A == null ? 1e9 : A + (+ds.d || 0), dur: +ds.t || (fx.includes('draw') ? 1.2 : .5), out: O == null ? 1e9 : O + (+ds.od || 0), ofx: ds.outfx || 'fade',
      dim: D == null ? 1e9 : D, r: +ds.r || 0, geo, txt: fx.includes('type') ? el.textContent : null, path: ds.path ? $(ds.path) : null }; });
  window.frame = t => {
    for (const E of ELS) {
      const el = E.el; if (t < E.at) { el.style.opacity = 0; continue; }
      const lt = t - E.at, p = cl(lt / E.dur), e = 1 - (1 - p) ** 3; let op = 1, tx = 0, ty = 0, rot = 0, sx = 1, sy = 1;
      for (const f of E.fx) switch (f) {
        case 'fade': op *= e; break;
        case 'rise': ty += (1 - e) * 110; op *= cl(p * 2.5); break;
        case 'drop': ty -= (1 - bounce(p)) * 900; break;
        case 'pop': { const s = Math.max(.001, back(p)); sx *= s; sy *= s; op *= cl(p * 3); break; }
        case 'slideR': tx += (1 - e) * 1100; break;
        case 'slideL': tx -= (1 - e) * 1100; break;
        case 'grow': sy *= Math.max(.001, e); break;
        case 'growx': case 'growxr': sx *= Math.max(.001, e); break;
        case 'draw': for (const [g, L] of E.geo) g.style.strokeDashoffset = L * (1 - io(p)); break;
        case 'type': el.textContent = E.txt.slice(0, Math.round(E.txt.length * p)); break;
        case 'wobble': rot += Math.sin(lt * 9) * 9 * (1 - cl(lt / 1.8)); break;
        case 'ring': rot += Math.sin(lt * 26) * 16 * (lt < 1.6 ? 1 : .25); break;
        case 'float': ty += Math.sin(lt * 2.4) * 7; break;
        case 'blink': op *= Math.floor(lt * 2.4) % 2 ? .1 : 1; break;
        case 'spin': if (lt < 1.4) sx *= Math.max(.02, Math.abs(Math.cos(lt * Math.PI * 2 / 1.4))); break;
        case 'breathe': { const b = 1 + Math.sin(lt * 2.2) * .025; sx *= b; sy *= b; break; }
        case 'tip': rot += E.r * p * p; break;
        case 'stamp': { const s = 1 + (1 - e) * 1.4; sx *= s; sy *= s; op *= cl(p * 4); break; }
        case 'steam': ty -= (lt * 36) % 34; op *= .65; break;
        case 'hand': rot += lt * (E.r ? 60 : 720); break;
        case 'flip': { const k = lt % 2.4; rot += 180 * Math.floor(lt / 2.4) + 180 * io(cl((k - 1.8) / .6)); break; }
        case 'wipe': sy *= Math.max(.001, 1 - io(cl((lt - .9) / 1.3))); break;
        case 'erase': { const k = cl((lt - .2) / 1.3); tx += Math.sin(k * Math.PI * 4) * 150; ty += k * 560; op *= cl(lt * 4) * (1 - cl((lt - 1.6) / .3)); break; }
        case 'fly': { const c = (lt % 1.3) / 1.3; tx += c * 640; ty -= c * 120 + Math.sin(c * Math.PI) * 140; rot += c * 40; op *= 1 - c * c; break; }
        case 'follow': if (E.path) { const L = E.path.getTotalLength(), pt = E.path.getPointAtLength(L * io(p)); tx += pt.x; ty += pt.y; } break;
      }
      if (t >= E.out) { const k = ease(t, E.out, E.out + (E.ofx === 'fall' ? .9 : .4));
        if (E.ofx === 'fall') { ty += k * k * 900; rot += k * 60; op *= 1 - cl((k - .7) / .3); }
        else if (E.ofx === 'up') { ty -= k * 380; op *= 1 - k; }
        else if (E.ofx === 'away') { tx += k * 520; rot += k * 25; op *= 1 - k; }
        else op *= 1 - k; }
      if (t >= E.dim) op *= 1 - .72 * ease(t, E.dim, E.dim + .4);
      el.style.opacity = op; el.style.transform = 'translate(' + tx + 'px,' + ty + 'px) rotate(' + rot + 'deg) scale(' + sx + ',' + sy + ')';
    }
    /* hikâyeden Gogili bölümüne geçiş */
    const g = ease(t, U - .1, U + .35); $('gs').style.opacity = 1 - g; $('h1').style.opacity = 1 - g; $('h2').style.opacity = g;
    /* büyük yazı: o anki sahne */
    let k = 0; SC.forEach((s, i) => { if (t >= s.at) k = i; }); const s = SC[k], se = ease(t, s.at, s.at + .4); let big = s.big;
    if (s.count) { const q = ease(t, s.at + .1, s.at + 1.6), [a, b, f, m] = s.count; big = FMT[f](m === 'log' ? a * Math.pow(b / a, q) : a + (b - a) * q); }
    /* sahne uzun sürerse çizim yavaşça yaklaşır, yeni sahnede yumuşakça geri döner: ekran donmuş görünmez */
    const zf = (x, at) => 1 + .1 * ease(x, at + 2, at + 12), zp = k ? zf(s.at, SC[k - 1].at) : 1, zz = zp + (zf(t, s.at) - zp) * ease(t, s.at, s.at + .7);
    for (const id of ['gs', 'gp']) { const G = $(id); G.style.transformBox = 'view-box'; G.style.transformOrigin = '540px 400px'; G.style.transform = 'scale(' + zz + ')'; }
    const bb = $('bigb'); bb.textContent = big; $('bigs').textContent = s.small || '';
    let fs = 104; bb.style.fontSize = fs + 'px'; while (bb.scrollWidth > 1000 && fs > 56) { fs -= 6; bb.style.fontSize = fs + 'px'; }
    const hk = $('hk'), ho = hk ? 1 - ease(t, HK, HK + .3) : 0;
    if (hk) { let hf = 104; hk.style.fontSize = hf + 'px'; while (hk.scrollHeight > 360 && hf > 60) { hf -= 4; hk.style.fontSize = hf + 'px'; }
      hk.style.opacity = ho; hk.style.transform = 'scale(' + (1 + .05 * cl(t / Math.max(HK, .1))) + ')';
      HWT.forEach((a, i) => { const w = $('hw' + i), p = cl((t - a) / .22), s = t < a ? 1.2 : 1 + .2 * (1 - p) ** 3; w.style.opacity = cl(p * 3); w.style.transform = 'scale(' + s + ')'; }); }
    /* kanca bitene kadar logo ve başlık yok: ilk saniye reklam ya da ders gibi görünmesin */
    const hh = hk ? ease(t, HK, HK + .4) : 1; $('wm').style.opacity = hh; $('hd').style.opacity = hh;
    const bg = $('big'); bg.style.opacity = se * (1 - ho); bg.style.transform = 'translateY(' + (1 - se) * 26 + 'px)';
    /* altyazı: o an söylenen kelime vurgulu */
    CH.forEach((c, i) => { const ln = $('cc' + i), on = t >= c.t - .05 && (i === CH.length - 1 ? t < END : t < CH[i + 1].t - .05); ln.style.opacity = on ? 1 : 0;
      c.w.forEach(([a, b], j) => { $('w' + i + '_' + j).className = t >= a && t < b + .05 ? 'on' : t >= b ? 'past' : ''; }); });
    const en = ease(t, END, END + .45), ed = $('end'); ed.style.opacity = en; ed.style.transform = 'scale(' + (1.04 - .04 * en) + ')';
  };
  window.frame(0);
}`;
