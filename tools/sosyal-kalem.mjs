// Çizim kalemi: çizimli anlatımın ortak renkleri ve şekilleri (tüm çizimler 1080×820 alanda).
import { esc } from './sosyal-lib.mjs';

export const INK = '#1B2430', PAPER = '#F3EEE4', WH = '#FFFFFF', YL = '#F5B301', GN = '#19C37D', RD = '#E0483A', CY = '#22D3EE', GY = '#9AA6B4', LG = '#D9D2C3';
export const SW = 'stroke="#1B2430" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
export const FONT = 'font-family="Outfit,Inter,sans-serif" font-weight="800"';
export const T = (x, y, s, size, fill = INK, anchor = 'middle', extra = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}" ${FONT} font-size="${size}" fill="${fill}"${extra ? ' ' + extra : ''}>${esc(s)}</text>`;
/* öğe nitelikleri: a(sahne, efekt, { d, t, out, outfx, od, dim, r, o, path }) */
export const a = (sc, fx, o = {}) => ` data-in="${sc}" data-fx="${fx}"` + Object.entries(o).map(([k, v]) => ` data-${k}="${v}"`).join('');
export const coin = (x, y, r = 34, sym = '₿', fill = YL) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${fill}" ${SW}/><circle r="${r - r * .26}" fill="none" stroke="#0002" stroke-width="${Math.max(3, r * .08)}"/>${T(0, r * (sym.length > 2 ? .22 : .36), sym, r * (sym.length > 2 ? .62 : sym.length > 1 ? .8 : 1))}</g>`;
export const panel = (x, y, w, h, fill = WH) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${fill}" ${SW}/>`;
export const cal = (x, y, mon, day, w = 300, head = RD) => { const h = w * 1.06, s = w / 300;
  return `<g transform="translate(${x - w / 2} ${y - h / 2})"><rect width="${w}" height="${h}" rx="${22 * s}" fill="${WH}" ${SW}/><path d="M0 ${22 * s} a${22 * s} ${22 * s} 0 0 1 ${22 * s} ${-22 * s} h${w - 44 * s} a${22 * s} ${22 * s} 0 0 1 ${22 * s} ${22 * s} v${62 * s} h${-w} Z" fill="${head}" ${SW}/>
  ${T(w / 2, 58 * s, mon, 40 * s, WH, 'middle', 'letter-spacing="3"')}${T(w / 2, 238 * s, day, 150 * s)}</g>`; };
export const building = (x, y, w, h, sign, fill = WH) => { const cols = 4, cw = w / (cols * 2 + 1);
  return `<g transform="translate(${x} ${y})"><path d="M${-20} ${110} L${w / 2} 0 L${w + 20} ${110} Z" fill="${fill}" ${SW}/>${T(w / 2, 86, sign, Math.min(52, w / sign.length * 1.4))}
  <rect x="0" y="110" width="${w}" height="26" fill="${LG}" ${SW}/>${[...Array(cols)].map((_, i) => `<rect x="${cw * (1 + i * 2)}" y="136" width="${cw}" height="${h - 176}" fill="${fill}" ${SW}/>`).join('')}
  <rect x="-20" y="${h - 40}" width="${w + 40}" height="40" fill="${LG}" ${SW}/></g>`; };
export const arrow = (x1, y1, x2, y2, col = RD) => { const ang = Math.atan2(y2 - y1, x2 - x1), k = 34, p = dd => `${x2 - Math.cos(ang + dd) * k} ${y2 - Math.sin(ang + dd) * k}`;
  return `<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round"/><path d="M${p(.5)} L${x2} ${y2} L${p(-.5)}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`; };
export const doc = (x, y, w, h, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${panel(-w / 2, -h / 2, w, h)}${[...Array(7)].map((_, i) => `<rect x="${-w / 2 + 40}" y="${-h / 2 + 60 + i * 46}" width="${(w - 80) * (i % 3 === 2 ? .6 : 1)}" height="14" rx="7" fill="${LG}"/>`).join('')}</g>`;
export const stamp = (x, y, s, col, rot = -10, size = 64) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-s.length * size * .36 - 30}" y="${-size * .75}" width="${s.length * size * .72 + 60}" height="${size * 1.4}" rx="14" fill="${WH}" fill-opacity=".85" stroke="${col}" stroke-width="10"/>${T(0, size * .36, s, size, col, 'middle', 'letter-spacing="4"')}</g>`;
export const line = (pts, col, w = 10, id = '') => `<polyline${id ? ` id="${id}"` : ''} points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
export const dot = (col = GN, r = 16) => `<circle r="${r}" fill="${col}" ${SW}/>`;
export const candle = (x, o, c, h, l, w = 34) => { const col = c <= o ? GN : RD;
  return `<g><path d="M${x} ${h} V${l}" stroke="${col}" stroke-width="5" stroke-linecap="round"/><rect x="${x - w / 2}" y="${Math.min(o, c)}" width="${w}" height="${Math.max(6, Math.abs(c - o))}" rx="4" fill="${col}"/></g>`; };
export const cube = (x, y, s, f1 = '#FFE08A', f2 = YL, f3 = '#D99A00') => `<g transform="translate(${x} ${y})"><path d="M0 ${-s * .5} L${s * .87} 0 L0 ${s * .5} L${-s * .87} 0 Z" fill="${f1}" ${SW}/><path d="M${-s * .87} 0 L0 ${s * .5} L0 ${s * 1.5} L${-s * .87} ${s} Z" fill="${f2}" ${SW}/><path d="M${s * .87} 0 L0 ${s * .5} L0 ${s * 1.5} L${s * .87} ${s} Z" fill="${f3}" ${SW}/></g>`;
