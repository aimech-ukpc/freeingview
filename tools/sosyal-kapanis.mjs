// Gogili bölümü (videonun kapanışı) her içeriğe özel: coin, grafiğin şekli, çizilen şey ve yapay zekâya sorulan soru o günün konusundan gelir.
// Utku, 18 Aralık: "Sonunda gogili tanıtım segmentinde gözüken sürekli aynı şey." Her videoda aynı ekran görünmesin diye.
// Sahne id'leri p0/p1/p2 (sosyal-anlatim.mjs productCues ile aynı düzen). Yapay zekâ için "sınırsız" denmez; cevaplar yalnız çizilen grafiği anlatır, yön vermez.
import { INK, WH, YL, GN, RD, CY, GY, SW, FONT, T, a, panel, candle, coin } from './sosyal-kalem.mjs';
import { AI_FREE } from './sosyal-lib.mjs';

const SHAPES = {
  up: i => i * 15 + Math.sin(i * 1.7) * 26, down: i => -i * 15 + Math.sin(i * 1.9) * 24, range: i => Math.sin(i * 1.25) * 60,
  crash: i => (i < 7 ? Math.sin(i * 1.1) * 18 : -(i - 6) * 55), pump: i => (i < 8 ? Math.sin(i * 1.5) * 14 : (i - 7) * 52),
  v: i => Math.abs(i - 6.5) * 26 + Math.sin(i * 2.1) * 8, volatile: i => Math.sin(i * 2.3) * 64 + i * 3,
};
export function makeCandles(shape = 'range', seed = 0, longWick = -1) {
  const f = SHAPES[shape] ?? SHAPES.range, p = [...Array(14)].map((_, i) => f(i) + Math.sin(i * 3.1 + seed) * 9);
  const mn = Math.min(...p), mx = Math.max(...p), y = v => Math.round(460 - (v - mn) / (mx - mn || 1) * 290);
  return [...Array(13)].map((_, i) => { const o = y(p[i]), c = y(p[i + 1]);
    const h = Math.max(110, Math.min(o, c) - 10 - (i * 7 + seed * 3) % 22), l = Math.min(492, Math.max(o, c) + 10 + (i * 11 + seed * 5) % 20 + (i === longWick ? 70 : 0));
    return [200 + i * 56, o, c, h, l]; });
}
const hull = (pts, below) => { let best = null;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[j], k = (y2 - y1) / (x2 - x1), at = x => y1 + k * (x - x1);
    if (pts.every(([x, y]) => below ? y <= at(x) + .01 : y >= at(x) - .01) && (!best || x2 - x1 > best.span)) best = { k, at, span: x2 - x1 };
  } return best; };
const lineOf = (C, below, flat = false) => { const off = below ? 7 : -7;
  if (flat) { const yv = below ? Math.max(...C.map(c => c[4])) : Math.min(...C.map(c => c[3])); return { d: `M170 ${yv + off} L920 ${yv + off}`, y1: yv + off, y2: yv + off }; }
  const L = hull(C.map(([x, , , h, l]) => [x, below ? l : h]), below), y1 = Math.round(L.at(170) + off), y2 = Math.round(L.at(920) + off);
  return { d: `M170 ${y1} L920 ${y2}`, y1, y2 }; };
const pencil = (sc, path, d = 0, t = 1) => `<g${a(sc, 'follow', { d, t, path })}><g transform="rotate(30) translate(0 -96)"><rect x="-14" y="0" width="28" height="64" fill="${YL}" stroke="${INK}" stroke-width="4"/><path d="M-14 64 L0 92 L14 64 Z" fill="#F7E7C6" stroke="${INK}" stroke-width="4"/></g></g>`;
const tag = (x, y, s, col) => { const w = s.length * 19 + 40; return `<g transform="translate(${x} ${y})"><rect width="${w}" height="50" rx="25" fill="${col}"/>${T(w / 2, 35, s, 31, '#0B0F14')}</g>`; };
const pillB = (x, y, s, col, size = 44) => { const W = s.length * size * .56 + 60; return `<g transform="translate(${x} ${y})"><rect x="${-W / 2}" y="${-size * .85}" width="${W}" height="${size * 1.7}" rx="${size * .85}" fill="${col}" ${SW}/>${T(0, size * .36, s, size)}</g>`; };
const askBubble = (sc, s, y = 640) => `<g${a(sc, 'rise', { t: .4 })}><g transform="translate(980 ${y})"><path d="M-${s.length * 25 + 70} -56 H-30 a30 30 0 0 1 30 30 V30 L24 64 L-30 56 H-${s.length * 25 + 70} a30 30 0 0 1 -30 -30 V-26 a30 30 0 0 1 30 -30 Z" fill="${WH}" ${SW}/><text${a(sc, 'type', { d: .2, t: .8 })} x="-${s.length * 25 + 60}" y="16" ${FONT} font-size="44" fill="${INK}">${s}</text></g></g>`;
const aiBubble = (sc, s, d = .9, y = 750) => `<g${a(sc, 'rise', { d, t: .4 })}><g transform="translate(110 ${y})"><path d="M30 -50 H${s.length * 22 + 130} a30 30 0 0 1 30 30 V20 a30 30 0 0 1 -30 30 H30 L-14 64 L0 20 V-20 a30 30 0 0 1 30 -30 Z" fill="#121A24" ${SW}/><circle cx="54" cy="0" r="18" fill="none" stroke="${CY}" stroke-width="7"/><text${a(sc, 'type', { d: d + .2, t: .8 })} x="92" y="13" ${FONT} font-size="38" fill="#E6EDF3">${s}</text></g></g>`;

/* Çizim türleri: her biri (sahne, mumlar, ayar) → SVG. Ekran 110–970 × 30–550, altı (560–820) yazı ve balonlar için. */
const ACTS = {
  destek: (sc, C, o) => { const L = lineOf(C, true, o.flat); return `<g${a(sc, 'draw', { t: .8 })}><path id="${sc}l" d="${L.d}" stroke="${GN}" stroke-width="9" stroke-linecap="round" fill="none"/></g>${pencil(sc, sc + 'l', 0, .8)}<g${a(sc, 'pop', { d: .9 })}>${tag(180, L.y1 + 12, o.label ?? 'destek', GN)}</g>`; },
  direnc: (sc, C, o) => { const L = lineOf(C, false, o.flat); return `<g${a(sc, 'draw', { t: .8 })}><path id="${sc}l" d="${L.d}" stroke="${RD}" stroke-width="9" stroke-linecap="round" fill="none"/></g>${pencil(sc, sc + 'l', 0, .8)}<g${a(sc, 'pop', { d: .9 })}>${tag(700, L.y2 - 62, o.label ?? 'direnç', RD)}</g>`; },
  kanal: (sc, C, o) => { const S = lineOf(C, true, true), R = lineOf(C, false, true);
    return `<g${a(sc, 'draw', { t: .6 })}><path id="${sc}l" d="${S.d}" stroke="${GN}" stroke-width="9" stroke-linecap="round" fill="none"/></g>${pencil(sc, sc + 'l', 0, .6)}<g${a(sc, 'draw', { d: .7, t: .6 })}><path d="${R.d}" stroke="${RD}" stroke-width="9" stroke-linecap="round" fill="none"/></g>
    <g${a(sc, 'pop', { d: .6 })}>${tag(180, S.y1 + 12, 'destek', GN)}</g><g${a(sc, 'pop', { d: 1.3 })}>${tag(780, R.y2 - 62, 'direnç', RD)}</g>`; },
  trend: (sc, C, o) => { const L = lineOf(C, o.down ? false : true); return `<g${a(sc, 'draw', { t: .9 })}><path id="${sc}l" d="${L.d}" stroke="${CY}" stroke-width="9" stroke-linecap="round" fill="none"/></g>${pencil(sc, sc + 'l', 0, .9)}<g${a(sc, 'pop', { d: 1 })}>${tag(o.down ? 640 : 560, (o.down ? L.y2 - 62 : L.y1 + (L.y2 - L.y1) * .55 + 14), o.label ?? 'trend', CY)}</g>`; },
  // 22 Aralık (Utku: "kaotik"): beş renkli rastgele çizgi yerine anlamlı üç çizgi: destek, direnç, trend
  sinirsiz: (sc, C, o) => { const L3 = [[lineOf(C, true, true), GN, 'destek'], [lineOf(C, false, true), RD, 'direnç'], [lineOf(C, true), CY, 'trend']];
    return `${L3.map(([L, c, s], i) => `<g${a(sc, 'draw', { d: i * .35, t: .4 })}><path d="${L.d}" stroke="${c}" stroke-width="8" stroke-linecap="round" fill="none"/></g><g${a(sc, 'pop', { d: i * .35 + .3 })}>${tag(200 + i * 250, 505, s, c)}</g>`).join('')}
    <g${a(sc, 'pop breathe', { d: 1.2 })}><g transform="translate(540 680)"><rect x="-240" y="-66" width="480" height="132" rx="66" fill="${GN}" ${SW}/>${T(-60, 24, 'çizim:', 52)}<path transform="translate(110 0)" d="M-60 0 C-60 -34 -22 -34 0 0 C22 34 60 34 60 0 C60 -34 22 -34 0 0 C-22 34 -60 34 -60 0 Z" fill="none" stroke="${INK}" stroke-width="12"/></g></g>`; },
  alarm: (sc, C, o) => { const yv = o.low ? Math.max(...C.map(c => c[4])) + 26 : Math.min(...C.map(c => c[3])) - 30, base = (o.sym ?? 'BTC/USDT').split('/')[0];
    return `<g${a(sc, 'growx', { t: .6 })}><path d="M160 ${yv} H930" stroke="${YL}" stroke-width="7" stroke-dasharray="22 14"/></g><g${a(sc, 'pop', { d: .3 })}>${tag(o.low ? 170 : 520, o.low ? yv - 62 : yv + 12, o.label ?? 'alarm', YL)}</g>
    <g${a(sc, 'pop ring', { d: .4, o: `890 ${yv - 30}` })}><g transform="translate(890 ${yv - 4})"><path d="M-30 20 Q-30 -36 0 -36 Q30 -36 30 20 L40 30 H-40 Z" fill="${YL}" stroke="${INK}" stroke-width="5"/><circle cy="40" r="9" fill="${YL}" stroke="${INK}" stroke-width="5"/></g></g>
    <g${a(sc, 'drop', { d: .8, t: .55 })}><g transform="translate(540 690)">${panel(-400, -70, 800, 140)}<circle cx="-330" cy="0" r="30" fill="#121A24"/><circle cx="-330" cy="0" r="14" fill="none" stroke="${CY}" stroke-width="5"/>${T(-280, -10, 'Gogili', 38, INK, 'start')}${T(-280, 38, `${base} ${o.note ?? 'seviyene geldi'}`, 32, '#6B7584', 'start')}</g></g>`; },
  sor: (sc, C, o) => { const L = o.line === 'direnc' ? lineOf(C, false, true) : o.line === 'trend' ? lineOf(C, true) : lineOf(C, true, true), col = o.line === 'direnc' ? RD : o.line === 'trend' ? CY : GN;
    return `${askBubble(sc, o.ask ?? 'Destek nerede?')}<g${a(sc, 'draw', { d: .7, t: .8 })}><path d="${L.d}" stroke="${col}" stroke-width="8" stroke-linecap="round" fill="none"/></g>${aiBubble(sc, o.answer ?? 'Fiyat buradan 3 kez döndü.')}`; },
  likid: (sc, C) => `${[[3, 34, RD], [5, 22, GN], [7, 40, RD], [9, 26, RD], [11, 30, GN]].map(([i, r, c], k) => `<circle${a(sc, 'pop', { d: k * .15 })} cx="${C[i][0]}" cy="${C[i][4] + 6}" r="${r}" fill="${c}" fill-opacity=".55" stroke="${c}" stroke-width="6"/>`).join('')}
    <g${a(sc, 'pop', { d: .9 })}>${pillB(540, 690, 'zorla kapananlar', YL, 44)}</g>`,
  duvar: (sc, C, o) => { const top = Math.min(...C.map(c => c[3])) - 8;
    return `${[[top, 230, RD], [top + 50, 100, RD], [top + 100, 70, RD], [430, 90, GN], [480, 150, GN]].map(([y, w, c], i) => `<rect${a(sc, 'growxr', { d: i * .12, t: .4 })} x="${955 - w}" y="${y - 17}" width="${w}" height="34" rx="6" fill="${c}" fill-opacity="${i ? .6 : .95}"/>`).join('')}
    <g${a(sc, 'growx', { d: .5, t: .5 })}><path d="M170 ${top} H720" stroke="${RD}" stroke-width="7" stroke-dasharray="20 12"/></g><g${a(sc, 'pop wobble', { d: .9 })}>${pillB(540, 690, o.label ?? 'emir duvarı', RD, 44)}</g>`; },
  fitil: (sc, C, o) => { const c = C[o.wick ?? 7]; return `<circle${a(sc, 'pop', { t: .4 })} cx="${c[0]}" cy="${c[4] - 20}" r="44" fill="none" stroke="${YL}" stroke-width="9"/><g${a(sc, 'growx', { d: .4, t: .5 })}><path d="M170 ${c[4] + 6} H920" stroke="${GN}" stroke-width="8" stroke-linecap="round"/></g><g${a(sc, 'pop', { d: .8 })}>${pillB(540, 690, 'uzun fitil buradan döndü', YL, 40)}</g>`; },
  fibo: (sc, C) => { const hi = Math.min(...C.map(c => c[3])), lo = Math.max(...C.map(c => c[4]));
    return `${[[0, '0', GY], [.382, '38,2', YL], [.5, '50', CY], [.618, '61,8', GN], [1, '100', GY]].map(([r, s, c], i) => { const y = Math.round(hi + (lo - hi) * r);
      return `<g${a(sc, 'growx', { d: i * .15, t: .4 })}><path d="M170 ${y} H920" stroke="${c}" stroke-width="6" stroke-dasharray="18 10"/></g><g${a(sc, 'pop', { d: .3 + i * .15 })}>${tag(800, y - 25, s, c)}</g>`; }).join('')}
    <g${a(sc, 'pop', { d: 1.2 })}>${pillB(540, 690, 'Fibonacci seviyeleri', YL, 44)}</g>`; },
  bant: (sc, C) => { const yc = C[12][2]; return `${[[yc - 60, GN], [yc + 60, RD]].map(([y, c], i) => `<g${a(sc, 'growx', { d: i * .3, t: .5 })}><path d="M170 ${y} H920" stroke="${c}" stroke-width="7" stroke-dasharray="20 12"/></g>`).join('')}<g${a(sc, 'grow', { d: .6, t: .5 })}><path d="M940 ${yc - 60} V${yc + 60}" stroke="${YL}" stroke-width="8" stroke-linecap="round"/></g><g${a(sc, 'pop', { d: 1 })}>${pillB(540, 690, 'yüzde 2 bu kadar', YL, 44)}</g>`; },
  cikis: (sc, C) => { const yv = Math.max(...C.map(c => c[4])) + 14; return `<g${a(sc, 'draw', { t: .7 })}><path id="${sc}l" d="M170 ${yv} H920" stroke="${RD}" stroke-width="9" stroke-linecap="round" fill="none"/></g>${pencil(sc, sc + 'l', 0, .7)}<g${a(sc, 'pop', { d: .8 })}>${tag(180, yv - 62, 'çıkış', RD)}</g><g${a(sc, 'pop', { d: 1.1 })}>${pillB(540, 690, 'girmeden önce çizildi', GN, 42)}</g>`; },
  kasa: sc => `<g${a(sc, 'pop')}><g transform="translate(320 690) rotate(-6)"><rect x="-150" y="-90" width="300" height="180" rx="22" fill="#7EA6D8" ${SW}/><rect x="-150" y="-50" width="300" height="36" fill="${INK}"/></g></g><g${a(sc, 'draw', { d: .4, t: .5 })}><path d="M170 600 L470 780 M470 600 L170 780" stroke="${RD}" stroke-width="18" stroke-linecap="round"/></g><g${a(sc, 'pop', { d: .7 })}>${pillB(760, 690, 'para tutmaz', CY, 44)}</g>`,
  limit: sc => `<g${a(sc, 'pop wobble', { t: .4 })}><g transform="translate(330 690)"><path d="M-26 -26 V-52 a26 26 0 0 1 52 0 V-26" fill="none" stroke="${INK}" stroke-width="10"/><rect x="-42" y="-30" width="84" height="68" rx="10" fill="${YL}" ${SW}/></g></g><g${a(sc, 'draw', { d: .4, t: .4 })}><path d="M270 620 L390 760 M390 620 L270 760" stroke="${RD}" stroke-width="16" stroke-linecap="round"/></g><g${a(sc, 'pop', { d: .7 })}>${pillB(680, 690, 'limit uyarısı yok', GN, 42)}</g>`,
  temiz: sc => `<g${a(sc, 'pop', { t: .4 })}>${pillB(540, 690, 'sade grafik, çorba yok', GN, 44)}</g>`,
  coin: (sc, C, o) => `<g${a(sc, 'drop')}>${coin(540, 690, 80, o.coin ?? '₿')}</g>`,
};
const CAP = {
  destek: ['Destek çiz', 'istediğin kadar, ücretsiz'], direnc: ['Direnç çiz', 'istediğin kadar, ücretsiz'], kanal: ['Destek ve direnç', 'iki çizgi, sınır yok'],
  trend: ['Trend çizgisi', 'dipten dibe çiz'], sinirsiz: ['Sınırsız çizim', 'ücretsiz, uyarı yok'], alarm: ['Fiyat alarmı', 'seviyene gelince bildirim'],
  sor: ['Grafiğe sor', AI_FREE], likid: ['Likidasyonlar', 'ham veriden, ücretsiz'], duvar: ['Emir duvarları', 'bekleyen alış ve satış'],
  fibo: ['Fibonacci', 'dipten tepeye çek'], fitil: ['Fitili işaretle', 'döndüğü seviyeyi çiz'], bant: ['Mesafeyi gör', 'grafiğe çizili'], cikis: ['Çıkışını çiz', 'girmeden önce'],
  kasa: ['Kart yok', 'hesabına para yatırılmaz'], limit: ['Limit yok', '"limitine ulaştın" çıkmaz'], temiz: ['Sade grafik', 'ne lazımsa onu çiz'], coin: ['Gogili', 'grafik ücretsiz'],
};
const CUE = {
  fibo: /^fibonacci|^çek|^seviye|^oran/, sinirsiz: /^çiz|^sınırsız|^istediğin/, alarm: /^alarm|^bildirim|^telefon/, sor: /^sor|^türkçe|^yapay|^grafiğe/, likid: /^likid|^ham|^hesapl|^zorla/,
  duvar: /^emir|^duvar|^bekleyen/, kasa: /^para|^kart|^tutmaz|^yatır/, limit: /^limit|^uyarı/, temiz: /^çorba|^sade/,
};
const cueOf = act => CUE[act] ?? /^çiz|^seviye|^destek|^direnç|^trend|^çizgi|^fitil|^mesafe|^çıkış/;

/* İçerik → kapanış ayarı. sym: ekrandaki parite, shape: grafiğin şekli, p1/p2: çizim türü, diğerleri çizim türünün ayarı. */
export const OUTRO = {
  pizza: { sym: 'BTC/USDT', shape: 'up', seed: 1, p1: 'sinirsiz', p2: 'alarm', title: 'O yolu kendin çiz' },
  genesis: { sym: 'BTC/USDT', shape: 'up', seed: 2, p1: 'trend', p2: 'sor', ask: 'Uzun trend ne diyor?', answer: 'Dipler yükseliyor, çizgi bu.', line: 'trend', title: 'İlk bloktan bugüne' },
  hodl: { sym: 'BTC/USDT', shape: 'v', seed: 3, p1: 'destek', label: 'panik dibi', p2: 'alarm', low: true, title: 'Seviyen önceden çizili' },
  mtgox: { sym: 'BTC/USDT', shape: 'range', seed: 4, p1: 'kasa', p2: 'kanal', title: 'Para tutmaz, ölçer' },
  karapersembe: { sym: 'BTC/USDT', shape: 'crash', seed: 5, p1: 'likid', p2: 'destek', label: 'son taban', title: 'Zincirleme kapanışları gör' },
  luna: { sym: 'BTC/USDT', shape: 'down', seed: 6, p1: 'destek', p2: 'alarm', low: true, note: 'destek seviyene indi', title: 'Kayınca haberin olsun' },
  ftx: { sym: 'BTC/USDT', shape: 'volatile', seed: 7, p1: 'kasa', p2: 'alarm', title: 'Gogili para tutmaz' },
  etf: { sym: 'BTC/USDT', shape: 'up', seed: 8, p1: 'direnc', flat: true, p2: 'sor', ask: 'Direnç nerede?', answer: 'Fiyat bu tavana 3 kez dokundu.', line: 'direnc', title: 'Aynı grafik, senin çizgin' },
  halving: { sym: 'BTC/USDT', shape: 'up', seed: 9, p1: 'kanal', p2: 'sor', ask: 'Bu kanal ne kadar geniş?', answer: 'Taban ile tavan arası çizildi.', title: 'Dönemleri işaretle' },
  yuzbin: { sym: 'BTC/USDT', shape: 'pump', seed: 10, p1: 'alarm', label: '100.000', note: '100.000 seviyesine geldi', p2: 'sinirsiz', title: 'Yuvarlak rakama alarm' },
  makale: { sym: 'BTC/USDT', shape: 'up', seed: 11, p1: 'trend', p2: 'sor', ask: 'Trend çizgisi nerede?', answer: 'Yükselen dipleri birleştirdim.', line: 'trend', title: 'Dokuz sayfanın grafiği' },
  doge: { sym: 'DOGE/USDT', shape: 'volatile', seed: 12, p1: 'sinirsiz', p2: 'sor', ask: 'DOGE\'da destek nerede?', answer: 'Fiyat bu tabandan 3 kez döndü.', title: 'Şakanın grafiği' },
  ethereum: { sym: 'ETH/USDT', shape: 'up', seed: 13, p1: 'destek', p2: 'sor', ask: 'ETH\'de direnç nerede?', answer: 'Tepeler bu çizgide durdu.', line: 'direnc', title: 'Ether\'in yolu' },
  destek: { sym: 'BTC/USDT', shape: 'range', seed: 14, p1: 'kanal', p2: 'alarm', title: 'Seviyeni çiz' },
  trend: { sym: 'ETH/USDT', shape: 'up', seed: 15, p1: 'trend', label: 'dipten dibe', p2: 'sinirsiz', title: 'Dipten dibe çiz' },
  likidasyon: { sym: 'BTC/USDT', shape: 'crash', seed: 16, p1: 'likid', p2: 'alarm', low: true, title: 'Zorla kapanışları gör' },
  mum: { sym: 'SOL/USDT', shape: 'range', seed: 17, wick: 7, p1: 'fitil', p2: 'sor', ask: 'Bu fitil ne anlatıyor?', answer: 'Fiyat oraya gidip geri döndü.', title: 'Fitili oku' },
  duvar: { sym: 'BTC/USDT', shape: 'range', seed: 18, p1: 'duvar', p2: 'direnc', flat: true, label: 'duvar seviyesi', title: 'Duvarı gör' },
  hacim: { sym: 'BTC/USDT', shape: 'pump', seed: 34, p1: 'destek', label: 'hacmin geldiği yer', p2: 'alarm', low: true, title: 'Hacmin geldiği yeri çiz' },
  fitil: { sym: 'ETH/USDT', shape: 'range', seed: 35, wick: 5, p1: 'fitil', p2: 'alarm', low: true, title: 'Fitilin döndüğü yer' },
  fibo: { sym: 'BTC/USDT', shape: 'up', seed: 36, p1: 'fibo', p2: 'sor', ask: 'Fibonacci seviyeleri nerede?', answer: 'Dipten tepeye çektim, seviyeler bunlar.', title: 'Dipten tepeye çek' },
  kirilim: { sym: 'SOL/USDT', shape: 'range', seed: 37, p1: 'direnc', flat: true, p2: 'alarm', title: 'Kırılıma alarm kur' },
  fomo: { sym: 'SOL/USDT', shape: 'pump', seed: 19, p1: 'destek', label: 'senin seviyen', p2: 'alarm', low: true, title: 'Heyecandan önce çiz' },
  kaldirac: { sym: 'BTC/USDT', shape: 'volatile', seed: 20, p1: 'bant', p2: 'alarm', title: 'Yüzde 2 nerede?' },
  plan: { sym: 'ETH/USDT', shape: 'range', seed: 21, p1: 'cikis', p2: 'alarm', low: true, note: 'çıkış seviyene geldi', title: 'Çıkışını önceden çiz' },
  ekran: { sym: 'BTC/USDT', shape: 'range', seed: 22, p1: 'destek', p2: 'alarm', low: true, title: 'Ekranı kapat' },
  intikam: { sym: 'BTC/USDT', shape: 'down', seed: 23, p1: 'destek', label: 'sakin anda çizildi', p2: 'alarm', low: true, title: 'Kararı sakin ver' },
  ciz: { sym: 'BTC/USDT', shape: 'range', seed: 24, p1: 'sinirsiz', p2: 'limit', title: 'Kaç çizgi istersen' },
  sor: { sym: 'ETH/USDT', shape: 'down', seed: 25, p1: 'sor', ask: 'Trend kırıldı mı?', answer: 'Son mum çizginin altında kapandı.', line: 'trend', p2: 'sinirsiz', title: 'Grafiğe Türkçe sor' },
  alarm: { sym: 'SOL/USDT', shape: 'up', seed: 26, p1: 'destek', p2: 'alarm', title: 'Beklemeyi bırak' },
  asistan: { sym: 'BTC/USDT', shape: 'volatile', seed: 27, p1: 'sor', ask: 'Direnç nerede?', answer: 'Fiyat bu tavana 3 kez dokundu.', line: 'direnc', p2: 'sinirsiz', title: 'Sor, çizsin' },
  ferah: { sym: 'BTC/USDT', shape: 'up', seed: 28, p1: 'limit', p2: 'sinirsiz', title: 'Uyarı yok' },
  gise: { sym: 'ETH/USDT', shape: 'up', seed: 31, p1: 'sinirsiz', p2: 'limit', title: 'Gişe yok' },
  restoran: { sym: 'SOL/USDT', shape: 'range', seed: 32, p1: 'kanal', p2: 'likid', title: 'Her şey masada' },
  hesap: { sym: 'BTC/USDT', shape: 'volatile', seed: 33, p1: 'kanal', p2: 'alarm', title: 'Ölçmek ücretsiz' },
  kcizgi: { sym: 'BTC/USDT', shape: 'range', seed: 40, p1: 'kanal', p2: 'sinirsiz', title: 'Yaz, çizsin' },
  kema: { sym: 'ETH/USDT', shape: 'up', seed: 41, p1: 'sor', ask: 'EMA kesişimlerini işaretle', answer: 'Kesişimleri işaretledim.', line: 'trend', p2: 'sinirsiz', title: 'Anlat, eklesin' },
  khacim: { sym: 'SOL/USDT', shape: 'pump', seed: 42, p1: 'sor', ask: 'Hacim nerede patladı?', answer: 'Son yükselişte iki katına çıktı.', p2: 'sinirsiz', title: 'Söyle, işaretlesin' },
  sdestek: { sym: 'BTC/USDT', shape: 'range', seed: 44, p1: 'kanal', p2: 'sinirsiz', title: 'Yaz, çizsin' },
  srsi: { sym: 'BTC/USDT', shape: 'volatile', seed: 45, p1: 'sor', ask: 'RSI şu an kaç?', answer: '70 ile 30 arasında.', p2: 'sinirsiz', title: 'Sor, öğren' },
  shacim: { sym: 'ETH/USDT', shape: 'pump', seed: 46, p1: 'sor', ask: 'En hacimli gün hangisi?', answer: 'Son yükselişin başladığı gün.', p2: 'sinirsiz', title: 'Kendin ölç' },
  kalarm: { sym: 'BTC/USDT', shape: 'up', seed: 43, p1: 'alarm', label: '100.000', note: '100.000 seviyesine geldi', p2: 'sinirsiz', title: 'Yaz, kursun' },
  corba: { sym: 'BTC/USDT', shape: 'range', seed: 29, p1: 'temiz', p2: 'sor', ask: 'Trend kırıldı mı?', answer: 'Hayır, dipler hâlâ çizginin üstünde.', line: 'trend', title: 'Çorba yerine soru' },
};

export function outroFor(st) {
  let o = OUTRO[st?.id];
  if (st?.id === 'bugun' && st.item) o = { sym: `${String(st.item.sym).replace(/USDT$/, '')}/USDT`, shape: st.item.ch24 >= 0 ? 'up' : 'down', seed: 30, p1: 'destek', p2: 'alarm', title: 'Kendi seviyeni çiz' };
  if (!o) return null;
  const C = makeCandles(o.shape, o.seed, o.wick ?? -1);
  const screen = `<g${a('p0', 'rise', { t: .5 })}>${panel(110, 30, 860, 520, '#0B0F14')}<circle cx="162" cy="84" r="20" fill="none" stroke="${CY}" stroke-width="8"/><circle cx="178" cy="68" r="6" fill="${GN}"/>${T(200, 98, o.sym, 38, '#E6EDF3', 'start')}<path d="M160 500 H930" stroke="#26313F" stroke-width="3"/>
   ${C.map((c, i) => `<g${a('p0', 'grow', { d: .3 + i * .06, t: .25 })}>${candle(...c)}</g>`).join('')}</g>`;
  const [b1, s1] = CAP[o.p1], [b2, s2] = CAP[o.p2];
  return { kicker: 'GOGİLİ', title: o.title, scenes: [
    { id: 'p0', big: 'Gogili', small: o.p0 ?? 'çizim sınırsız ve ücretsiz' },
    { id: 'p1', cue: cueOf(o.p1), big: b1, small: s1 },
    { id: 'p2', cue: cueOf(o.p2), big: b2, small: s2 }],
    svg: () => `${screen}<g${a('p1', 'fade', { t: .2, out: 'p2' })}>${ACTS[o.p1]('p1', C, o)}</g>${ACTS[o.p2]('p2', C, o)}` };
}
