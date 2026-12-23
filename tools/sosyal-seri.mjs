// Haftalık seriler: grafik dersi, trader tuzağı ve Gogili ipucu. Her biri olgular (AI yalnız bunları anlatır), kalıp metin ve çizimli sahnelerle gelir.
// Olgular genel bilgidir: kimseye ne yapacağını söylemez, al/sat yönü vermez. Rakip uygulamanın adı hiçbir yerde geçmez.
// Sahne kuralları sosyal-anlatim.mjs DRAWN ile aynı: big = büyük yazı, cue = sahneyi başlatan kelime, opt = kelimesi yoksa gelmez.
import { INK, WH, YL, GN, RD, CY, GY, LG, SW, FONT, T, a, coin, panel, arrow, stamp, line, dot, candle } from './sosyal-kalem.mjs';

/* Gogili bölümüne bağlanan kapanış: çizim sınırsız ve ücretsiz (ana koz), çizerken limit uyarısı yok, AI grafiğe çizer (AI sınırsız denmez) */
export const KOZ_TAIL = 'Kendi grafiğinde sen de çiz: Gogili\'de çizim sınırsız ve ücretsiz, çizerken limitine ulaştın uyarısı çıkmaz. Grafiğe Türkçe sor, yapay zekâ üstüne çizsin. gogili nokta app';

/* Konudan Gogili'ye geçiş cümlesi: her içerikte o günün konusundaki şeyi (seviye, çizgi, likidasyon...) Gogili'de neyin gösterdiğine bağlar.
   Her biri "Gogili", "çiz" ve "sınırsız ve ücretsiz" içerir; ardından KOZ_END gelir. */
export const KOZ_END = 'Grafiğe Türkçe sor, yapay zekâ üstüne çizsin. gogili nokta app';
export const LINK = {
  kcizgi: 'Gogili\'de fikrini yaz, yapay zekâ grafiğe çizsin. Kendi çizgilerin de sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye.',
  kema: 'Gogili\'de fikrini yaz, yapay zekâ göstergeyi grafiğe çizsin. Kendi çizgilerin de sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye.',
  khacim: 'Gogili\'de fikrini yaz, yapay zekâ işaretleri grafiğe çizsin. Kendi çizgilerin de sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye.',
  kalarm: 'Gogili\'de fikrini yaz, yapay zekâ grafiğe çizsin. Çizim ve alarm sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye.',
  sdestek: 'Gogili sana ne yapacağını söylemez; grafiği çizer ve ölçer. Kendi çizgilerin de sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye, günde 50 soru, kart istenmez.',
  srsi: 'Gogili sana ne yapacağını söylemez; göstergeyi çizer, sen öğrenirsin. Kendi çizgilerin de sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye, günde 50 soru, kart istenmez.',
  shacim: 'Gogili sana ne yapacağını söylemez; grafiği çizer ve ölçer. Kendi çizgilerin de sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye, günde 50 soru, kart istenmez.',
  destek: 'Bu seviyeleri Gogili\'de grafiğe istediğin kadar çizebilirsin; çizim sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz.',
  trend: 'Gogili\'de trend çizgisini dipten dibe çiz, beğenmezsen sil, yenisini çiz; çizim sınırsız ve ücretsiz.',
  likidasyon: 'Gogili bu zorla kapanışları borsanın ham verisinden hesaplayıp grafiğin üstünde gösterir; grafik ve çizim sınırsız ve ücretsiz.',
  mum: 'Gogili\'de istediğin zaman aralığında mumları aç, uzun fitillerin döndüğü seviyeleri çiz; çizim sınırsız ve ücretsiz.',
  fomo: 'Gogili\'de seviyeni heyecan gelmeden çiz, fiyat oraya gelince alarm çalsın; çizim ve alarm sınırsız ve ücretsiz.',
  kaldirac: 'Gogili\'de o yüzde 2\'lik mesafeyi grafiğe çizip gözünün önüne koyabilirsin; çizim sınırsız ve ücretsiz.',
  plan: 'Gogili\'de çıkış seviyeni girmeden önce grafiğe çiz, fiyat gelince alarm çalsın; çizim ve alarm sınırsız ve ücretsiz.',
  ekran: 'Gogili\'de seviyeni bir kez çiz, alarmını kur; fiyat gelince telefonuna bildirim gelir. Çizim ve alarm sınırsız ve ücretsiz.',
  ciz: 'Gogili\'de bu uyarı çıkmaz: istediğin kadar çizgi çiz, çizim sınırsız ve ücretsiz, kart istenmez.',
  sor: 'Gogili\'de grafiğe Türkçe sorarsın, yapay zekâ grafiği okuyup üstüne çizer; yeni üyelere ilk ay Pro hediye. Çizim ise sınırsız ve ücretsiz, çizerken limitine ulaştın uyarısı çıkmaz.',
  asistan: 'Bu, Gogili\'nin yapay zekâ asistanı; yeni üyelere ilk ay Pro hediye, günde 50 soru, kart istenmez. Kendi çizgilerini de istediğin kadar çizersin: çizim sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz.',
  ferah: 'Gogili\'de çizim sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz, kart istenmez. Grafiğe Türkçe sor, yapay zekâ üstüne çizsin; yeni üyelere ilk ay Pro hediye.',
  duvar: 'Gogili bu bekleyen emir duvarlarını borsanın ham verisinden grafiğin yanında gösterir; duvarın seviyesini grafiğe çiz, çizim sınırsız ve ücretsiz.',
  intikam: 'Kararını sakin anda ver: Gogili\'de seviyeni önceden çiz, fiyat oraya gelince alarm çalsın. Çizim ve alarm sınırsız ve ücretsiz.',
  corba: 'Gogili\'de çorba yerine soru var: grafiğe Türkçe sor, yapay zekâ cevabı üstüne çizsin. Kendi çizgilerini de istediğin kadar çizersin; çizim sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz. Yeni üyelere ilk ay Pro hediye.',
  gise: 'Gogili\'de gişe yok: istediğin kadar çizgi çiz, çizim sınırsız ve ücretsiz, kart istenmez. Fiyatı ölçen grafik ve alarm da ücretsiz; yeni üyelere ilk ay Pro hediye.',
  restoran: 'Gogili\'de her şey masada: çizim sınırsız ve ücretsiz, alarm ve ölçüm ücretsiz, kart istenmez. Grafiğe Türkçe sor, yapay zekâ üstüne çizsin; yeni üyelere ilk ay Pro hediye.',
  hesap: 'Gogili\'de çizim sınırsız ve ücretsiz, fiyatı ölçen grafik ve alarm da ücretsiz; limit uyarısı çıkmaz, kart istenmez. Grafiğe Türkçe sor, yapay zekâ üstüne çizsin; yeni üyelere ilk ay Pro hediye.',
  hacim: 'Gogili\'de hacim çubukları mumların hemen altında; hacmin arttığı mumun seviyesini grafiğe çiz, çizim sınırsız ve ücretsiz.',
  fitil: 'Gogili\'de uzun fitilin döndüğü seviyeyi grafiğe çiz, zaman dilimini değiştirip yeniden bak; çizim sınırsız ve ücretsiz.',
  fibo: 'Gogili\'de Fibonacci aracını dipten tepeye çek, seviyeler grafiğe çizilsin; çizim sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz.',
  kirilim: 'Gogili\'de direnç çizgini çiz, üstüne alarm kur; fiyat oraya gelince telefonuna bildirim gelir. Çizim ve alarm sınırsız ve ücretsiz.',
  alarm: 'Gogili\'de seviyeni çiz, alarmını kur; fiyat gelince telefonuna bildirim gelir. Çizim de alarm da sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz.',
};

export const KICKER = { konus: 'GRAFİKLE KONUŞ', stitch: 'GRAFİKLE KONUŞ', ders: 'GRAFİK DERSİ', tuzak: 'TRADER TUZAĞI', ipucu: 'GOGİLİ İPUCU' };

/* ───── küçük çizim parçaları ───── */
const phone = (x, y, w = 300, h = 540, inner = '') => `<g transform="translate(${x - w / 2} ${y - h / 2})"><rect width="${w}" height="${h}" rx="44" fill="#121A24" ${SW}/><rect x="18" y="56" width="${w - 36}" height="${h - 110}" rx="16" fill="#E9F6FA"/><rect x="${w / 2 - 40}" y="22" width="80" height="14" rx="7" fill="#2A3442"/>${inner}</g>`;
const clockFace = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${WH}" ${SW}/>${[...Array(12)].map((_, i) => { const q = i * Math.PI / 6; return `<path d="M${x + Math.sin(q) * r * .78} ${y - Math.cos(q) * r * .78} L${x + Math.sin(q) * r * .9} ${y - Math.cos(q) * r * .9}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="10" fill="${INK}"/>`;
const hand = (sc, x, y, len, w, fast, d = 0) => `<g${a(sc, 'hand', { d, o: `${x} ${y}`, ...(fast ? {} : { r: 1 }) })}><path d="M${x} ${y} V${y - len}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/></g>`;
const bell = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 24 Q-34 -40 0 -40 Q34 -40 34 24 L44 34 H-44 Z" fill="${YL}" stroke="${INK}" stroke-width="5"/><circle cy="44" r="10" fill="${YL}" stroke="${INK}" stroke-width="5"/></g>`;
export const pill = (x, y, s, col, size = 40, w = 0) => { const W = w || s.length * size * .56 + 50; return `<g transform="translate(${x} ${y})"><rect x="${-W / 2}" y="${-size * .85}" width="${W}" height="${size * 1.7}" rx="${size * .85}" fill="${col}" ${SW}/>${T(0, size * .36, s, size)}</g>`; };
const bubble = (x, y, w, s, size = 44, fill = WH, col = INK, sc = '', d = 0) => `<g transform="translate(${x} ${y})"><path d="M0 -50 H${w} a28 28 0 0 1 28 28 V22 a28 28 0 0 1 -28 28 H60 L20 84 L28 50 H0 a28 28 0 0 1 -28 -28 V-22 a28 28 0 0 1 28 -28 Z" fill="${fill}" ${SW}/><text${sc ? a(sc, 'type', { d: d + .2, t: .8 }) : ''} x="10" y="${size * .36}" ${FONT} font-size="${size}" fill="${col}">${s}</text></g>`;
const lock = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 -30 V-60 a30 30 0 0 1 60 0 V-30" fill="none" stroke="${INK}" stroke-width="12"/><rect x="-48" y="-34" width="96" height="78" rx="12" fill="${YL}" ${SW}/><circle cy="2" r="9" fill="${INK}"/></g>`;
const pencil = (sc, path, d = 0, t = 1) => `<g${a(sc, 'follow', { d, t, path })}><g transform="rotate(30) translate(0 -96)"><rect x="-14" y="0" width="28" height="64" fill="${YL}" stroke="${INK}" stroke-width="4"/><path d="M-14 64 L0 92 L14 64 Z" fill="#F7E7C6" stroke="${INK}" stroke-width="4"/><rect x="-14" y="-14" width="28" height="16" fill="#F2A0B0" stroke="${INK}" stroke-width="4"/></g></g>`;
const dash = (sc, x1, x2, y, col, o = {}) => `<g${a(sc, 'growx', { t: .6, ...o })}><path d="M${x1} ${y} H${x2}" stroke="${col}" stroke-width="8" stroke-dasharray="24 14" stroke-linecap="round"/></g>`;
const ring = (x, y, col = GN, r = 26) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${col}" stroke-width="9"/>`;

/* ───── Grafik dersi ───── */
const DESTEK = () => {
  const zz = [[130, 380], [230, 550], [340, 212], [450, 552], [560, 210], [670, 550], [780, 214]];
  return `
  <g${a('fiyat', 'rise')}>${panel(80, 40, 920, 640)}</g>
  <g${a('fiyat', 'draw', { d: .2, t: 2 })}>${line(zz, INK, 10, 'dsl')}</g>
  ${pencil('fiyat', 'dsl', .2, 2)}
  ${dash('taban', 110, 970, 556, GN)}
  ${[230, 450, 670].map((x, i) => `<g${a('taban', 'pop', { d: .4 + i * .2 })}>${ring(x, 552)}</g>`).join('')}
  <g${a('taban', 'pop', { d: 1 })}>${pill(880, 616, 'destek', GN, 34)}</g>
  ${dash('tavan', 110, 970, 208, RD)}
  ${[340, 560, 780].map((x, i) => `<g${a('tavan', 'pop', { d: .4 + i * .2 })}>${ring(x, 212, RD)}</g>`).join('')}
  <g${a('tavan', 'pop', { d: 1, out: 'kirilim' })}>${pill(880, 140, 'direnç', RD, 34)}</g>
  <g${a('kirilim', 'draw', { t: 1.2 })}>${line([[780, 214], [850, 110], [910, 202], [970, 90]], INK, 10)}</g>
  <g${a('kirilim', 'pop', { d: 1 })}>${ring(910, 202, GN, 30)}</g>
  <g${a('kirilim', 'pop wobble', { d: 1.2 })}>${pill(560, 140, 'eski tavan, yeni taban', GN, 34)}</g>`;
};

const TREND = () => `
  <g${a('dipler', 'rise')}>${panel(80, 40, 920, 640)}</g>
  <g${a('dipler', 'draw', { d: .2, t: 1.8 })}>${line([[130, 560], [180, 600], [300, 420], [430, 480], [550, 300], [680, 360], [800, 180]], INK, 10)}</g>
  ${[[180, 600], [430, 480]].map(([x, y], i) => `<g${a('dipler', 'pop', { d: 1.4 + i * .3 })}>${ring(x, y)}</g>`).join('')}
  <g${a('cizgi', 'draw', { t: 1.2 })}><path id="trl" d="M120 629 L960 226" stroke="${CY}" stroke-width="10" stroke-linecap="round" fill="none"/></g>
  ${pencil('cizgi', 'trl', 0, 1.2)}
  <g${a('temas', 'pop wobble')}>${ring(680, 360, YL, 40)}</g>
  <g${a('temas', 'pop', { d: .4 })}>${pill(680, 460, '3. temas', YL, 36)}</g>
  <g${a('kirilma', 'draw', { t: 1 })}>${line([[800, 180], [880, 290], [960, 440]], RD, 10)}</g>
  <g${a('kirilma', 'pop wobble', { d: .9 })}>${T(930, 560, '?', 150, RD)}</g>`;

const LIKID = () => {
  const dom = [...Array(6)].map((_, i) => { const x = 170 + i * 130;
    return `<g${a('zincir', 'tip', { d: .2 + i * .18, t: .45, r: 64, o: `${x + 60} 780` })}><rect x="${x}" y="570" width="60" height="210" rx="10" fill="${WH}" ${SW}/>${T(x + 30, 690, '↓', 54, RD)}</g>`; }).join('');
  return `
  <g${a('pozisyon', 'rise', { dim: 'zincir' })}>${panel(80, 60, 920, 420)}${T(130, 150, 'teminat', 44, '#6B7584', 'start')}
   <rect x="130" y="200" width="820" height="110" rx="55" fill="${LG}" ${SW}/>
   <rect${a('pozisyon', 'growx', { d: .3, t: .9 })} x="130" y="200" width="820" height="110" rx="55" fill="${GN}" ${SW}/></g>
  <g${a('pozisyon', 'pop', { d: .8, dim: 'zincir' })}>${coin(540, 400, 50)}</g>
  <g${a('zarar', 'growxr', { t: 2.2, dim: 'zincir' })}><rect x="300" y="200" width="650" height="110" rx="55" fill="${RD}" ${SW}/></g>
  <g${a('zarar', 'pop', { d: .4, dim: 'zincir' })}>${arrow(820, 380, 640, 380)}</g>
  <g${a('kapanis', 'stamp')}>${stamp(540, 260, 'KAPANDI', RD, -8, 80)}</g>
  ${dom}`;
};

const MUM = () => `
  <g${a('mum', 'pop breathe')}><path d="M330 90 V740" stroke="${GN}" stroke-width="14" stroke-linecap="round"/><rect x="250" y="250" width="160" height="330" rx="12" fill="${GN}" ${SW}/></g>
  <g${a('govde', 'slideR')}>${arrow(640, 250, 440, 250, INK)}${pill(760, 250, 'kapanış', WH, 38)}</g>
  <g${a('govde', 'slideR', { d: .3 })}>${arrow(640, 580, 440, 580, INK)}${pill(760, 580, 'açılış', WH, 38)}</g>
  <g${a('fitil', 'pop', { out: 'uzun' })}>${pill(600, 90, 'en yüksek', YL, 36)}</g>
  <g${a('fitil', 'pop', { d: .3, out: 'uzun' })}>${pill(600, 740, 'en düşük', YL, 36)}</g>
  <g${a('uzun', 'pop')}><path d="M900 110 V610" stroke="${RD}" stroke-width="12" stroke-linecap="round"/><rect x="860" y="520" width="80" height="70" rx="8" fill="${RD}" ${SW}/></g>
  <g${a('uzun', 'draw', { d: .4, t: .9 })}><path d="M800 470 Q760 290 860 140" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-dasharray="18 12"/></g>
  <g${a('uzun', 'pop', { d: 1.1 })}>${arrow(860, 170, 820, 450, INK)}</g>`;

/* ───── Trader tuzağı ───── */
const FOMO = () => `
  <g${a('roket', 'rise')}>${panel(80, 40, 920, 640)}</g>
  <g${a('roket', 'draw', { d: .2, t: 1.4 })}>${line([[130, 620], [300, 590], [440, 600], [560, 520], [640, 380], [700, 220], [740, 110]], GN, 12, 'fml')}</g>
  <g${a('roket', 'follow', { d: .2, t: 1.4, path: 'fml' })}>${coin(0, 0, 34)}</g>
  ${[[200, 150, 'Uçuyor!'], [430, 260, 'Son tren!'], [250, 380, 'Herkes girdi!']].map(([x, y, s], i) => `<g${a('roket', 'pop wobble', { d: 1 + i * .35, out: 'kosu' })}>${bubble(x, y, s.length * 25 + 20, s, 42)}</g>`).join('')}
  <g${a('kosu', 'stamp', { out: 'seviye' })}>${stamp(470, 470, 'FOMO', RD, -8, 110)}</g>
  <g${a('geri', 'draw', { t: 1.2 })}>${line([[740, 110], [800, 260], [850, 220], [940, 470]], RD, 12)}</g>
  <g${a('geri', 'pop', { d: 1 })}>${arrow(900, 160, 960, 330)}</g>
  ${dash('seviye', 110, 970, 470, CY)}
  <g${a('seviye', 'pop', { d: .5 })}>${pill(250, 530, 'seviyem', CY, 36)}</g>`;

const KALDIRAC = () => `
  <g${a('yuzde', 'rise', { dim: 'on' })}>${panel(80, 40, 920, 400)}${line([[130, 230], [300, 210], [470, 250], [640, 220], [780, 240]], INK, 10)}</g>
  <g${a('yuzde', 'draw', { d: .4, t: .6, dim: 'on' })}>${line([[780, 240], [880, 300]], RD, 12)}</g>
  <g${a('yuzde', 'pop', { d: .9, dim: 'on' })}><path d="M930 240 H960 V300 H930" fill="none" stroke="${INK}" stroke-width="6"/>${pill(880, 380, '%2', YL, 44)}</g>
  <g${a('elli', 'stamp', { out: 'on' })}>${stamp(300, 620, '50x', RD, -6, 110)}</g>
  ${[[620, 640], [700, 600], [780, 650], [660, 560], [740, 540]].map(([x, y], i) => `<g${a('elli', 'pop', { d: .3 + i * .1, out: 'kapan', od: i * .12, outfx: 'up' })}>${coin(x, y, 40)}</g>`).join('')}
  <g${a('kapan', 'stamp', { d: .6, out: 'on' })}>${stamp(700, 620, 'KAPANDI', RD, 8, 64)}</g>
  <g${a('on', 'rise')}>${T(130, 560, '50x', 48, INK, 'start')}<rect x="250" y="520" width="120" height="56" rx="28" fill="${RD}" ${SW}/>${T(400, 560, '≈ %2', 44, INK, 'start')}
   ${T(130, 690, '10x', 48, INK, 'start')}</g>
  <g${a('on', 'growx', { d: .3, t: .8 })}><rect x="250" y="650" width="560" height="56" rx="28" fill="${YL}" ${SW}/></g>
  <g${a('on', 'pop', { d: 1 })}>${T(840, 690, '≈ %10', 44, INK, 'start')}</g>`;

const PLAN = () => `
  <g${a('giris', 'rise')}>${panel(80, 40, 920, 640)}</g>
  <g${a('giris', 'draw', { d: .2, t: 1.2 })}>${line([[130, 420], [260, 380], [380, 400], [480, 340]], INK, 10)}</g>
  <g${a('giris', 'pop', { d: 1.2 })}><g transform="translate(480 340)">${dot(GN, 22)}<path d="M0 -20 V-150" stroke="${INK}" stroke-width="8"/><path d="M0 -150 L120 -122 L0 -94 Z" fill="${GN}" ${SW}/></g></g>
  <g${a('giris', 'pop', { d: 1.5, out: 'umut' })}>${T(560, 200, 'giriş ✓', 46, GN, 'start')}</g>
  <g${a('giris', 'pop wobble', { d: 1.8, out: 'umut' })}>${T(820, 200, 'çıkış ?', 46, RD, 'start')}</g>
  <g${a('umut', 'draw', { t: 1.4 })}>${line([[480, 340], [560, 410], [620, 390], [720, 520], [800, 500], [920, 620]], RD, 12)}</g>
  <g${a('umut', 'pop wobble', { d: 1 })}><g transform="translate(770 220)"><ellipse rx="150" ry="90" fill="${WH}" ${SW}/>${T(0, 24, 'döner mi?', 50)}<circle cx="-70" cy="118" r="18" fill="${WH}" ${SW}/><circle cx="-110" cy="160" r="10" fill="${WH}" ${SW}/></g></g>
  ${dash('cikis', 110, 970, 450, RD)}
  <path id="cxl" d="M970 450 H110" fill="none" stroke="none"/>${pencil('cikis', 'cxl', 0, .6)}
  <g${a('cikis', 'pop', { d: .6 })}>${pill(250, 500, 'çıkış', RD, 38)}</g>
  <g${a('cikis', 'pop', { d: .9 })}>${pill(760, 100, 'girmeden önce', CY, 38)}</g>`;

/* 22 Aralık (Utku: "çizimler biraz anlamsız ve kaotik"): her sahnede tek fikir, önceki sahne çekilir */
const EKRAN = () => `
  <g${a('telefon', 'rise')}>${phone(330, 410, 340, 640, `${line([[40, 380], [100, 320], [150, 350], [210, 260], [270, 290]], GN, 8)}<g${a('kapat', 'fade', { t: .5 })}><rect x="18" y="56" width="304" height="530" rx="16" fill="#121A24"/></g>`)}</g>
  <g${a('telefon', 'pop wobble', { d: .5, out: 'yorgun' })}><circle cx="480" cy="120" r="58" fill="${RD}" ${SW}/>${T(480, 140, '47', 58, WH)}</g>
  <g${a('telefon', 'pop', { d: .9, out: 'yorgun' })}>${pill(780, 300, 'bugün 47 kez', WH, 40)}</g>
  <g${a('yorgun', 'pop', { out: 'alarm' })}>${clockFace(780, 400, 170)}</g>
  <g${a('yorgun', 'fade', { out: 'alarm' })}>${hand('yorgun', 780, 400, 100, 12, false)}${hand('yorgun', 780, 400, 135, 8, true)}</g>
  <g${a('yorgun', 'pop', { d: .5, out: 'alarm' })}>${pill(780, 660, 'dakika dakika', YL, 40)}</g>
  <g${a('alarm', 'growx', { t: .5, out: 'kapat' })}><path d="M178 360 H482" stroke="${YL}" stroke-width="8" stroke-dasharray="20 12"/></g>
  <g${a('alarm', 'pop ring', { d: .4, o: '780 420' })}>${bell(780, 430, 2.4)}</g>
  <g${a('alarm', 'pop', { d: .8, out: 'kapat' })}>${pill(780, 660, 'seviyene alarm', YL, 40)}</g>
  <g${a('kapat', 'pop float', { d: .5 })}>${T(330, 360, 'z', 120, GY)}${T(410, 280, 'z', 90, GY)}${T(470, 210, 'z', 64, GY)}</g>
  <g${a('kapat', 'pop', { d: .8 })}>${pill(780, 660, 'gelince haber verir', GN, 40)}</g>`;

/* ───── Gogili ipucu (kanca ve hikâye ürün adı geçmeden; ürün Gogili bölümünde) ───── */
const CIZ = () => `
  <g${a('grafik', 'rise')}>${panel(80, 40, 920, 640)}${[[150, 520, 440, 610, 410], [210, 450, 380, 470, 360], [270, 390, 470, 370, 500], [330, 460, 330, 300, 480], [390, 330, 380, 300, 400], [450, 380, 250, 230, 400], [510, 250, 300, 220, 330], [570, 300, 200, 180, 320], [630, 200, 260, 170, 280], [690, 260, 150, 130, 290], [750, 150, 210, 120, 240], [810, 210, 130, 110, 230], [870, 130, 170, 100, 200]].map(c => candle(...c)).join('')}</g>
  ${[['M110 520 H970', GN], ['M110 160 H970', RD], ['M120 640 L960 140', CY], ['M110 330 H970', YL]].map(([dd, c], i) => `<g${a('dolu', 'draw', { d: i * .35, t: .5 })}><path d="${dd}" stroke="${c}" stroke-width="8" stroke-linecap="round" fill="none"/></g>`).join('')}
  ${[[300, 600, '#7EA6D8'], [520, 260, '#F2A0B0'], [700, 420, GN], [860, 300, CY], [400, 220, YL], [640, 560, RD]].map(([x, y, c], i) => `<g${a('dolu', 'pop', { d: 1.4 + i * .12 })}><rect x="${x - 70}" y="${y - 10}" width="140" height="20" rx="10" fill="${c}" ${SW} transform="rotate(${(i * 23) % 50 - 25} ${x} ${y})"/></g>`).join('')}
  <g${a('limit', 'pop wobble')}><g transform="translate(540 380)">${panel(-330, -170, 660, 340)}${lock(-210, 10, 1.4)}${T(80, -40, 'Limitine', 56)}${T(80, 24, 'ulaştın', 56)}<g transform="translate(80 100)"><rect x="-170" y="-34" width="340" height="68" rx="34" fill="${YL}" ${SW}/>${T(0, 14, 'Planını yükselt', 34)}</g></g></g>`;

const SOR = () => `
  <g${a('soru', 'pop wobble', { out: 'sorular' })}><g transform="translate(540 400)"><ellipse rx="260" ry="200" fill="${WH}" ${SW}/>${T(0, 90, '?', 280, CY)}<path d="M-120 170 L-200 300 L-40 190" fill="${WH}" ${SW}/></g></g>
  ${[[150, 140, 'Destek nerede?'], [260, 380, 'Bu fitil ne anlatıyor?'], [150, 620, 'Trend kırıldı mı?']].map(([x, y, s], i) => `<g${a('sorular', 'slideR', { d: i * .5, out: 'ogren' })}>${bubble(x, y, s.length * 26, s, 46, WH, INK, 'sorular', i * .5)}</g>`).join('')}
  <g${a('ogren', 'pop breathe')}><g transform="translate(540 380)"><circle r="170" fill="${YL}" ${SW}/><rect x="-70" y="160" width="140" height="90" rx="14" fill="${LG}" ${SW}/><path d="M-50 40 Q0 -60 50 40 M0 40 V150" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/></g></g>
  ${[[300, 160], [780, 160], [250, 520], [830, 520]].map(([x, y], i) => `<path${a('ogren', 'pop', { d: .3 + i * .1 })} d="M${x} ${y} L${x + (x < 540 ? -50 : 50)} ${y + (y < 400 ? -50 : 50)}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`).join('')}`;

const ALARM = () => `
  <g${a('bekle', 'pop', { out: 'telefon' })}>${clockFace(540, 380, 230)}</g>
  ${hand('bekle', 540, 380, 140, 16, false)}${hand('bekle', 540, 380, 190, 10, true)}
  <g${a('bekle', 'pop float', { d: .4, out: 'seviye' })}>${T(860, 200, '…', 120, GY)}</g>
  <g${a('seviye', 'rise', { out: 'telefon' })}>${panel(80, 40, 920, 640)}${line([[130, 560], [260, 470], [380, 520], [520, 380], [640, 430], [780, 300], [940, 340]], INK, 10)}</g>
  ${dash('seviye', 110, 970, 200, YL, { d: .4, out: 'telefon' })}
  <g${a('seviye', 'pop', { d: .9, out: 'telefon' })}>${pill(860, 260, 'seviyem', YL, 36)}</g>
  <g${a('telefon', 'rise')}>${phone(540, 410, 380, 700)}</g>
  <g${a('telefon', 'drop', { d: .5, t: .55 })}><g transform="translate(540 230)">${panel(-170, -60, 340, 120)}${T(0, -6, 'Seviyene geldi', 34)}${T(0, 36, 'fiyat alarmı', 28, '#6B7584')}</g></g>
  <g${a('telefon', 'pop ring', { d: .9, o: '540 520' })}>${bell(540, 520, 2.2)}</g>`;


/* Yapay zekâ asistanı: soru yazılır, cevap grafiğin üstüne çizilir. Üç dip aynı seviyeye (y 560) dokunur, destek çizgisi fitillerin altından geçer, mumları kesmez. */
const AI_CANDLES = [[150, 300, 380, 280, 400], [210, 380, 470, 370, 490], [270, 470, 520, 460, 560], [330, 520, 430, 420, 530], [390, 430, 360, 340, 440], [450, 360, 450, 350, 470], [510, 450, 520, 440, 560], [570, 520, 420, 400, 530], [630, 420, 340, 320, 430], [690, 340, 460, 330, 480], [750, 460, 530, 450, 560], [810, 530, 400, 390, 540], [870, 400, 280, 260, 410]];
const ASISTAN = () => `
  <g${a('yazdim', 'rise')}>${panel(80, 190, 920, 500)}${AI_CANDLES.map(([x, o, c, h, l]) => candle(x, o + 40, c + 40, h + 40, l + 40)).join('')}</g>
  <g${a('yazdim', 'slideR', { d: .3, out: 'daha' })}>${bubble(140, 110, 560, 'BTC\'de destek nerede?', 50, WH, INK, 'yazdim', .3)}</g>
  <g${a('cizdi', 'draw', { t: .9 })}><path id="aisl" d="M110 607 H970" stroke="${GN}" stroke-width="10" stroke-linecap="round" fill="none"/></g>
  ${pencil('cizdi', 'aisl', 0, .9)}
  ${[270, 510, 750].map((x, i) => `<g${a('cizdi', 'pop', { d: .9 + i * .2 })}>${ring(x, 600, GN, 30)}</g>`).join('')}
  <g${a('cizdi', 'pop wobble', { d: 1.5 })}>${pill(860, 650, 'destek', GN, 36)}</g>
  <g${a('neden', 'rise', { t: .4, out: 'daha' })}><g transform="translate(110 748)"><path d="M30 -56 H830 a30 30 0 0 1 30 30 V26 a30 30 0 0 1 -30 30 H30 L-14 70 L0 26 V-26 a30 30 0 0 1 30 -30 Z" fill="#121A24" ${SW}/><circle cx="54" cy="0" r="20" fill="none" stroke="${CY}" stroke-width="7"/><text${a('neden', 'type', { d: .3, t: 1 })} x="94" y="14" ${FONT} font-size="40" fill="#E6EDF3">Fiyat buradan 3 kez döndü.</text></g></g>
  ${[[140, 110, 'Bu fitil ne anlatıyor?'], [300, 730, 'Trend kırıldı mı?']].map(([x, y, s], i) => `<g${a('daha', 'slideR', { d: i * .4 })}>${bubble(x, y, s.length * 26, s, 46, WH, INK, 'daha', i * .4)}</g>`).join('')}`;

/* Mizah: çizerken limite takılan adam, Gogili'de ferahlar. Rakip adı ya da logosu yok, yalnız tanıdık uyarı. */
const SKIN = '#F2C9A0';
const face = (sc, mood, o = {}) => { const g = inner => `<g${a(sc, 'pop', o)}>${inner}</g>`;
  if (mood === 'sakin') return g(`<circle cx="170" cy="610" r="9" fill="${INK}"/><circle cx="230" cy="610" r="9" fill="${INK}"/><path d="M165 645 Q200 672 235 645" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`);
  if (mood === 'sok') return g(`${[170, 230].map(x => `<circle cx="${x}" cy="605" r="20" fill="${WH}" stroke="${INK}" stroke-width="5"/><circle cx="${x}" cy="607" r="7" fill="${INK}"/>`).join('')}<ellipse cx="200" cy="660" rx="18" ry="24" fill="${INK}"/><path d="M290 560 Q306 590 290 600 Q274 590 290 560 Z" fill="#7EA6D8" ${SW}/>`);
  if (mood === 'kizgin') return g(`<path d="M148 584 L190 600 M252 584 L210 600" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cx="172" cy="614" r="8" fill="${INK}"/><circle cx="228" cy="614" r="8" fill="${INK}"/><path d="M165 668 Q200 644 235 668" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><g transform="translate(360 520)"><ellipse rx="86" ry="56" fill="${WH}" ${SW}/>${T(0, 18, '#@!', 50, RD)}</g>`);
  return g(`<path d="M152 612 Q170 594 188 612 M212 612 Q230 594 248 612" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="640" r="14" fill="#F2A0B0"/><circle cx="250" cy="640" r="14" fill="#F2A0B0"/><path d="M162 640 Q200 690 238 640 Z" fill="${INK}"/>`); };
const FERAH = () => `
  <g${a('ciziyor', 'rise')}>${panel(80, 40, 920, 440)}${AI_CANDLES.map(([x, o, c, h, l]) => candle(x, o - 180, c - 180, h - 180, l - 180)).join('')}</g>
  <g${a('ciziyor', 'draw', { d: .2, t: .6, out: 'sil', outfx: 'fall' })}><path id="fl1" d="M110 387 H970" stroke="${GN}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
  <g${a('ciziyor', 'draw', { d: .9, t: .6 })}><path d="M110 74 H970" stroke="${RD}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
  ${pencil('ciziyor', 'fl1', .2, .6)}
  <g${a('ciziyor', 'rise')}><rect x="100" y="700" width="200" height="160" rx="60" fill="${CY}" ${SW}/><circle cx="200" cy="620" r="82" fill="${SKIN}" ${SW}/></g>
  ${face('ciziyor', 'sakin', { out: 'limit' })}
  <g${a('limit', 'pop wobble', { out: 'ferah', outfx: 'fall' })}><g transform="translate(640 260)">${panel(-300, -150, 600, 300)}${lock(-190, 10, 1.3)}${T(80, -30, 'Limitine', 52)}${T(80, 30, 'ulaştın', 52)}<g transform="translate(80 100)"><rect x="-150" y="-30" width="300" height="60" rx="30" fill="${YL}" ${SW}/>${T(0, 12, 'Planını yükselt', 30)}</g></g></g>
  ${face('limit', 'sok', { out: 'sil' })}
  <g${a('sil', 'pop wobble', { out: 'ferah' })}><g transform="translate(640 560) rotate(-20)"><rect x="-80" y="-36" width="160" height="72" rx="14" fill="#F2A0B0" ${SW}/><rect x="-80" y="-36" width="56" height="72" rx="14" fill="${WH}" ${SW}/></g></g>
  <g${a('sil', 'draw', { d: .5, t: .5 })}><path d="M110 250 H970" stroke="${YL}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
  ${face('sil', 'kizgin', { out: 'ferah' })}
  ${[['M110 387 H970', GN], ['M110 180 H970', CY], ['M110 320 H970', '#7EA6D8'], ['M110 130 H970', '#F2A0B0']].map(([dd, c], i) => `<g${a('ferah', 'draw', { d: .3 + i * .3, t: .45 })}><path d="${dd}" stroke="${c}" stroke-width="8" stroke-linecap="round" fill="none"/></g>`).join('')}
  ${face('ferah', 'ferah')}
  <g${a('ferah', 'pop float', { d: .6 })}>${T(400, 600, 'Ohh…', 90, GN)}</g>
  <g${a('ferah', 'pop', { d: 1.6 })}>${pill(780, 700, 'uyarı yok', GN, 40)}</g>`;

/* ───── Yeni senaryolar (18 Aralık): görünmeyen duvar, intikam işlemi, indikatör çorbası ───── */
const DUVAR = () => {
  const rows = [60, 90, 70, 240, 80, 50, 70, 110, 60, 90, 140, 60, 80];
  const bricks = [0, 1].map(r => [...Array(9)].map((_, i) => { const x = 104 + i * 66 - (r ? 33 : 0); return x < 100 ? '' : `<rect x="${x}" y="${196 + r * 34}" width="${Math.min(64, 690 - x)}" height="32" rx="4" fill="#C9694F" stroke="${INK}" stroke-width="4"/>`; }).join('')).join('');
  return `
  <g${a('fiyat', 'rise')}>${panel(80, 60, 620, 640)}</g>
  <g${a('fiyat', 'draw', { d: .2, t: 1.6 })}>${line([[110, 620], [200, 430], [260, 510], [340, 272], [400, 390], [470, 270], [530, 370], [600, 272], [670, 340]], INK, 10)}</g>
  ${[340, 470, 600].map((x, i) => `<g${a('fiyat', 'pop', { d: 1 + i * .25 })}>${ring(x, 272, RD)}</g>`).join('')}
  <g${a('duvar', 'rise')}>${panel(730, 60, 270, 640)}${T(865, 112, 'EMİR DEFTERİ', 26, GY)}</g>
  ${rows.map((w, i) => `<rect${a('duvar', 'growxr', { d: .2 + i * .06, t: .4, ...(i === 3 ? { out: 'kalkar' } : {}) })} x="${980 - w}" y="${124 + i * 44}" width="${w}" height="32" rx="6" fill="${i < 6 ? RD : GN}" fill-opacity="${i === 3 ? 1 : .7}"/>`).join('')}
  <g${a('duvar', 'pop', { d: 1 })}>${ring(840, 280, YL, 30)}</g>
  <g${a('tavan', 'drop', { out: 'kalkar' })}>${bricks}</g>
  <g${a('tavan', 'pop wobble', { d: .5, out: 'kalkar' })}>${pill(390, 140, 'satış duvarı', RD, 36)}</g>
  <g${a('kalkar', 'stamp')}>${stamp(865, 280, 'İPTAL', RD, -12, 52)}</g>
  <g${a('kalkar', 'draw', { d: .4, t: .6 })}><path d="M670 340 L690 150" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-dasharray="20 14" fill="none"/></g>
  <g${a('kalkar', 'pop wobble', { d: .7 })}>${pill(390, 140, 'gerçek mi?', YL, 36)}</g>`;
};

const INTIKAM = () => `
  <g${a('kayip', 'rise')}>${panel(80, 40, 920, 380)}</g>
  <g${a('kayip', 'draw', { d: .2, t: 1.2 })}>${line([[120, 110], [260, 140], [360, 120], [480, 230], [560, 210], [700, 330], [800, 310], [960, 380]], RD, 12)}</g>
  <g${a('kayip', 'pop', { d: 1.2 })}>${pill(800, 120, 'kayıp', RD, 40)}</g>
  <g${a('kayip', 'rise')}><rect x="100" y="700" width="200" height="160" rx="60" fill="${CY}" ${SW}/><circle cx="200" cy="620" r="82" fill="${SKIN}" ${SW}/></g>
  ${face('kayip', 'sok', { out: 'ofke' })}
  ${face('ofke', 'kizgin', { out: 'mola' })}
  <g${a('intikam', 'pop wobble', { out: 'zincir' })}><g transform="translate(720 560)"><rect x="-220" y="-70" width="440" height="140" rx="70" fill="${RD}" ${SW}/>${T(0, 22, 'HEMEN GİR', 60, WH)}</g></g>
  <g${a('intikam', 'stamp', { d: .6, out: 'zincir' })}>${stamp(720, 700, 'PLANSIZ', INK, -8, 48)}</g>
  ${[0, 1, 2, 3, 4].map(i => { const x = 470 + i * 100; return `<g${a('zincir', 'tip', { d: .2 + i * .18, t: .45, r: 62, o: `${x + 50} 780`, out: 'mola' })}><rect x="${x}" y="560" width="50" height="220" rx="10" fill="${WH}" ${SW}/><circle cx="${x + 25}" cy="620" r="8" fill="${INK}"/><circle cx="${x + 25}" cy="720" r="8" fill="${INK}"/></g>`; }).join('')}
  <g${a('mola', 'rise')}><g transform="translate(740 650)"><path d="M-90 -70 H90 L76 90 H-76 Z" fill="${WH}" ${SW}/><path d="M90 -40 q60 0 60 50 q0 50 -66 50" fill="none" stroke="${INK}" stroke-width="10"/><rect x="-60" y="-10" width="120" height="16" rx="8" fill="#B07A4F"/></g></g>
  ${[700, 780].map((x, i) => `<path${a('mola', 'steam', { d: .4 + i * .3 })} d="M${x} 560 q-16 -26 0 -52 q16 -26 0 -52" fill="none" stroke="${GY}" stroke-width="7" stroke-linecap="round"/>`).join('')}
  ${face('mola', 'sakin')}
  <g${a('mola', 'pop', { d: .8 })}>${pill(560, 470, 'mola', GN, 40)}</g>`;

const CORBA = () => {
  const cols = [CY, RD, GN, YL, '#B48CF2', '#F2A0B0', '#7EA6D8', '#D98E2B', GY, CY, RD, GN];
  const waves = cols.map((c, k) => line([...Array(21)].map((_, j) => { const x = 110 + j * 43; return [x, Math.round(110 + k * 26 + 46 * Math.sin(x / (70 + k * 9) + k))]; }), c, 6));
  return `
  <g${a('ekledi', 'rise')}>${panel(80, 40, 920, 440)}${AI_CANDLES.map(([x, o, c, h, l]) => candle(x, o - 180, c - 180, h - 180, l - 180)).join('')}</g>
  ${waves.map((w, k) => `<g${a('ekledi', 'draw', { d: .3 + k * .12, t: .5, out: 'sildi' })}>${w}</g>`).join('')}
  <g${a('ekledi', 'pop', { d: 1.8, out: 'liste' })}>${pill(820, 600, '15 indikatör', YL, 40)}</g>
  <g${a('ekledi', 'rise')}><rect x="100" y="700" width="200" height="160" rx="60" fill="${CY}" ${SW}/><circle cx="200" cy="620" r="82" fill="${SKIN}" ${SW}/></g>
  ${face('ekledi', 'sakin', { out: 'celiski' })}
  ${[['ortalama', 520, 560], ['bant', 800, 560], ['osilatör', 540, 680], ['bulut', 820, 680]].map(([s, x, y], i) => `<g${a('liste', 'pop', { d: i * .25, out: 'celiski' })}>${pill(x, y, s, [CY, '#B48CF2', '#F2A0B0', '#7EA6D8'][i], 40)}</g>`).join('')}
  <g${a('celiski', 'pop', { out: 'kayboldu' })}>${arrow(560, 740, 560, 560, GN)}${pill(560, 790, 'yukarı', GN, 34)}</g>
  <g${a('celiski', 'pop', { d: .4, out: 'kayboldu' })}>${arrow(820, 560, 820, 740, RD)}${pill(820, 790, 'aşağı', RD, 34)}</g>
  ${face('celiski', 'sok', { out: 'kayboldu' })}
  <g${a('kayboldu', 'pop wobble', { out: 'sildi' })}>${T(540, 330, '?', 260, RD)}</g>
  <g${a('kayboldu', 'pop', { d: .4, out: 'sildi' })}>${pill(690, 650, 'mumlar nerede?', YL, 40)}</g>
  ${face('kayboldu', 'kizgin', { out: 'sildi' })}
  <g${a('sildi', 'erase', { d: .1 })}><g transform="translate(540 220) rotate(-20)"><rect x="-80" y="-36" width="160" height="72" rx="14" fill="#F2A0B0" ${SW}/><rect x="-80" y="-36" width="56" height="72" rx="14" fill="${WH}" ${SW}/></g></g>
  ${face('sildi', 'ferah')}
  <g${a('soru', 'slideR')}>${bubble(470, 640, 400, 'Destek nerede?', 46, WH, INK, 'soru', 0)}</g>
  <g${a('soru', 'draw', { d: .6, t: .7 })}><path id="csl" d="M110 387 H970" stroke="${GN}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
  ${pencil('soru', 'csl', .6, .7)}
  <g${a('soru', 'pop', { d: 1.4 })}>${pill(880, 440, 'destek', GN, 34)}</g>`;
};

/* ───── Grafik dersi, 20 Aralık eki (Utku: "Grafik Dersi temalı video tiktokta en iyi geri dönüşü aldı.") ───── */
const HACIM = () => {
  const C = [[170, 520, 480, 470, 540], [250, 480, 450, 430, 500], [330, 450, 470, 430, 490], [410, 470, 430, 420, 480], [490, 430, 410, 395, 445], [570, 410, 420, 395, 440], [650, 420, 300, 290, 430], [730, 300, 190, 170, 310], [810, 190, 210, 160, 225], [890, 210, 170, 150, 230]];
  const V = [50, 40, 45, 35, 40, 38, 150, 180, 60, 45];
  return `
  <g${a('fiyat', 'rise')}>${panel(80, 40, 920, 740)}</g>
  ${C.map((c, i) => `<g${a('fiyat', 'grow', { d: .2 + i * .1, t: .3 })}>${candle(...c)}</g>`).join('')}
  ${V.map((h, i) => `<g${a('cubuk', 'grow', { d: i * .08, t: .3 })}><rect x="${C[i][0] - 24}" y="${740 - h}" width="48" height="${h}" rx="6" fill="${GY}" ${SW}/></g>`).join('')}
  <g${a('cubuk', 'pop', { d: 1 })}>${pill(250, 610, 'hacim', GY, 34)}</g>
  ${[6, 7].map((i, k) => `<g${a('yuksek', 'grow', { d: k * .15, t: .3 })}><rect x="${C[i][0] - 24}" y="${740 - V[i]}" width="48" height="${V[i]}" rx="6" fill="${YL}" ${SW}/></g>`).join('')}
  <g${a('yuksek', 'pop wobble', { d: .3 })}><ellipse cx="690" cy="300" rx="110" ry="170" fill="none" stroke="${YL}" stroke-width="9"/></g>
  <g${a('yuksek', 'pop', { d: .6, out: 'tek' })}>${pill(450, 110, 'yüksek hacim', YL, 36)}</g>
  <g${a('tek', 'pop wobble')}>${pill(450, 110, 'fiyatla birlikte oku', GN, 36)}</g>`;
};

const FITIL = () => `
  <g${a('mum', 'pop breathe')}><path d="M400 150 V700" stroke="${GN}" stroke-width="14" stroke-linecap="round"/><rect x="330" y="220" width="140" height="150" rx="12" fill="${GN}" ${SW}/></g>
  <g${a('mum', 'pop', { d: .5, out: 'ust' })}>${pill(720, 290, 'gövde küçük', WH, 36)}</g>
  <g${a('alt', 'draw', { t: .9 })}><path d="M470 420 Q560 640 450 700 Q560 620 480 400" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-dasharray="18 12"/></g>
  <g${a('alt', 'pop', { d: .6 })}>${ring(400, 690, YL, 40)}</g>
  <g${a('alt', 'pop', { d: .9, out: 'ust' })}>${pill(720, 560, 'indi, geri döndü', YL, 36)}</g>
  <g${a('ust', 'pop')}><path d="M800 90 V520" stroke="${RD}" stroke-width="14" stroke-linecap="round"/><rect x="740" y="430" width="120" height="90" rx="12" fill="${RD}" ${SW}/></g>
  <g${a('ust', 'pop', { d: .4 })}>${ring(800, 100, YL, 40)}</g>
  <g${a('ust', 'pop', { d: .7, out: 'zaman' })}>${pill(560, 760, 'yükseliş geri itildi', RD, 36)}</g>
  <g${a('zaman', 'pop')}>${pill(300, 760, '1 dakika', GY, 36)}</g>
  <g${a('zaman', 'pop wobble', { d: .3 })}>${T(540, 790, '≠', 90)}</g>
  <g${a('zaman', 'pop', { d: .5 })}>${pill(780, 760, '1 gün', YL, 44)}</g>`;

const FIBO = () => {
  const lv = [[.382, '38,2', YL], [.5, '50', CY], [.618, '61,8', GN]], y = r => Math.round(150 + 500 * r);
  return `
  <g${a('hareket', 'rise')}>${panel(80, 40, 920, 700)}</g>
  <g${a('hareket', 'draw', { d: .2, t: 1.6 })}>${line([[150, 650], [300, 520], [380, 580], [560, 330], [640, 400], [850, 150]], INK, 10)}</g>
  <g${a('hareket', 'pop', { d: 1.6 })}>${pill(540, 100, 'aynı üç oran', WH, 36)}</g>
  <g${a('cek', 'draw', { t: .9 })}><path id="fbl" d="M150 650 L850 150" stroke="${GY}" stroke-width="7" stroke-dasharray="18 12" stroke-linecap="round" fill="none"/></g>
  ${pencil('cek', 'fbl', 0, .9)}
  ${[[150, '100'], [650, '0']].map(([yy, s], i) => `<g${a('cek', 'growx', { d: .8 + i * .2, t: .4 })}><path d="M110 ${yy === 150 ? 650 : 150} H970" stroke="${GY}" stroke-width="6"/></g><g${a('cek', 'pop', { d: 1 + i * .2 })}>${pill(920, (yy === 150 ? 650 : 150) - 40, s, WH, 30)}</g>`).join('')}
  ${lv.map(([r, s, c], i) => `<g${a('oran', 'growx', { d: i * .3, t: .5 })}><path d="M110 ${y(r)} H970" stroke="${c}" stroke-width="8" stroke-dasharray="24 14" stroke-linecap="round"/></g><g${a('oran', 'pop', { d: .3 + i * .3 })}>${pill(910, y(r) - 38, s, c, 32)}</g>`).join('')}
  <g${a('oran', 'draw', { d: 1.2, t: .8 })}>${line([[850, 150], [900, 260], [950, y(.382)]], RD, 10)}</g>
  <g${a('oran', 'pop', { d: 1.9 })}>${ring(950, y(.382), YL, 30)}</g>
  <g${a('yasa', 'stamp')}>${stamp(500, 470, 'YASA DEĞİL', RD, -8, 60)}</g>`;
};

const KIRILIM = () => `
  <g${a('tavan', 'rise')}>${panel(80, 40, 920, 700)}</g>
  ${dash('tavan', 110, 970, 300, RD, { d: .2 })}
  <g${a('tavan', 'draw', { d: .4, t: 1.4 })}>${line([[130, 620], [230, 320], [330, 500], [430, 312], [530, 470], [620, 312]], INK, 10)}</g>
  <g${a('tavan', 'pop', { d: 1.6 })}>${pill(880, 250, 'direnç', RD, 34)}</g>
  <g${a('cikis', 'draw', { t: .6 })}>${line([[620, 312], [700, 190]], INK, 10)}</g>
  <g${a('cikis', 'pop wobble', { d: .6 })}>${pill(700, 120, 'kırıldı mı?', YL, 38)}</g>
  <g${a('kapanis', 'grow', { t: .4 })}>${candle(760, 330, 240, 180, 350, 44)}</g>
  <g${a('kapanis', 'pop', { d: .4, out: 'sahte' })}>${pill(330, 130, 'kapanışa bak', GN, 38)}</g>
  <g${a('sahte', 'draw', { t: .8 })}>${line([[760, 240], [840, 400], [930, 500]], RD, 10)}</g>
  <g${a('sahte', 'stamp', { d: .6 })}>${stamp(450, 610, 'SAHTE KIRILIM', RD, -8, 56)}</g>`;

/* ───── Esprili seri (18 Aralık, Utku: "Rakiplerin her şeyi kısıtlaması ama gogilinin çizim ve ölçümde bedava olması... espritüel. Catchy.") Rakip adı yok. ───── */
const GISE = () => `
  <g${a('yol', 'rise')}>${panel(80, 40, 920, 380)}</g>
  <g${a('yol', 'rise', { d: .1 })}><rect x="40" y="560" width="1000" height="150" fill="#5B6472" ${SW}/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${80 + i * 170}" y="628" width="90" height="14" rx="7" fill="${WH}"/>`).join('')}</g>
  <g${a('yol', 'rise', { d: .2 })}><g transform="translate(760 440)"><rect x="-70" y="0" width="140" height="140" fill="${WH}" ${SW}/><path d="M-90 0 L0 -60 L90 0 Z" fill="${RD}" ${SW}/><rect x="-44" y="30" width="88" height="56" rx="6" fill="#EAF7FB" stroke="${INK}" stroke-width="4"/>${T(0, -14, 'GİŞE', 34, WH)}</g></g>
  <g${a('yol', 'slideR', { d: .4 })}><g transform="translate(330 600) rotate(90)"><rect x="-22" y="-120" width="44" height="170" fill="${YL}" ${SW}/><path d="M-22 50 L0 92 L22 50 Z" fill="#F7E7C6" ${SW}/><rect x="-22" y="-140" width="44" height="24" fill="#F2A0B0" ${SW}/></g></g>
  <g${a('destek', 'draw', { t: .6 })}><path d="M110 340 H970" stroke="${GN}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
  <g${a('destek', 'drop', { d: .5 })}>${coin(860, 380, 40, '₺')}</g>
  <g${a('trend', 'draw', { t: .6 })}><path d="M110 380 L970 110" stroke="${CY}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
  <g${a('trend', 'drop', { d: .5 })}>${coin(560, 300, 40, '₺')}</g>
  <g${a('bariyer', 'tip', { t: .5, r: 90, o: '690 530' })}><g><rect x="690" y="518" width="300" height="24" rx="12" fill="${RD}" ${SW}/>${[0, 1, 2].map(i => `<rect x="${730 + i * 90}" y="518" width="40" height="24" fill="${WH}"/>`).join('')}</g></g>
  <g${a('bariyer', 'pop wobble', { d: .5, out: 'otoyol' })}><g transform="translate(540 200)">${panel(-290, -90, 580, 180)}${lock(-200, 20, .9)}${T(40, -6, 'Limitine ulaştın', 44)}${T(40, 50, 'planını yükselt', 34, '#6B7584')}</g></g>
  <g${a('otoyol', 'stamp')}>${stamp(540, 200, 'ÇİZGİ OTOYOL DEĞİL', RD, -6, 48)}</g>`;

const RESTORAN = () => `
  <g${a('masa', 'rise')}><rect x="60" y="560" width="960" height="40" rx="10" fill="#C8925F" ${SW}/><ellipse cx="540" cy="520" rx="190" ry="50" fill="${WH}" ${SW}/><ellipse cx="540" cy="512" rx="120" ry="28" fill="#EDE6D8"/></g>
  <g${a('masa', 'drop', { d: .3 })}><g transform="translate(250 380)"><rect x="-8" y="0" width="16" height="170" rx="8" fill="${GY}" ${SW}/><path d="M-30 -80 V-10 Q-30 10 0 10 Q30 10 30 -10 V-80 M-10 -80 V0 M10 -80 V0" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/></g></g>
  <g${a('masa', 'pop', { d: .6 })}>${pill(250, 650, 'ücretsiz', GN, 34)}</g>
  <g${a('bicak', 'drop')}><g transform="translate(830 380)"><rect x="-10" y="40" width="20" height="130" rx="8" fill="#5B4636" ${SW}/><path d="M-12 40 V-90 Q20 -60 14 40 Z" fill="${GY}" ${SW}/></g></g>
  <g${a('bicak', 'pop wobble', { d: .3 })}>${lock(890, 300, .7)}</g>
  <g${a('bicak', 'pop', { d: .5 })}>${pill(830, 650, 'Pro', YL, 40)}</g>
  <g${a('pecete', 'drop')}><g transform="translate(540 250) rotate(-8)"><path d="M-100 -70 H100 L80 70 H-80 Z" fill="#F2A0B0" ${SW}/></g></g>
  <g${a('pecete', 'pop wobble', { d: .4, out: 'grafik' })}>${pill(540, 120, 'Premium', '#B48CF2', 44)}</g>
  <g${a('grafik', 'rise', { out: 'paket' })}><g transform="translate(540 330)">${panel(-300, -260, 600, 520)}${T(0, -180, 'MENÜ', 56)}
   ${[['Grafik', 'bedava', GN], ['3. indikatör', 'Pro', YL], ['Fazla çizgi', 'Premium', '#B48CF2'], ['Alarm', 'Pro', YL]].map(([k, v, c], i) => `<g${a('grafik', 'fade', { d: .3 + i * .35 })}>${T(-250, -90 + i * 90, k, 42, INK, 'start')}<g transform="translate(170 ${-104 + i * 90})"><rect x="-90" y="-30" width="180" height="56" rx="28" fill="${c}" ${SW}/>${T(0, 12, v, 32)}</g></g>`).join('')}</g></g>
  <g${a('paket', 'pop wobble')}><g transform="translate(540 330)">${panel(-300, -200, 600, 400)}${T(0, -100, 'Yemekten önce', 48)}${T(0, -30, 'paketini seç:', 48)}${[['Temel', -190], ['Pro', 0], ['Premium', 190]].map(([k, x]) => `<g transform="translate(${x} 90)"><rect x="-84" y="-40" width="168" height="80" rx="20" fill="${YL}" ${SW}/>${T(0, 14, k, 34)}</g>`).join('')}</g></g>
  <g${a('paket', 'stamp', { d: .6 })}>${stamp(760, 640, 'AÇ KALDIN', RD, -10, 52)}</g>`;

const HESAP = () => `
  <g${a('makine', 'rise', { out: 'grafik' })}><g transform="translate(360 420)"><rect x="-210" y="-330" width="420" height="660" rx="40" fill="#2A3442" ${SW}/><rect x="-170" y="-290" width="340" height="140" rx="14" fill="#C9E8C9" ${SW}/>
   ${[...Array(12)].map((_, i) => `<rect x="${-170 + (i % 3) * 120}" y="${-110 + Math.floor(i / 3) * 105}" width="100" height="85" rx="16" fill="${i % 3 === 2 ? YL : '#E6EDF3'}" ${SW}/>`).join('')}</g></g>
  <g${a('iki', 'type', { out: 'limit' })}><text x="510" y="235" text-anchor="end" ${FONT} font-size="80" fill="${INK}">2+2=4</text></g>
  <g${a('limit', 'pop wobble', { out: 'grafik' })}><g transform="translate(360 200)">${lock(-110, 30, .6)}${T(40, 16, 'LİMİT', 64, RD)}</g></g>
  <g${a('limit', 'pop', { d: .4, out: 'grafik' })}><g transform="translate(800 300)">${panel(-210, -110, 420, 220)}${T(0, -30, '5 işlem bitti', 40)}${T(0, 40, 'planını yükselt', 34, '#6B7584')}</g></g>
  <g${a('komik', 'pop', { out: 'grafik' })}><g transform="translate(800 560)"><rect x="-90" y="-20" width="180" height="20" rx="10" fill="${INK}"/>${T(0, 80, 'para at', 40)}</g></g>
  <g${a('komik', 'drop', { d: .3, out: 'grafik' })}>${coin(800, 470, 50, '₺')}</g>
  <g${a('komik', 'pop float', { d: .7, out: 'grafik' })}>${T(800, 180, 'Ha ha?', 72, RD)}</g>
  <g${a('grafik', 'rise')}>${panel(80, 60, 920, 520)}${AI_CANDLES.map(([x, o, c, h, l]) => candle(x, o - 120, c - 120, h - 120, l - 120)).join('')}</g>
  <g${a('grafik', 'draw', { d: .4, t: .6 })}><path d="M110 447 H970 M110 140 H970" stroke="${GN}" stroke-width="8" stroke-dasharray="20 12" fill="none"/></g>
  <g${a('grafik', 'grow', { d: 1, t: .5 })}><path d="M930 140 V447" stroke="${YL}" stroke-width="10" stroke-linecap="round"/></g>
  <g${a('grafik', 'pop', { d: 1.4 })}>${pill(540, 680, 'ölçmek de ücretli mi?', YL, 44)}</g>`;

/* Seri bankası. scenes, kalıp metnin anahtar kelimelerine göre sıralıdır. */
const S = (id, kind, title, svg, scenes, facts, body, tags, tail) => ({ id, kind, kicker: KICKER[kind], title, svg, scenes: () => scenes, facts, tags, link: LINK[id],
  bridge: 'koz', shots: 'sinirsiz', fallback: () => tail ? `${body} ${tail}` : `${body} ${LINK[id]} ${KOZ_END}`, beats: () => scenes.slice(0, 4).map(s => [s.big, s.small]) });

export const SERI = [
  S('destek', 'ders', 'Destek ve direnç', DESTEK, [
    { id: 'fiyat', big: '3 kez aynı yer', small: 'tesadüf mü?' },
    { id: 'taban', cue: /^destek|^taban/, big: 'Destek', small: 'fiyatın durup döndüğü taban' },
    { id: 'tavan', cue: /^direnç|^tavan/, big: 'Direnç', small: 'yükselişin durduğu tavan' },
    { id: 'kirilim', opt: true, cue: /^kırıl|^rol|^eski/, big: 'Roller değişir', small: 'eski tavan, yeni taban' }],
  ['Destek, fiyatın düşerken daha önce defalarca durup geri döndüğü seviyedir; direnç, yükselirken durduğu seviyedir.', 'Bu seviyelerde bekleyen emirler birikebilir.', 'Bir seviye kırılınca rolü değişebilir: eski direnç yeni destek olabilir.', 'Seviyeler kesin çizgi değil, bölgedir.'],
  'Fiyat aynı yerden üç kez döndü, tesadüf değil. Fiyatın düşerken defalarca durup döndüğü seviyeye destek, yükselirken durduğu seviyeye direnç denir. Bu seviyelerde bekleyen emirler birikir. Kırılınca roller değişebilir, eski tavan yeni taban olur.',
  '#grafik #teknikanaliz #destekdirenç'),
  S('trend', 'ders', 'Trend çizgisi', TREND, [
    { id: 'dipler', big: 'Yanlış yerden mi?', small: 'çoğu çizgi buradan şaşar' },
    { id: 'cizgi', cue: /^yükselen|^birleştir|^çizgi/, big: 'Trend çizgisi', small: 'yükselen dipleri birleştirir' },
    { id: 'temas', cue: /^üçüncü|^dokun/, big: '3. temas', small: 'çizgi daha çok konuşulur' },
    { id: 'kirilma', opt: true, cue: /^kırıl|^zayıf/, big: 'Kırılırsa?', small: 'eğilim zayıflayabilir, her zaman değil' }],
  ['Yükselen trend çizgisi en az iki yükselen dibi birleştirir.', 'Fiyatın çizgiye üçüncü kez dokunması çizgiyi daha anlamlı yapar.', 'Çizginin kırılması eğilimin zayıfladığına işaret olabilir, ama her zaman böyle olmaz.'],
  'Trend çizgini yanlış yerden çiziyor olabilirsin. Yükselen trend çizgisi tepeleri değil, en az iki yükselen dibi birleştirir. Fiyat çizgiye üçüncü kez dokununca çizgi daha çok konuşulur. Kırılması eğilimin zayıfladığını gösterebilir, ama her zaman böyle olmaz.',
  '#grafik #teknikanaliz #trend'),
  S('likidasyon', 'ders', 'Likidasyon nedir', LIKID, [
    { id: 'pozisyon', big: 'Kimse satmıyor', small: 'ama fiyat çakılıyor' },
    { id: 'zarar', cue: /^teminat|^zarar|^karşıla/, big: 'Zarar büyür', small: 'teminat erir' },
    { id: 'kapanis', cue: /^borsa|^zorla|^kapat/, big: 'Likidasyon', small: 'pozisyon zorla kapanır' },
    { id: 'zincir', cue: /^satış|^hızlan|^düşüşü/, big: 'Zincirleme satış', small: 'her kapanış bir satış emri' }],
  ['Kaldıraçlı işlemde teminat zararı karşılayamayınca borsa pozisyonu zorla kapatır; buna likidasyon denir.', 'Yükseliş yönlü pozisyonların zorla kapanması piyasaya satış emri demektir ve düşüşü hızlandırabilir.', 'Düşüş yönlü pozisyonlarda tersi olur: zorla kapanış alış emri demektir.'],
  'Kimse satmak istemezken fiyat neden çakılır? Kaldıraçlı işlemde teminat zararı karşılayamayınca borsa pozisyonu zorla kapatır. Buna likidasyon denir. Zorla kapanan her yükseliş pozisyonu bir satış emri demektir ve düşüşü hızlandırır.',
  '#kripto #likidasyon #kaldıraç'),
  S('mum', 'ders', 'Bir mum ne anlatır', MUM, [
    { id: 'mum', big: 'Tek bir mum', small: 'bir kavganın özeti' },
    { id: 'govde', cue: /^gövde|^açılış/, big: 'Gövde', small: 'açılış ile kapanış arası' },
    { id: 'fitil', cue: /^fitil|^uçlar/, big: 'Fitiller', small: 'en yüksek ve en düşük' },
    { id: 'uzun', opt: true, cue: /^uzun/, big: 'Uzun fitil', small: 'fiyat oraya gidip döndü' }],
  ['Her mum seçilen süredeki dört fiyatı gösterir: açılış, kapanış, en yüksek ve en düşük.', 'Gövde açılış ile kapanış arasıdır, fitiller en yükseğe ve en düşüğe uzanır.', 'Kapanış açılıştan yüksekse mum çoğunlukla yeşil, düşükse kırmızı çizilir.', 'Uzun fitil fiyatın o seviyeye gidip geri döndüğünü gösterir.'],
  'Tek bir mum, alıcıyla satıcının kavgasını anlatır. Her mum seçtiğin sürede açılış, kapanış, en yüksek ve en düşük fiyatı gösterir. Gövde açılış ile kapanış arasıdır, fitiller uçlara uzanır. Uzun fitil, fiyatın oraya gidip geri döndüğünü anlatır.',
  '#grafik #mumgrafik #teknikanaliz'),
  { ...S('duvar', 'ders', 'Görünmeyen duvar', DUVAR, [
    { id: 'fiyat', big: 'Görünmeyen duvar', small: 'fiyat hep aynı yerde duruyor' },
    { id: 'duvar', cue: /^emir|^bekleyen|^yığıl/, big: 'Emir duvarı', small: 'aynı fiyatta yığılan emirler' },
    { id: 'tavan', cue: /^satış|^tavan|^yavaşlat/, big: 'Satış duvarı', small: 'yükselişi yavaşlatabilir' },
    { id: 'kalkar', opt: true, cue: /^iptal|^gerçek|^dikkat/, big: 'Duvar kalkabilir', small: 'emirler her an iptal edilebilir' }],
  ['Emir defterinde aynı fiyat seviyesinde biriken büyük bekleyen emirlere emir duvarı denir.', 'Büyük bir satış duvarı yükselişi o seviyede yavaşlatabilir; büyük bir alış duvarı düşüşü yavaşlatabilir.', 'Bekleyen emirler her an iptal edilebilir; duvar fiyat oraya gelmeden kalkabilir.', 'Emir duvarları mum grafiğinde değil, emir defterinde görünür.'],
  'Fiyat bu seviyeyi neden geçemiyor? Çünkü orada görünmeyen bir duvar var. Emir defterinde aynı fiyatta yığılan büyük bekleyen emirlere emir duvarı denir. Büyük bir satış duvarı yükselişi o seviyede yavaşlatabilir. Ama dikkat: bekleyen emirler her an iptal edilebilir, duvar gerçek olmayabilir.',
  '#grafik #emirdefteri #kripto'), bridge: 'nabiz', shots: 'nabiz' },
  S('hacim', 'ders', 'Hacim ne söyler', HACIM, [
    { id: 'fiyat', big: 'Fiyat yükseliyor', small: 'peki arkasında kim var?' },
    { id: 'cubuk', cue: /^hacim|^çubuk/, big: 'Hacim', small: 'el değiştiren miktar' },
    { id: 'yuksek', cue: /^yüksek|^katılım/, big: 'Yüksek hacim', small: 'daha çok katılım' },
    { id: 'tek', opt: true, cue: /^tek|^birlikte|^yön/, big: 'Fiyatla birlikte oku', small: 'hacim tek başına yön söylemez' }],
  ['Hacim, seçilen süre içinde el değiştiren toplam miktarı gösterir.', 'Grafikte genellikle mumların altında çubuklarla çizilir.', 'Yüksek hacimle gelen bir fiyat hareketi, düşük hacimli bir harekete göre daha fazla katılımla gerçekleşmiştir.', 'Hacim tek başına yön söylemez; fiyat hareketiyle birlikte okunur.'],
  'Fiyat yükseliyor ama arkasında kimse olmayabilir. Hacim, seçtiğin sürede el değiştiren miktardır; grafikte mumların altındaki çubuklar. Yüksek hacimle gelen hareket, düşük hacimli olana göre daha çok katılım demektir. Hacim tek başına yön söylemez, fiyatla birlikte okunur.',
  '#grafik #hacim #teknikanaliz'),
  S('fitil', 'ders', 'Fitil ne anlatır', FITIL, [
    { id: 'mum', big: 'Asıl hikâye fitilde', small: 'gövdeye değil, uca bak' },
    { id: 'alt', cue: /^alt|^aşağı/, big: 'Uzun alt fitil', small: 'fiyat indi, geri toparlandı' },
    { id: 'ust', cue: /^üst|^itil/, big: 'Uzun üst fitil', small: 'yükseliş geri itildi' },
    { id: 'zaman', opt: true, cue: /^zaman|^dakika|^günlük/, big: 'Zaman dilimi önemli', small: '1 dakika, 1 günle aynı değil' }],
  ['Uzun alt fitil, fiyatın o süre içinde aşağı inip geri toparlandığını gösterir.', 'Uzun üst fitil, fiyatın yükselip geri itildiğini gösterir.', 'Fitilin ağırlığı zaman dilimine göre değişir: bir dakikalık mumdaki fitil, günlük mumdaki fitille aynı anlamı taşımaz.'],
  'Bu mumun asıl hikâyesi gövdede değil, fitilinde. Uzun alt fitil, fiyatın o süre içinde aşağı inip geri toparlandığını gösterir. Uzun üst fitil, yükselişin geri itildiğini anlatır. Zaman dilimi de önemli: bir dakikalık mumdaki fitil, günlük mumdakiyle aynı ağırlıkta değil.',
  '#mumgrafik #fitil #teknikanaliz'),
  S('fibo', 'ders', 'Fibonacci düzeltmesi', FIBO, [
    { id: 'hareket', big: 'Aynı üç oran', small: 'binlerce göz aynı yerde' },
    { id: 'cek', cue: /^fibonacci|^dib|^tepe/, big: 'Fibonacci düzeltmesi', small: 'dipten tepeye çekilir' },
    { id: 'oran', cue: /^oran|^bakılan|^yüzde/, big: '38,2 · 50 · 61,8', small: 'en çok bakılan oranlar' },
    { id: 'yasa', opt: true, cue: /^zorunda|^izlen|^dönmek/, big: 'Yasa değil', small: 'çok kişi baktığı için izlenir' }],
  ['Fibonacci düzeltme seviyeleri, bir hareketin dibi ile tepesi arasına çizilir.', 'En çok bakılan oranlar yüzde 38,2, yüzde 50 ve yüzde 61,8\'dir.', 'Fiyat bu seviyelerde dönmek zorunda değildir; çok sayıda kişi baktığı için izlenir.'],
  'Grafikte binlerce kişinin baktığı üç sayı var. Fibonacci düzeltmesi, bir hareketin dibi ile tepesi arasına çizilen seviyelerdir. En çok bakılan oranlar yüzde 38,2, yüzde 50 ve yüzde 61,8. Fiyat bu seviyelerde dönmek zorunda değil; çok kişi baktığı için izlenir.',
  '#fibonacci #grafik #teknikanaliz'),
  S('kirilim', 'ders', 'Direnç kırılımı', KIRILIM, [
    { id: 'tavan', big: 'Gerçek mi, sahte mi?', small: 'her kırılım kırılım değil' },
    { id: 'cikis', cue: /^direnç|^üstüne/, big: 'Direnç kırılımı', small: 'fiyat tavanın üstüne çıkar' },
    { id: 'kapanis', cue: /^kapan|^mumun|^bekler/, big: 'Kapanışa bak', small: 'mum seviyenin üstünde kapandı mı?' },
    { id: 'sahte', opt: true, cue: /^sahte|^dönerse|^altına/, big: 'Sahte kırılım', small: 'geçip geri döner' }],
  ['Direnç kırılımı, fiyatın direnç seviyesinin üstüne çıkmasıdır.', 'Birçok trader, kırılımı mumun seviyenin üstünde kapanmasıyla değerlendirir.', 'Fiyat seviyeyi geçip kısa sürede yeniden altına dönerse buna sahte kırılım denir; sık görülür.'],
  'Kırılım gibi görünen her yükseliş gerçek değildir. Direnç kırılımı, fiyatın direnç seviyesinin üstüne çıkmasıdır. Birçok trader mumun seviyenin üstünde kapanmasını bekler. Fiyat seviyeyi geçip hemen altına dönerse buna sahte kırılım denir ve sık görülür.',
  '#kırılım #direnç #teknikanaliz'),
  S('fomo', 'tuzak', 'FOMO', FOMO, [
    { id: 'roket', big: 'Herkes konuşuyor', small: 'tam o an dur' },
    { id: 'kosu', cue: /^fomo|^geride|^peşin/, big: 'FOMO', small: 'geride kalma korkusu' },
    { id: 'geri', cue: /^geri|^sert/, big: 'Geri çekilme', small: 'sert yükselişten sonra sık görülür' },
    { id: 'seviye', cue: /^seviye|^önceden|^heyecan/, big: 'Önceden çizilen seviye', small: 'heyecana karşı plan' }],
  ['FOMO, geride kalma korkusu demektir: hızla yükselen bir fiyatın peşinden plansızca koşmayı anlatır.', 'Sert yükselişlerin ardından geri çekilme sık görülür.', 'Önceden belirlenmiş bir seviye, anlık heyecanla karar vermeyi azaltır.'],
  'Herkes aynı coini konuşuyorsa, tam o an dur. Hızla yükselen bir fiyatın peşinden plansızca koşmaya FOMO, yani geride kalma korkusu denir. Sert yükselişlerin ardından geri çekilme sık görülür. Heyecan yerine önceden belirlediğin seviyeye bak.',
  '#kripto #fomo #trader'),
  S('kaldirac', 'tuzak', 'Yüksek kaldıraç', KALDIRAC, [
    { id: 'yuzde', big: 'Yüzde 2', small: 'teminatın tamamı gider' },
    { id: 'elli', cue: /^elli|^50|^kaldıraç/, big: '50x kaldıraç', small: 'teminatın tamamı için yeter' },
    { id: 'kapan', cue: /^ters|^zorla|^kapan/, big: 'Zorla kapanır', small: 'fiyat ters yönde ≈ %2 gidince' },
    { id: 'on', opt: true, cue: /^on\b|^10\b/, big: '10x → ≈ %10', small: 'kaldıraç düştükçe pay büyür' }],
  ['50 kat kaldıraçta fiyat ters yönde yaklaşık yüzde 2 hareket ederse teminatın tamamı gidebilir (ücretler hariç kaba hesap).', '10 kat kaldıraçta bu pay yaklaşık yüzde 10\'dur.', 'Kripto fiyatları bir günde yüzde 2\'den fazla oynayabilir.'],
  'Yüzde 2\'lik bir kıpırtı teminatının tamamını silebilir. Elli kat kaldıraçla bu kadarı yeter. Fiyat ters yönde yaklaşık yüzde 2 giderse pozisyon zorla kapanabilir. On kat kaldıraçta bu pay yaklaşık yüzde 10. Kripto bir günde bundan fazlasını oynayabiliyor.',
  '#kripto #kaldıraç #trader'),
  S('plan', 'tuzak', 'Çıkışı düşünmeden girmek', PLAN, [
    { id: 'giris', big: 'Giriş belli', small: 'ya çıkış?' },
    { id: 'umut', cue: /^ters|^karar|^umut/, big: 'Plan yerine umut', small: 'fiyat ters gidince karar zorlaşır' },
    { id: 'cikis', cue: /^çıkış|^sakin/, big: 'Çıkışı önceden çiz', small: 'karar sakin anda verilir' }],
  ['Birçok trader işleme girerken nerede çıkacağını önceden belirlemez.', 'Plansız işlemde fiyat ters gittikçe karar vermek zorlaşır.', 'Çıkış seviyesini girmeden önce grafikte işaretlemek kararı sakin bir anda vermeyi sağlar.'],
  'Girmeden önce nereden çıkacağını biliyor musun? Birçok trader işleme girer ama çıkışı sonra düşünür. Fiyat ters gidince karar zorlaşır, plan yerini umuda bırakır. Çıkış seviyeni girmeden önce, sakin kafayla grafiğe işaretle.',
  '#trader #kripto #risk'),
  S('ekran', 'tuzak', 'Ekran başında beklemek', EKRAN, [
    { id: 'telefon', big: 'Kaç kez baktın?', small: 'bugün, fiyat için' },
    { id: 'yorgun', cue: /^dakika|^yorar|^izle/, big: 'Yorar', small: 'aceleci kararlara iter' },
    { id: 'alarm', cue: /^alarm|^seviyeni/, big: 'Alarm kur', small: 'beklemeyi telefona bırak' },
    { id: 'kapat', opt: true, cue: /^ekranı|^kapat/, big: 'Ekranı kapat', small: 'fiyat gelince haberin olur' }],
  ['Fiyatı sürekli izlemek yorgunluğa ve aceleci kararlara yol açabilir.', 'Önemli bir seviye için alarm kurmak bekleme işini telefona bırakır.'],
  'Bugün telefonuna fiyat için kaç kez baktın? Fiyatı dakika dakika izlemek yorar ve aceleci kararlara iter. Seviyeni bir kez belirleyip alarm kurmak beklemeyi telefona bırakır. Ekranı kapat, fiyat gelince haberin olsun.',
  '#trader #kripto #alarm'),
  S('intikam', 'tuzak', 'İntikam işlemi', INTIKAM, [
    { id: 'kayip', big: 'Bir kayıp', small: 'can yakıyor' },
    { id: 'ofke', cue: /^zarar|^akıl/, big: 'Hemen telafi', small: 'akıl tek şeyi istiyor' },
    { id: 'intikam', cue: /^intikam|^plansız/, big: 'İntikam işlemi', small: 'plansız ve daha büyük' },
    { id: 'zincir', cue: /^tek|^zincir/, big: 'Zincir', small: 'tek kayıp büyüyebilir' },
    { id: 'mola', opt: true, cue: /^kayıptan|^ekranı|^mola/, big: 'Mola ver', small: 'karar sakin ana kalsın' }],
  ['İntikam işlemi (revenge trading), bir kayıptan hemen sonra zararı çabucak geri almak için plansız işleme girmeyi anlatır.', 'Bu işlemlere çoğu zaman aceleyle ve daha büyük miktarla girilir; bu da kaybı büyütebilir.', 'Kayıptan sonra mola vermek duygusal karar vermeyi azaltır.'],
  'En tehlikeli işlem, kaybettikten hemen sonrakidir. Zarar can yakar ve akıl tek şey ister: kaybı hemen geri almak. Buna intikam işlemi denir. Plansız girilir, çoğu zaman daha büyük miktarla. Tek kayıp böyle zincire dönebilir. Kayıptan sonra ekranı kapatıp mola vermek, kararı sakin ana bırakır.',
  '#trader #kripto #psikoloji'),
  S('ciz', 'ipucu', 'Kaç çizgi çizersin?', CIZ, [
    { id: 'grafik', big: 'Kaç çizgi?', small: 'tek bir grafikte' },
    { id: 'dolu', cue: /^destek|^düzine/, big: 'Düzinelerce çizgi', small: 'bir analizde kolayca birikir' },
    { id: 'limit', cue: /^bazı|^limit|^uyarı/, big: 'Limitine ulaştın?', small: 'tanıdık bir uyarı' }],
  ['Bir grafik analizinde destek, direnç ve trend çizgileriyle düzinelerce çizim birikebilir.', 'Bazı grafik uygulamalarında ücretsiz kullanımda bir yerden sonra limit uyarısı çıkar ve plan yükseltmek istenir.'],
  'Bir grafiğe kaç çizgi çizersen limite takılırsın? Destek, direnç, trend çizgisi; tek bir analizde düzinelerce çizgi birikir. Bazı uygulamalarda bir yerden sonra limitine ulaştın uyarısı çıkar.',
  '#grafik #teknikanaliz #ücretsiz'),
  S('sor', 'ipucu', 'Grafiğe soru sor', SOR, [
    { id: 'soru', big: 'İlk ne sorardın?', small: 'grafiğe, Türkçe' },
    { id: 'sorular', cue: /^destek|^fitil/, big: 'Destek nerede?', small: 'bu fitil ne anlatıyor?' },
    { id: 'ogren', cue: /^grafik|^öğren|^en\b/, big: 'Soru sor, öğren', small: 'grafik okumanın kısa yolu' }],
  ['Grafik okumayı öğrenmenin hızlı yollarından biri gördüğün şey hakkında soru sormaktır.'],
  'Grafiğe Türkçe soru sorabilsen ilk ne sorardın? Destek nerede, bu fitil ne anlatıyor, trend kırıldı mı? Grafik okumayı öğrenmenin en hızlı yolu soru sormak.',
  '#grafik #yapayzeka #teknikanaliz',
  `${LINK.sor} gogili nokta app`),
  S('alarm', 'ipucu', 'Fiyatı bekleme', ALARM, [
    { id: 'bekle', big: 'Saatlerce bekleme', small: 'tek bir seviye için' },
    { id: 'seviye', cue: /^seviye|^belirle/, big: 'Seviyeni belirle', small: 'bir kez' },
    { id: 'telefon', cue: /^telefon|^bırak|^beklemeyi/, big: 'Telefon beklesin', small: 'fiyat gelince bildirim' }],
  ['Bir seviyeyi beklemek için saatlerce ekrana bakmak yerine fiyat alarmı kurulabilir.'],
  'Fiyatı beklemek senin işin değil. Bir seviye belirlersin, sonra saatlerce ekrana bakarsın. Oysa beklemeyi telefona bırakabilirsin.',
  '#kripto #alarm #trader',
  `${LINK.alarm} gogili nokta app`),
];


/* ───── Grafikle konuş (21 Aralık, Utku: "AI fikri odak olmalı", giriş: "Grafikle konuş") ─────
   Her bölüm: koyu uygulama ekranında grafik, Türkçe istek yazılır, yapay zekâ grafikte yapar, cevabını yazar. */
const KC = AI_CANDLES.map(([x, o, c, h, l]) => [x, o + 30, c + 30, h + 30, l + 30]);
const konusBase = (req, w, sym = 'BTC/USDT') => `
  <g${a('istek', 'rise')}>${panel(80, 180, 920, 520, '#0B0F14')}<circle cx="132" cy="226" r="18" fill="none" stroke="${CY}" stroke-width="7"/><circle cx="146" cy="212" r="5" fill="${GN}"/>${T(166, 238, sym, 32, '#E6EDF3', 'start')}
   ${KC.map(c => candle(...c)).join('')}</g>
  <g${a('yazdim', 'slideR')}>${bubble(120, 100, w, req, 44, WH, INK, 'yazdim', .3)}</g>`;
const aiSays = (sc, s, d = 1.4) => `<g${a(sc, 'rise', { d, t: .4 })}><g transform="translate(110 790)"><path d="M30 -52 H${s.length * 23 + 130} a28 28 0 0 1 28 28 V24 a28 28 0 0 1 -28 28 H30 L-14 64 L0 24 V-24 a28 28 0 0 1 30 -28 Z" fill="#121A24" ${SW}/><circle cx="54" cy="0" r="18" fill="none" stroke="${CY}" stroke-width="7"/><text${a(sc, 'type', { d: d + .2, t: .8 })} x="92" y="13" ${FONT} font-size="38" fill="#E6EDF3">${s}</text></g></g>`;
const aiStamp = sc => `<g${a(sc, 'pop wobble', { d: .2 })}>${pill(840, 250, 'yapay zekâ çizdi', CY, 30)}</g>`;
const tri = (x, y, col = YL) => `<path d="M${x} ${y} l-18 -30 h36 Z" fill="${col}" stroke="#0B0F14" stroke-width="4"/>`;

const KCIZGI = () => { const lo = Math.max(...KC.map(c => c[4])) + 8, hi = Math.min(...KC.map(c => c[3])) - 8;
  return `${konusBase('Destek ve dirençleri çiz', 560)}${aiStamp('cizdi')}
  <g${a('cizdi', 'draw', { d: .2, t: .8 })}><path id="kcl" d="M110 ${lo} H970" stroke="${GN}" stroke-width="10" stroke-linecap="round" fill="none"/></g>${pencil('cizdi', 'kcl', .2, .8)}
  <g${a('cizdi', 'draw', { d: .9, t: .8 })}><path d="M110 ${hi} H970" stroke="${RD}" stroke-width="10" stroke-linecap="round" fill="none"/></g>
  <g${a('cizdi', 'pop', { d: 1.1 })}>${pill(200, lo - 44, 'destek', GN, 30)}</g><g${a('cizdi', 'pop', { d: 1.6 })}>${pill(200, hi + 44, 'direnç', RD, 30)}</g>
  ${aiSays('cizdi', 'Fiyat bu seviyelerden döndü.', 2)}`; };

const KEMA = () => { const A = [[150, 470], [330, 520], [510, 500], [690, 420], [870, 340]], B = [[150, 420], [330, 460], [510, 500], [690, 470], [870, 430]];
  return `${konusBase('EMA 20, 50\'yi yukarı kesince işaretle', 760)}${aiStamp('cizdi')}
  <g${a('cizdi', 'draw', { d: .2, t: 1 })}>${line(A, CY, 8)}</g><g${a('cizdi', 'draw', { d: .6, t: 1 })}>${line(B, YL, 8)}</g>
  <g${a('cizdi', 'pop', { d: 1.2 })}>${pill(220, 380, 'EMA 20', CY, 28)}</g><g${a('cizdi', 'pop', { d: 1.4 })}>${pill(400, 380, 'EMA 50', YL, 28)}</g>
  <g${a('isaret', 'pop wobble')}>${tri(520, 470)}<circle cx="520" cy="500" r="34" fill="none" stroke="${YL}" stroke-width="7"/></g>
  ${aiSays('isaret', 'Kesişimleri işaretledim.', .6)}`; };

const KHACIM = () => { const V = [30, 26, 34, 24, 28, 36, 30, 90, 32, 28, 26, 96, 40];
  return `${konusBase('Hacim 2 katına çıkınca işaretle', 680)}${aiStamp('cizdi')}
  ${KC.map(([x], i) => `<g${a('cizdi', 'grow', { d: .2 + i * .05, t: .3 })}><rect x="${x - 18}" y="${690 - V[i]}" width="36" height="${V[i]}" rx="5" fill="${V[i] > 60 ? YL : '#5B6472'}"/></g>`).join('')}
  <g${a('cizdi', 'growx', { d: .9, t: .5 })}><path d="M110 ${690 - 62} H970" stroke="${GY}" stroke-width="4" stroke-dasharray="14 10"/></g>
  <g${a('isaret', 'pop wobble')}>${[7, 11].map(i => tri(KC[i][0], KC[i][3] - 14)).join('')}</g>
  <g${a('isaret', 'pop', { d: .3 })}>${pill(700, 600, '2× ortalama', YL, 28)}</g>
  ${aiSays('isaret', 'Hacmin patladığı mumlar bunlar.', .6)}`; };

const KALARM = () => { const yv = Math.min(...KC.map(c => c[3])) - 26;
  return `${konusBase('Bitcoin 100 bine gelince haber ver', 760)}
  <g${a('cizdi', 'growx', { d: .2, t: .6 })}><path d="M110 ${yv} H970" stroke="${YL}" stroke-width="8" stroke-dasharray="24 14"/></g>
  <g${a('cizdi', 'pop', { d: .6 })}>${pill(220, yv + 44, '100.000', YL, 30)}</g>
  <g${a('cizdi', 'pop ring', { d: .9, o: `900 ${yv - 20}` })}>${bell(900, yv - 4, .8)}</g>
  <g${a('bildirim', 'drop', { t: .6 })}><g transform="translate(540 790)">${panel(-420, -64, 840, 128)}<circle cx="-350" cy="0" r="30" fill="#121A24"/><circle cx="-350" cy="0" r="14" fill="none" stroke="${CY}" stroke-width="5"/>${T(-300, -10, 'Gogili', 36, INK, 'start')}${T(-300, 36, 'BTC 100.000 seviyesine geldi', 30, '#6B7584', 'start')}</g></g>`; };

/* ───── Stitch (23 Aralık, Utku: "Hazırla") ─────
   Türk kripto içerik üreticilerinin videolarına stitch ile eklenecek Gogili kısmı. Günlük sıraya girmez (WEEK'te "stitch" yok); yalnız elle seçilir. */
const SDESTEK = () => { const lo = Math.max(...KC.map(c => c[4])) + 8, hi = Math.min(...KC.map(c => c[3])) - 8;
  return `${konusBase('BTC 4 saatlikte destek ve direnci çiz', 880)}
  <g${a('cizdi', 'draw', { d: .2, t: .8 })}><path id="sdl" d="M110 ${lo} H970" stroke="${GN}" stroke-width="10" stroke-linecap="round" fill="none"/></g>${pencil('cizdi', 'sdl', .2, .8)}
  <g${a('cizdi', 'draw', { d: .9, t: .8 })}><path d="M110 ${hi} H970" stroke="${RD}" stroke-width="10" stroke-linecap="round" fill="none"/></g>
  <g${a('cizdi', 'pop', { d: 1.1 })}>${pill(200, lo - 44, 'destek', GN, 30)}</g><g${a('cizdi', 'pop', { d: 1.6 })}>${pill(200, hi + 44, 'direnç', RD, 30)}</g>
  ${aiSays('cizdi', 'Seviyeleri çizdim ve yazdım.', 2)}`; };

const SRSI = () => { const R = [[150, 640], [210, 618], [270, 596], [330, 612], [390, 640], [450, 626], [510, 604], [570, 628], [630, 656], [690, 640], [750, 612], [810, 632], [870, 666]];
  return `${konusBase('BTC günlükte RSI ekle, 70 ve 30 çiz', 840)}
  <g${a('cizdi', 'rise', { t: .4 })}><rect x="100" y="592" width="880" height="96" rx="10" fill="#121A24"/></g>
  <g${a('cizdi', 'growx', { d: .3, t: .5 })}><path d="M110 604 H970" stroke="${RD}" stroke-width="4" stroke-dasharray="14 10"/></g>
  <g${a('cizdi', 'growx', { d: .5, t: .5 })}><path d="M110 676 H970" stroke="${GN}" stroke-width="4" stroke-dasharray="14 10"/></g>
  <g${a('cizdi', 'draw', { d: .8, t: 1 })}>${line(R, YL, 7)}</g>
  <g${a('cizdi', 'pop', { d: 1.3 })}>${pill(930, 604, '70', RD, 26)}</g><g${a('cizdi', 'pop', { d: 1.5 })}>${pill(930, 676, '30', GN, 26)}</g>
  <g${a('cizdi', 'pop', { d: 1.7 })}>${pill(190, 560, 'RSI 14', YL, 26)}</g>
  ${aiSays('cizdi', 'RSI eklendi, 70 ve 30 çizili.', 2)}`; };

const SHACIM = () => { const V = [30, 26, 70, 24, 28, 36, 30, 90, 32, 64, 26, 96, 78], top = new Set(V.map((v, i) => [v, i]).sort((x, y) => y[0] - x[0]).slice(0, 5).map(x => x[1]));
  return `${konusBase('ETH\'de en hacimli 5 günü işaretle', 800, 'ETH/USDT')}
  ${KC.map(([x], i) => `<g${a('cizdi', 'grow', { d: .2 + i * .05, t: .3 })}><rect x="${x - 18}" y="${690 - V[i]}" width="36" height="${V[i]}" rx="5" fill="${top.has(i) ? YL : '#5B6472'}"/></g>`).join('')}
  <g${a('isaret', 'pop wobble')}>${[...top].map(i => tri(KC[i][0], KC[i][3] - 14)).join('')}</g>
  <g${a('isaret', 'pop', { d: .3 })}>${pill(820, 250, 'en hacimli 5 gün', YL, 28)}</g>
  ${aiSays('isaret', 'O 5 gün işaretli.', .6)}`; };

/* Özel içerikler: sahneleri metne göre kurulu, metin sabit (AI yeniden yazmaz). Pazar ipucu sırasına da girerler (Utku, 18 Aralık: "İkisi de sıraya"). */
export const OZEL = [
  { ...S('kcizgi', 'konus', 'Çizgileri o çizsin', KCIZGI, [
    { id: 'istek', big: 'Grafikle konuş', small: 'Türkçe yaz, yeter' },
    { id: 'yazdim', cue: /^grafiğe|^yazdım/, big: 'Tek cümle yazdım', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^yapay|^buldu/, big: 'Yapay zekâ çizdi', small: 'fiyatın döndüğü seviyeler' }],
  ['Gogili\'de grafiğe Türkçe yazılan isteği yapay zekâ okur ve grafiğin üstüne çizer: destek ve direnç seviyeleri, trend çizgisi, Fibonacci.', 'Destek ve direnç, fiyatın tekrar tekrar döndüğü seviyelerdir.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez.'],
  'Grafikle konuş. Artık çizgi çizmek için fikrini yazman yeterli. Grafiğe yazdım: destek ve dirençleri çiz. Yapay zekâ fiyatın tekrar tekrar döndüğü seviyeleri buldu ve grafiğe çizdi.',
  '#yapayzeka #grafik #destekdirenç',
  `${LINK.kcizgi} gogili nokta app`), kicker: 'GRAFİKLE KONUŞ', shots: 'ai', fixed: true },
  { ...S('kema', 'konus', 'İndikatörü sen anlat', KEMA, [
    { id: 'istek', big: 'Grafikle konuş', small: 'kod yok, formül yok' },
    { id: 'yazdim', cue: /^grafiğe|^yazdım/, big: 'Tek cümle yazdım', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^yapay|^ekledi|^iki/, big: 'İki ortalama eklendi', small: 'EMA 20 ve EMA 50' },
    { id: 'isaret', cue: /^her|^kesişim|^işaret/, big: 'Kesişimler işaretli', small: 'yazdığın kurala göre' }],
  ['Gogili\'de yapay zekâ, Türkçe anlatılan isteğe göre grafiğe gösterge ekler ve kurala uyan mumları işaretler; kod yazmak gerekmez.', 'EMA üssel hareketli ortalamadır; EMA 20 ile EMA 50 sık kullanılan iki ortalamadır.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez.'],
  'Grafikle konuş. Artık indikatör yazmak için fikrini anlatman yeterli. Grafiğe yazdım: EMA 20, EMA 50\'yi yukarı kestiğinde işaretle. Yapay zekâ iki ortalamayı ekledi, her kesişimin üstüne işaret koydu. Kod yok, formül yok.',
  '#yapayzeka #indikatör #ema',
  `${LINK.kema} gogili nokta app`), kicker: 'GRAFİKLE KONUŞ', shots: 'ai', fixed: true },
  { ...S('khacim', 'konus', 'Formülü o kursun', KHACIM, [
    { id: 'istek', big: 'Grafikle konuş', small: 'formülü sen yazma' },
    { id: 'yazdim', cue: /^grafiğe|^yazdım/, big: 'Tek cümle yazdım', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^yapay|^formülü|^kurdu/, big: 'Formülü kendisi kurdu', small: 'hacim ve ortalaması' },
    { id: 'isaret', cue: /^hacmin|^patla|^tek/, big: 'Hacim patlamaları', small: 'mum mum işaretli' }],
  ['Gogili\'de yapay zekâ, Türkçe anlatılan koşulu formüle çevirir ve koşula uyan mumları grafikte işaretler.', 'Hacim, seçilen sürede el değiştiren miktardır; ortalamasının çok üstüne çıkması dikkat çeken bir harekettir.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez.'],
  'Grafikle konuş. Artık formül yazmak için ne istediğini söylemen yeterli. Grafiğe yazdım: hacim ortalamanın iki katına çıkınca işaretle. Yapay zekâ formülü kendisi kurdu, hacmin patladığı mumları tek tek işaretledi.',
  '#yapayzeka #hacim #grafik',
  `${LINK.khacim} gogili nokta app`), kicker: 'GRAFİKLE KONUŞ', shots: 'ai', fixed: true },
  { ...S('kalarm', 'konus', 'Alarmı o kursun', KALARM, [
    { id: 'istek', big: 'Grafikle konuş', small: 'menü yok, ayar yok' },
    { id: 'yazdim', cue: /^grafiğe|^yazdım/, big: 'Tek cümle yazdım', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^yapay|^seviyeyi|^kurdu/, big: 'Alarm kuruldu', small: 'seviye de çizildi' },
    { id: 'bildirim', cue: /^fiyat|^telefon|^bildirim/, big: 'Bildirim gelir', small: 'fiyat oraya gelince' }],
  ['Gogili\'de yapay zekâ, Türkçe yazılan isteğe göre fiyat alarmı kurar ve seviyeyi grafiğe çizer; fiyat oraya gelince telefona bildirim gelir.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez.'],
  'Grafikle konuş. Artık alarm kurmak için ne istediğini yazman yeterli. Grafiğe yazdım: Bitcoin 100 bine gelince haber ver. Yapay zekâ seviyeyi grafiğe çizdi ve alarmı kurdu. Fiyat oraya gelince telefonuna bildirim gelir.',
  '#yapayzeka #bitcoin #alarm',
  `${LINK.kalarm} gogili nokta app`), kicker: 'GRAFİKLE KONUŞ', shots: 'ai', fixed: true },
  { ...S('sdestek', 'stitch', 'Seviyeleri o çizsin', SDESTEK, [
    { id: 'istek', big: 'Birkaç saniyede', small: 'elle dakikalar sürer' },
    { id: 'yazdim', cue: /^grafiğe|^yazdım/, big: 'Tek cümle yazdım', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^yapay/, big: 'Yapay zekâ çizdi', small: 'seviyeler üstünde yazılı' }],
  ['Gogili\'de grafiğe Türkçe yazılan isteği yapay zekâ okur ve grafiğin üstüne çizer: destek ve direnç seviyeleri, trend çizgisi.', 'Destek ve direnç, fiyatın tekrar tekrar döndüğü seviyelerdir.', 'Gogili kimseye ne yapacağını söylemez; grafiği çizer ve ölçer.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez.'],
  'Bu çizgileri sen de birkaç saniyede çizebilirsin. Elle çizmek dakikalar sürer. Grafiğe tek cümle yazdım: BTC 4 saatlikte destek ve direnci çiz. Yapay zekâ seviyeleri buldu, grafiğe çizdi ve üstüne yazdı.',
  '#yapayzeka #grafik #destekdirenç',
  `${LINK.sdestek} gogili nokta app`), kicker: 'GRAFİKLE KONUŞ', shots: 'ai', fixed: true },
  { ...S('srsi', 'stitch', 'Öğrendiğini grafiğe sor', SRSI, [
    { id: 'istek', big: 'Grafiğe sor', small: 'Türkçe, formül yok' },
    { id: 'yazdim', cue: /^grafiğe|^yazdım/, big: 'Tek cümle yazdım', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^yapay/, big: 'RSI eklendi', small: '70 ve 30 çizili' }],
  ['Gogili\'de yapay zekâ, Türkçe anlatılan isteğe göre grafiğe gösterge ekler; kod ya da formül yazmak gerekmez.', 'RSI, fiyat hareketinin gücünü 0 ile 100 arasında gösteren bir göstergedir; 70 ve 30 sık kullanılan iki eşiktir.', 'Gogili kimseye ne yapacağını söylemez; göstergeyi çizer.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez.'],
  'Öğrendiğini hemen grafiğe sor. Türkçe yaz, formül yok, menü yok. Grafiğe yazdım: BTC günlükte RSI ekle, 70 ve 30 çizgilerini göster. Yapay zekâ göstergeyi ekledi, iki çizgiyi de çizdi. Sen sadece bak ve öğren.',
  '#yapayzeka #rsi #grafik',
  `${LINK.srsi} gogili nokta app`), kicker: 'GRAFİKLE KONUŞ', shots: 'ai', fixed: true },
  { ...S('shacim', 'stitch', 'Kendi grafiğine sor', SHACIM, [
    { id: 'istek', big: 'Kopyalama', small: 'kendi grafiğine sor' },
    { id: 'yazdim', cue: /^grafiğe|^yazdım/, big: 'Tek cümle yazdım', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^yapay/, big: 'Hacmi gün gün ölçtü', small: 'yapay zekâ' },
    { id: 'isaret', cue: /^o\b|^işaret/, big: 'En hacimli 5 gün', small: 'kararı sen verirsin' }],
  ['Gogili\'de yapay zekâ, Türkçe anlatılan koşulu ölçer ve koşula uyan mumları grafikte işaretler.', 'Hacim, seçilen sürede el değiştiren miktardır.', 'Gogili kimseye ne yapacağını söylemez; grafiği çizer ve ölçer, kararı kullanıcı verir.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez.'],
  'Kopyalama. Kendi grafiğine sor. Grafiğe yazdım: ETH\'de en hacimli 5 günü işaretle. Yapay zekâ hacmi gün gün ölçtü. O 5 günü grafikte tek tek işaretledi. Kararı sen verirsin.',
  '#yapayzeka #hacim #ethereum',
  `${LINK.shacim} gogili nokta app`), kicker: 'GRAFİKLE KONUŞ', shots: 'ai', fixed: true },
  { ...S('asistan', 'ipucu', 'Grafiğe sordum, çizdi', ASISTAN, [
    { id: 'yazdim', big: 'Tek bir soru', small: 'grafiğe, Türkçe' },
    { id: 'cizdi', cue: /^cevab|^yazmad|^grafiğin/, big: 'Cevabı çizdi', small: 'grafiğin tam üstüne' },
    { id: 'neden', cue: /^neden|^üstelik|^türkçe/, big: 'Nedenini de anlatır', small: 'Türkçe, kısaca' },
    { id: 'daha', opt: true, cue: /^fitil|^bu\b|^ne\b/, big: 'Ne merak ediyorsan', small: 'grafiğe sor' }],
  ['Gogili\'de grafiğe Türkçe soru yazılır; yapay zekâ grafiği okur, cevabını Türkçe verir ve grafiğin üstüne çizer.', 'Örnek sorular: destek nerede, bu fitil ne anlatıyor, trend kırıldı mı.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez. Yapay zekâ sınırsız değildir.', 'Grafik, çizim ve fiyat alarmı sınırsız ve ücretsizdir.'],
  'Grafiğe tek bir soru yazdım: destek nerede? Cevabı yazmadı, grafiğin üstüne çizdi. Üstelik nedenini de Türkçe anlattı. Bu fitil ne anlatıyor, trend kırıldı mı; ne merak ediyorsan grafiğe sor.',
  '#yapayzeka #grafik #kripto',
  `${LINK.asistan} gogili nokta app`), kicker: 'YAPAY ZEKÂ', shots: 'ai', fixed: true },
  { ...S('ferah', 'ipucu', 'Limitten kurtulan adam', FERAH, [
    { id: 'ciziyor', big: 'Üçüncü çizgi…', small: 'tam çizecekken' },
    { id: 'limit', cue: /^limitine|^planını/, big: 'Limitine ulaştın', small: 'yine mi?' },
    { id: 'sil', cue: /^eski|^sildi/, big: 'Sil, çiz, sil', small: 'analiz değil, pazarlık' },
    { id: 'ferah', cue: /^sonra|^gogili/, big: 'Ohh…', small: 'uyarı yok, kart yok' }],
  ['Bazı grafik uygulamalarında ücretsiz kullanımda bir yerden sonra limitine ulaştın uyarısı çıkar ve plan yükseltmek istenir.', 'Gogili\'de grafik, çizim ve fiyat alarmı sınırsız ve ücretsizdir; limit uyarısı çıkmaz, kart istenmez.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru.'],
  'Tam üçüncü çizgiyi çizecekti ki ekran dondu. Limitine ulaştın, planını yükselt. Eski bir çizgiyi sildi, yenisini çizdi; analiz değil, çizgi pazarlığı. Sonra Gogili\'yi açtı: destek, direnç, trend, istediği kadar çizdi. Uyarı çıkmadı. Derin bir oh çekti.',
  '#grafik #trader #kripto',
  `${LINK.ferah} gogili nokta app`), kicker: 'TANIDIK MI?', shots: 'sinirsiz', fixed: true },
  { ...S('corba', 'ipucu', 'İndikatör çorbası', CORBA, [
    { id: 'ekledi', big: '15 indikatör', small: 'tek bir grafikte' },
    { id: 'liste', cue: /^üç|^ortalama/, big: 'Ortalama, bant, bulut…', small: 'hepsi aynı anda' },
    { id: 'celiski', cue: /^biri|^yukarı/, big: 'Biri yukarı, biri aşağı', small: 'hangisine bakacaksın?' },
    { id: 'kayboldu', cue: /^ekran|^gökkuşağ|^mumlar/, big: 'Mumlar nerede?', small: 'fiyat çorbada kayboldu' },
    { id: 'sildi', cue: /^sonra|^hepsini|^sildi/, big: 'Hepsini sil', small: 'tek bir soru sor' },
    { id: 'soru', opt: true, cue: /^destek/, big: 'Destek nerede?', small: 'cevap grafiğin üstünde' }],
  ['Grafiğe çok sayıda indikatör eklemek ekranı kalabalıklaştırır; indikatörler birbirine ters sinyaller gösterebilir.', 'Gogili\'de grafiğe Türkçe soru yazılır; yapay zekâ cevabını Türkçe verir ve grafiğin üstüne çizer.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru, kart istenmez. Yapay zekâ sınırsız değildir.', 'Grafik, çizim ve fiyat alarmı sınırsız ve ücretsizdir.'],
  'Grafiğe on beş indikatör ekledi, fiyatı göremedi. Üç ortalama, iki bant, bir osilatör, bir de bulut. Biri yukarı diyor, öteki aşağı. Ekran gökkuşağına döndü, mumlar kayboldu. Sonra hepsini sildi ve grafiğe tek bir soru sordu: destek nerede?',
  '#grafik #indikatör #trader',
  `${LINK.corba} gogili nokta app`), kicker: 'TANIDIK MI?', shots: 'ai', fixed: true },
  { ...S('gise', 'ipucu', 'Çizgi gişesi', GISE, [
    { id: 'yol', big: 'Çizgi gişesi', small: 'her çizgiye bir geçiş' },
    { id: 'destek', cue: /^destek/, big: 'Destek: gişe', small: 'buyrun, ödeyin' },
    { id: 'trend', cue: /^trend/, big: 'Trend: bir gişe daha', small: 'çizgi başı ücret' },
    { id: 'bariyer', cue: /^üçüncü|^bariyer/, big: 'Bariyer indi', small: 'limitine ulaştın' },
    { id: 'otoyol', opt: true, cue: /^otoyol|^çizmek/, big: 'Çizgi otoyol değil', small: 'gişesi olmaz' }],
  ['Bazı grafik uygulamalarında ücretsiz kullanımda çizim ve indikatör sayısı sınırlıdır; bir yerden sonra limitine ulaştın uyarısı çıkar ve plan yükseltmek istenir.', 'Gogili\'de grafik, çizim ve fiyat alarmı sınırsız ve ücretsizdir; kart istenmez.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru.'],
  'Her çizgi için gişeden geçseydin kaç çizgi çizerdin? Destek çizgisi: gişe. Trend çizgisi: bir gişe daha. Üçüncüde bariyer iner: limitine ulaştın, planını yükselt. Çizgi çizmek otoyola çıkmak değil.',
  '#grafik #trader #mizah',
  `${LINK.gise} gogili nokta app`), kicker: 'BİR DÜŞÜN', shots: 'sinirsiz', fixed: true },
  { ...S('restoran', 'ipucu', 'Pro bıçak', RESTORAN, [
    { id: 'masa', big: 'Çatal ücretsiz', small: 'buyrun, afiyet olsun' },
    { id: 'bicak', cue: /^bıçak/, big: 'Bıçak: Pro', small: 'kesmek ek ücretli' },
    { id: 'pecete', cue: /^peçete/, big: 'Peçete: Premium', small: 'silmek de ayrı' },
    { id: 'grafik', cue: /^bazı|^grafik/, big: 'Tanıdık mı?', small: 'üçüncü indikatör Pro' },
    { id: 'paket', opt: true, cue: /^yemek|^paket/, big: 'Önce paket seç', small: 'yemek sonra' }],
  ['Bazı grafik uygulamalarında grafik ücretsizdir ama belli sayıdan fazla indikatör, çizim ya da alarm için ücretli plan istenir.', 'Gogili\'de grafik, çizim ve fiyat alarmı sınırsız ve ücretsizdir; kart istenmez.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru. Yapay zekâ sınırsız değildir.'],
  'Çatal ücretsiz, bıçak Pro, peçete Premium. Böyle bir restorana gider miydin? Bazı grafik uygulamaları tam böyle: grafik bedava, üçüncü indikatör Pro, fazladan çizgi Premium. Yemek masada ama yemek için önce paket seçmen gerekiyor.',
  '#grafik #trader #mizah',
  `${LINK.restoran} gogili nokta app`), kicker: 'TANIDIK MI?', shots: 'sinirsiz', fixed: true },
  { ...S('hesap', 'ipucu', 'Limitli hesap makinesi', HESAP, [
    { id: 'makine', big: 'Beşinci işlem', small: 've durdu' },
    { id: 'iki', cue: /^iki/, big: '2 + 2 = 4', small: 'buraya kadar ücretsiz' },
    { id: 'limit', cue: /^limitine|^daha/, big: 'Limitine ulaştın', small: 'hesap makinesinde?' },
    { id: 'komik', cue: /^ölçmek|^para|^komik/, big: 'Ölçmek için para?', small: 'komik, değil mi?' },
    { id: 'grafik', cue: /^grafikte|^seviye|^aynı/, big: 'Grafikte de aynı', small: 'seviye ölçmek' }],
  ['Bazı grafik uygulamalarında ücretsiz kullanımda çizim, indikatör ve alarm sayısı sınırlıdır.', 'Gogili\'de grafik, çizim ve fiyat alarmı sınırsız ve ücretsizdir; limit uyarısı çıkmaz, kart istenmez.', 'Yeni üyelere ilk ay Pro hediyedir: yapay zekâya günde 50 soru. Yapay zekâ sınırsız değildir.'],
  'Hesap makinen beşinci işlemde dursa ne yapardın? İki artı iki: dört. Bir işlem daha: limitine ulaştın. Ölçmek için para isteyen hesap makinesi komik, değil mi? Grafikte seviye ölçmek de aynı şey.',
  '#grafik #trader #mizah',
  `${LINK.hesap} gogili nokta app`), kicker: 'BİR DÜŞÜN', shots: 'sinirsiz', fixed: true },
];

export const SERI_DRAWN = Object.fromEntries([...SERI, ...OZEL].map(s => [s.id, { kicker: s.kicker, title: s.title, svg: s.svg, scenes: s.scenes }]));
