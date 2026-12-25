/* Gogili gösterge ifade dili — uygulama (app.html) ve iş sunucusu (server/scan.ts) aynı dosyayı kullanır.
   Dil: seriler close open high low volume hl2 delta imb cvd · fonksiyonlar ema sma wma rsi atr stdev highest lowest change roc prev
        bbup bblo bbmid macd macds macdh vwap obv stoch stochd cci mfi isinma add sub mul div abs. Tek sayı verilirse kaynak close.
   Kullanım: const X = TFAExpr.create(() => ({bars, hasD, dlt, imb, cvd})); X.evalSeries('rsi(14)', new Map());
   Bu dosyayı değiştirirsen sw.js CACHE sürümünü artır. */
(function(){
const ema = (v,n) => { const o=Array(v.length).fill(null), k=2/(n+1); let e=null,s=0,c=0;
  for (let i=0;i<v.length;i++){ const x=v[i]; if(x==null) continue; if(e==null){ s+=x; if(++c===n){ e=s/n; o[i]=e; } } else { e=x*k+e*(1-k); o[i]=e; } } return o; };
/* Isınma (0–100): hacim, EMA20'ye uzaklık, MACD farkı ve para akışının, 1 saatlik mumda fiyatı 2 katına çıkmış
   geçmiş yükselişlerdeki (320 olay) yüzdelik sıralarının ortalaması. Tablolar: %0, %5 … %100 dilim sınırları. */
const ISI = {
  h: [-.352,1.029,1.296,1.68,2.024,2.311,2.746,3.12,3.421,3.674,3.861,4.037,4.312,4.53,4.74,5.081,5.313,5.621,6.088,6.45,7.613],
  e: [6.921,10.72,13.681,15.786,17.663,19.437,21.02,22.479,24.103,26.549,27.839,29.376,31.838,34.015,37.042,40.395,46.13,51.035,55.785,75.2,142.203],
  m: [-.64,.449,.675,.919,1.154,1.288,1.512,1.692,1.816,1.975,2.13,2.249,2.475,2.707,2.947,3.157,3.448,3.704,4.163,4.522,18.147],
  p: [22.66,62.11,66.841,72.352,74.693,77.434,79.359,81.326,83.583,84.864,85.984,87.929,89.239,91.668,93.872,95.244,97.032,98.123,99.182,99.647,100]};
const sira = (T, x) => { if (x <= T[0]) return 0; for (let k = 1; k < T.length; k++) if (x < T[k]) return 5 * (k - 1 + (x - T[k-1]) / (T[k] - T[k-1])); return 100; };
function isinma(bars){
  const n = bars.length, o = Array(n).fill(null); if (n < 2) return o;
  let adim = Infinity; for (let i = Math.max(1, n - 20); i < n; i++) adim = Math.min(adim, bars[i].time - bars[i-1].time);
  if (adim !== 3600) throw new Error('Isınma yalnızca 1 saatlik grafikte hesaplanır');
  const c = bars.map(b => b.close), tp = bars.map(b => (b.high + b.low + b.close) / 3), q = bars.map((b, i) => b.volume * tp[i]);   // q: yaklaşık USDT hacmi
  const e20 = ema(c, 20), a = ema(c, 12), b = ema(c, 26), md = a.map((x, i) => x == null || b[i] == null ? null : x - b[i]), sg = ema(md, 9);
  const W = [], yer = x => { let l = 0, r = W.length; while (l < r){ const k = l + r >> 1; W[k] < x ? l = k + 1 : r = k; } return l; };   // önceki 168 saatin sıralı hacmi
  for (let i = 0; i < n; i++){
    if (i){ W.splice(yer(q[i-1]), 0, q[i-1]); if (W.length > 168) W.splice(yer(q[i-169]), 1); }
    if (W.length < 100 || sg[i] == null) continue;
    const L = W.length, med = L % 2 ? W[L >> 1] : (W[L/2 - 1] + W[L/2]) / 2; if (!(med > 0)) continue;
    let up = 0, dn = 0; for (let j = i - 13; j <= i; j++){ const f = tp[j] * q[j]; if (tp[j] > tp[j-1]) up += f; else if (tp[j] < tp[j-1]) dn += f; }
    const h = (q[i] + q[i-1] + q[i-2] + q[i-3]) / (4 * med);
    o[i] = (sira(ISI.h, Math.log(Math.max(h, 1e-3))) + sira(ISI.e, 100 * (c[i] / e20[i] - 1)) + sira(ISI.m, 100 * (md[i] - sg[i]) / c[i]) + sira(ISI.p, up + dn ? 100 * up / (up + dn) : 50)) / 4;
  }
  return o;
}
const CMP = {'>':(a,b) => a > b, '<':(a,b) => a < b, '>=':(a,b) => a >= b, '<=':(a,b) => a <= b};
function create(ctx){
  let bars, hasD, dlt, imb, cvd;
  const pull = () => { const c = ctx(); bars = c.bars; hasD = !!c.hasD; dlt = c.dlt || []; imb = c.imb || []; cvd = c.cvd || []; };
  function parseExpr(str){
    const s = String(str).replace(/\s+/g, ''); let i = 0;
    const node = () => {
      const m = /^-?\d+(\.\d+)?/.exec(s.slice(i)); if (m){ i += m[0].length; return {num: +m[0]}; }
      const id = /^[a-zA-Z_][a-zA-Z0-9_]*/.exec(s.slice(i)); if (!id) throw new Error('ifade okunamadı: ' + str); i += id[0].length;
      const name = id[0].toLowerCase(); if (s[i] !== '(') return {ser: name};
      i++; const args = []; if (s[i] !== ')'){ for (;;){ args.push(node()); if (s[i] === ','){ i++; continue; } break; } }
      if (s[i] !== ')') throw new Error('parantez eksik: ' + str); i++; return {fn: name, args}; };
    const r = node(); if (i !== s.length) throw new Error('fazla karakter: ' + str); return r;
  }
  function evalSeries(expr, cache){
    const key = typeof expr === 'number' ? 'n' + expr : String(expr); if (cache.has(key)) return cache.get(key);
    const out = evalNode(typeof expr === 'number' ? {num: expr} : parseExpr(expr), cache); cache.set(key, out); return out;
  }
  function evalNode(nd, cache){
    const n = bars.length;
    if (nd.num != null) return Array(n).fill(nd.num);
    if (nd.ser){ const m = {close:'close', open:'open', high:'high', low:'low', volume:'volume'}[nd.ser];
      if (m) return bars.map(b => b[m]);
      if (nd.ser === 'hl2') return bars.map(b => (b.high + b.low) / 2);
      if (['delta','imb','cvd'].includes(nd.ser)){ if (!hasD) throw new Error(nd.ser + ' bu borsada yok (Binance gerekir)'); return (nd.ser === 'delta' ? dlt : nd.ser === 'imb' ? imb : cvd).slice(); }
      throw new Error('bilinmeyen seri: ' + nd.ser); }
    const A = nd.args, f = nd.fn, num = k => A[k] && A[k].num != null ? A[k].num : null;
    const src = () => A.length >= 2 || (A.length === 1 && A[0].num == null) ? evalNode(A[0], cache) : bars.map(b => b.close);
    const len = (d) => { const v = A.length >= 2 ? num(A.length - 1) : num(0); const L = Math.round(v != null ? v : d); if (!(L >= 1 && L <= 500)) throw new Error('uzunluk 1–500 olmalı'); return L; };
    const sma = (v, L) => { const o = Array(n).fill(null); let s = 0, c = 0; for (let i=0;i<n;i++){ if (v[i] == null){ continue; } s += v[i]; c++; if (c > L){ s -= v[i - L]; c = L; } if (c === L) o[i] = s / L; } return o; };
    const roll = (v, L, fn) => v.map((_, i) => { if (i < L - 1) return null; const w = v.slice(i - L + 1, i + 1); return w.some(x => x == null) ? null : fn(w); });
    const bin = op => { const a = evalNode(A[0], cache), b = evalNode(A[1], cache); return a.map((x, i) => x == null || b[i] == null ? null : op(x, b[i])); };
    switch (f){
      case 'ema': return ema(src(), len(20));
      case 'sma': return sma(src(), len(20));
      case 'rsi': { const v = src(), L = len(14), o = Array(n).fill(null); let g = 0, l = 0;
        for (let i=1;i<n;i++){ const d = v[i] - v[i-1], up = Math.max(0, d), dn = Math.max(0, -d);
          if (i <= L){ g += up / L; l += dn / L; if (i === L) o[i] = l ? 100 - 100 / (1 + g / l) : 100; }
          else { g = (g * (L - 1) + up) / L; l = (l * (L - 1) + dn) / L; o[i] = l ? 100 - 100 / (1 + g / l) : 100; } } return o; }
      case 'atr': { const L = Math.round(num(0) || 14), tr = bars.map((b,i) => i ? Math.max(b.high - b.low, Math.abs(b.high - bars[i-1].close), Math.abs(b.low - bars[i-1].close)) : b.high - b.low), o = Array(n).fill(null); let r = 0;
        for (let i=0;i<n;i++){ if (i < L){ r += tr[i]; if (i === L - 1) o[i] = r / L; } else o[i] = (o[i-1] * (L - 1) + tr[i]) / L; } return o; }
      case 'stdev': { const L = len(20); return roll(src(), L, w => { const m = w.reduce((a,b) => a + b, 0) / L; return Math.sqrt(w.reduce((a,b) => a + (b - m) ** 2, 0) / L); }); }
      case 'highest': return roll(src(), len(20), w => Math.max(...w));
      case 'lowest': return roll(src(), len(20), w => Math.min(...w));
      case 'change': case 'roc': { const v = src(), L = len(1); return v.map((x, i) => i < L || x == null || v[i-L] == null ? null : (f === 'roc' ? (x / v[i-L] - 1) * 100 : x - v[i-L])); }
      case 'prev': { const v = src(), L = len(1); return v.map((x, i) => i < L ? null : v[i-L]); }
      case 'bbup': case 'bblo': case 'bbmid': { const L = Math.round(num(0) || 20), k = num(1) != null ? num(1) : 2, c = bars.map(b => b.close), m = sma(c, L), sd = roll(c, L, w => { const mm = w.reduce((a,b) => a + b, 0) / L; return Math.sqrt(w.reduce((a,b) => a + (b - mm) ** 2, 0) / L); });
        return m.map((x, i) => x == null || sd[i] == null ? null : f === 'bbmid' ? x : f === 'bbup' ? x + k * sd[i] : x - k * sd[i]); }
      case 'macd': case 'macds': case 'macdh': { const fa = Math.round(num(0) || 12), sl = Math.round(num(1) || 26), sg = Math.round(num(2) || 9), c = bars.map(b => b.close), a = ema(c, fa), b = ema(c, sl);
        const m = a.map((x, i) => x == null || b[i] == null ? null : x - b[i]); if (f === 'macd') return m; const s = ema(m, sg); return f === 'macds' ? s : m.map((x, i) => x == null || s[i] == null ? null : x - s[i]); }
      case 'add': return bin((a,b) => a + b); case 'sub': return bin((a,b) => a - b); case 'mul': return bin((a,b) => a * b); case 'div': return bin((a,b) => b ? a / b : null);
      case 'abs': return evalNode(A[0], cache).map(x => x == null ? null : Math.abs(x));
      case 'wma': { const L = len(20); return roll(src(), L, w => { let s = 0; for (let j = 0; j < L; j++) s += w[j] * (j + 1); return s / (L * (L + 1) / 2); }); }
      case 'vwap': { const o = Array(n).fill(null); let pv = 0, vv = 0, day = -1;   // UTC gün başında sıfırlanır
        for (let i = 0; i < n; i++){ const b = bars[i], d = Math.floor(b.time / 86400); if (d !== day){ day = d; pv = 0; vv = 0; } pv += (b.high + b.low + b.close) / 3 * b.volume; vv += b.volume; o[i] = vv ? pv / vv : null; } return o; }
      case 'obv': { const o = Array(n).fill(null); let s = 0; for (let i = 0; i < n; i++){ if (i) s += bars[i].close > bars[i-1].close ? bars[i].volume : bars[i].close < bars[i-1].close ? -bars[i].volume : 0; o[i] = s; } return o; }
      case 'stoch': case 'stochd': { const L = Math.round(num(0) || 14), sm = Math.round(num(1) || 3); if (!(L >= 1 && L <= 500)) throw new Error('uzunluk 1–500 olmalı');
        const k = bars.map((b, i) => { if (i < L - 1) return null; let hi = -Infinity, lo = Infinity; for (let j = i - L + 1; j <= i; j++){ hi = Math.max(hi, bars[j].high); lo = Math.min(lo, bars[j].low); } return hi > lo ? (b.close - lo) / (hi - lo) * 100 : 50; });
        return f === 'stoch' ? k : sma(k, sm); }
      case 'isinma': return isinma(bars);
      case 'cci': { const L = Math.round(num(0) || 20), tp = bars.map(b => (b.high + b.low + b.close) / 3);
        return roll(tp, L, w => { const m = w.reduce((a, b) => a + b, 0) / L, md = w.reduce((a, b) => a + Math.abs(b - m), 0) / L; return md ? (w[L-1] - m) / (.015 * md) : 0; }); }
      case 'mfi': { const L = Math.round(num(0) || 14), tp = bars.map(b => (b.high + b.low + b.close) / 3), o = Array(n).fill(null);
        for (let i = L; i < n; i++){ let pos = 0, neg = 0; for (let j = i - L + 1; j <= i; j++){ const mf = tp[j] * bars[j].volume; if (tp[j] > tp[j-1]) pos += mf; else if (tp[j] < tp[j-1]) neg += mf; } o[i] = neg ? 100 - 100 / (1 + pos / neg) : 100; } return o; }
    }
    throw new Error('bilinmeyen fonksiyon: ' + f);
  }
  /* işaret koşulları: {when:[{a, op, b, k}]} → koşulun sağlandığı mum indeksleri */
  function marks(when, cache){
    const n = bars.length, out = [], cs = when.map(c => ({a: evalSeries(c.a, cache), b: typeof c.b === 'number' ? Array(n).fill(c.b) : evalSeries(c.b, cache), op: c.op, k: c.k != null ? +c.k : 1}));
    for (let i=1;i<n;i++){ if (cs.every(c => { const a = c.a[i], b = c.b[i] == null ? null : c.b[i] * c.k, a0 = c.a[i-1], b0 = c.b[i-1] == null ? null : c.b[i-1] * c.k; if (a == null || b == null) return false;
        if (c.op === 'cross_up') return a0 != null && b0 != null && a0 <= b0 && a > b; if (c.op === 'cross_down') return a0 != null && b0 != null && a0 >= b0 && a < b; const fn = CMP[c.op]; if (!fn) throw new Error('bilinmeyen karşılaştırma: ' + c.op); return fn(a, b); })) out.push(i); }
    return out;
  }
  const wrap = f => (...a) => { pull(); return f(...a); };
  return {parseExpr, evalSeries: wrap(evalSeries), evalNode: wrap(evalNode), marks: wrap(marks)};
}
const api = {create, ema, CMP};
if (typeof globalThis !== 'undefined') globalThis.TFAExpr = api;
})();
