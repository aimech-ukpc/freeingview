// Çizimli anlatım girişi: hikâye, seslendirmeyle eş zamanlı oluşan düz çizimlerle ve kelime kelime ilerleyen altyazıyla anlatılır.
// Yapay zekâ videosu değil, koddan çizilen animasyon (ek ücret yok). adHtml'e intro olarak verilir: { html, css, js, until }.
// Sahneler metindeki anahtar kelimelere bağlanır (ör. "pizza" denince kutular düşer); kelime bulunamazsa eşit aralıkla gelir.
import { esc } from './sosyal-lib.mjs';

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

/* Sahne başlangıçları: her sahnenin cue'su metinde ilk geçtiği kelimenin zamanı; bulunamazsa eşit aralık. Sırası korunur. */
export function sceneCues(scenes, words, until, start = 0.3) {
  const n = scenes.length, even = i => start + (until - start) * i / n;
  const hook = words.find(w => /[.!?]$/.test(w.w));                       // kanca cümlesi çoğu zaman sonraki sahnelerin kelimelerini erken söyler
  let last = Math.max(-1, (hook ? hook.e : 0) - 0.8);
  return scenes.map((s, i) => {
    if (i === 0) return start;
    const w = s.cue ? words.find(x => x.t > last + 0.8 && x.t < until - 1 && s.cue.test(x.w.toLocaleLowerCase('tr'))) : null;
    if (!w && s.opt) return null;                                                      // isteğe bağlı sahne: kelimesi geçmiyorsa hiç gelmez
    return (last = Math.max(last + (i > 1 ? 1.6 : 0.8), w ? w.t - 0.15 : even(i)));
  });
}

const fmtUsd = v => v >= 1e9 ? `≈ ${(v / 1e9).toFixed(1).replace('.', ',')} milyar $` : v >= 1e6 ? `≈ ${Math.round(v / 1e6)} milyon $` : `≈ ${Math.round(v).toLocaleString('tr-TR')} $`;

/* Çizimler (SVG, 940×860 kart içinde). Çizgi rengi koyu, vurgu marka renkleri. */
const INK = '#1B2430', PAPER = '#F3EEE4';
const coin = (x, y, r = 34) => `<g class="coin" transform="translate(${x} ${y})"><circle r="${r}" fill="#F5B301" stroke="${INK}" stroke-width="5"/><circle r="${r - 9}" fill="none" stroke="#C98F00" stroke-width="3"/><text y="${r * .36}" text-anchor="middle" font-family="Outfit,Inter,sans-serif" font-weight="800" font-size="${r}" fill="${INK}">₿</text></g>`;
const PIZZA = d => {
  const coins = [[470, 640], [530, 640], [590, 640], [440, 640], [500, 590], [560, 590], [470, 540], [530, 540], [500, 490], [620, 640]]
    .map(([x, y], i) => `<g class="cdrop" data-i="${i}">${coin(x, y)}</g>`).join('');
  return `<svg viewBox="0 0 940 860" width="940" height="860">
  <g id="desk"><rect x="40" y="680" width="860" height="22" rx="8" fill="#B07A4F" stroke="${INK}" stroke-width="5"/>
   <rect x="90" y="702" width="20" height="120" fill="#8A5A36" stroke="${INK}" stroke-width="5"/><rect x="830" y="702" width="20" height="120" fill="#8A5A36" stroke="${INK}" stroke-width="5"/></g>
  <g id="lap"><path d="M70 680 L390 680 L360 650 L100 650 Z" fill="#9AA6B4" stroke="${INK}" stroke-width="5"/>
   <rect x="110" y="450" width="240" height="200" rx="12" fill="#2A3442" stroke="${INK}" stroke-width="5"/>
   <rect x="126" y="466" width="208" height="168" rx="4" fill="#E9F6FA"/>
   <rect x="140" y="482" width="90" height="14" rx="7" fill="#22D3EE"/>
   <rect class="ln" x="140" y="512" width="170" height="12" rx="6" fill="#9AA6B4"/><rect class="ln" x="140" y="536" width="150" height="12" rx="6" fill="#9AA6B4"/>
   <rect class="ln" x="140" y="560" width="176" height="12" rx="6" fill="#9AA6B4"/><rect class="ln" x="140" y="584" width="110" height="12" rx="6" fill="#9AA6B4"/>
   <g id="cur"><rect x="140" y="606" width="14" height="18" fill="${INK}"/></g></g>
  <g id="box1"><rect x="640" y="630" width="230" height="46" rx="6" fill="#F7E7C6" stroke="${INK}" stroke-width="5"/><path d="M700 650 h110" stroke="#D9472B" stroke-width="7" stroke-linecap="round"/></g>
  <g id="box2"><rect x="650" y="580" width="214" height="46" rx="6" fill="#F7E7C6" stroke="${INK}" stroke-width="5"/>
   <path d="M730 586 L757 622 L784 586 Z" fill="#F5B301" stroke="${INK}" stroke-width="4"/><circle cx="748" cy="596" r="5" fill="#D9472B"/><circle cx="766" cy="600" r="5" fill="#D9472B"/></g>
  <g id="steam" fill="none" stroke="#9AA6B4" stroke-width="6" stroke-linecap="round"><path d="M720 560 q-14 -24 0 -48 q14 -24 0 -48"/><path d="M790 560 q-14 -24 0 -48 q14 -24 0 -48"/></g>
  <g id="coins">${coins}</g>
  <g id="tag" transform="translate(560 430)"><path d="M0 0 L150 0 L180 40 L150 80 L0 80 Z" fill="#19C37D" stroke="${INK}" stroke-width="5"/><circle cx="150" cy="40" r="8" fill="${PAPER}" stroke="${INK}" stroke-width="4"/><text x="72" y="54" text-anchor="middle" font-family="Outfit,Inter,sans-serif" font-weight="800" font-size="44" fill="${INK}">41 $</text></g>
  <g id="chart"><g transform="translate(0 70)"><rect x="60" y="60" width="820" height="560" rx="18" fill="#fff" stroke="${INK}" stroke-width="5"/>
   <path d="M100 560 H840" stroke="#C9C2B4" stroke-width="4"/><text x="100" y="600" font-family="Outfit,Inter,sans-serif" font-weight="700" font-size="34" fill="#6B7584">2010</text><text x="840" y="600" text-anchor="end" font-family="Outfit,Inter,sans-serif" font-weight="700" font-size="34" fill="#6B7584">bugün</text>
   <polyline id="line" fill="none" stroke="#19C37D" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" points="100,550 180,545 240,530 300,470 350,500 420,380 470,430 540,300 600,350 660,230 720,280 780,150 840,110"/>
   <circle id="dot" r="16" fill="#19C37D" stroke="${INK}" stroke-width="5" cx="100" cy="550"/></g></g>
  <g id="cal" transform="translate(470 470)"><g transform="translate(-170 -190)"><rect width="340" height="360" rx="24" fill="#fff" stroke="${INK}" stroke-width="6"/>
   <path d="M0 24 a24 24 0 0 1 24 -24 h292 a24 24 0 0 1 24 24 v66 h-340 Z" fill="#D9472B" stroke="${INK}" stroke-width="6"/>
   <text x="170" y="66" text-anchor="middle" font-family="Outfit,Inter,sans-serif" font-weight="800" font-size="44" fill="#fff" letter-spacing="4">MAYIS</text>
   <text x="170" y="260" text-anchor="middle" font-family="Outfit,Inter,sans-serif" font-weight="800" font-size="170" fill="${INK}">22</text>
   <path d="M250 290 L285 340 L320 290 Z" fill="#F5B301" stroke="${INK}" stroke-width="4"/><circle cx="275" cy="303" r="6" fill="#D9472B"/><circle cx="296" cy="309" r="6" fill="#D9472B"/></g></g>
</svg>`;
};

/* Sahne tanımları: big = kartın üstündeki büyük yazı (sayaç olabilir), cue = metinde sahneyi başlatan kelime */
export const DRAWN = {
  pizza: { title: 'Bitcoin Pizza Günü', svg: PIZZA,
    scenes: d => [
      { id: 'masa', big: '22 Mayıs 2010', small: 'bir yazılımcı, bir forum mesajı' },
      { id: 'pizza', cue: /^pizza/, big: '10.000 BTC', small: 'iki pizza için', count: [0, 10000, v => `${Math.round(v).toLocaleString('tr-TR')} BTC`] },
      { id: 'etiket', cue: /^41\b|^dolar/, big: '≈ 41 $', small: 'o günkü değeri' },
      { id: 'grafik', cue: /^bugün|^milyon|^milyar/, big: fmtUsd(10000 * d.btc), small: 'aynı 10.000 BTC bugün', count: [41, 10000 * d.btc, fmtUsd, 'log'] },
      { id: 'gun', opt: true, cue: /^22\b|^mayıs/, big: 'Her yıl 22 Mayıs', small: 'Bitcoin Pizza Günü' },
    ] },
};

export const hasDrawn = st => !!DRAWN[st?.id];

/* Giriş: kart (çizim) + büyük yazı + kelime vurgulu altyazı. no: dizideki bölüm numarası */
export function drawnIntro(st, script, voiceSec, until, data, { wordmarkSvg = '', no = 1, voiceAt = 0.5 } = {}) {
  const def = DRAWN[st.id], scenes = def.scenes(data), words = wordTimes(script, voiceSec, voiceAt);
  const cues0 = sceneCues(scenes, words, until), keep = scenes.map((_, i) => cues0[i] !== null);
  const sc = scenes.filter((_, i) => keep[i]), cues = cues0.filter(c => c !== null), chunks = captionChunks(words.filter(w => w.t < until - 0.2));
  const html = `<div id="intro" class="drawn"><div id="wm">${wordmarkSvg}</div>
<div id="ttl"><div class="k">KRİPTO TARİHİ · ${no}. BÖLÜM</div><div class="t">${esc(def.title)}</div></div>
<div id="big"><div class="b" id="bigb"></div><div class="s" id="bigs"></div></div>
<div id="card">${def.svg(data)}</div>
<div id="cc">${chunks.map((c, i) => `<div class="ln" id="cc${i}">${c.words.map((w, j) => `<span id="w${i}_${j}">${esc(w.w)}</span>`).join(' ')}</div>`).join('')}</div></div>`;
  const css = `#intro.drawn{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,#152538,#0B0F14 75%);overflow:hidden}
#intro.drawn #wm{position:absolute;left:0;right:0;top:96px;text-align:center;opacity:.85}#intro.drawn #wm svg{height:56px;width:auto}
#intro.drawn #ttl{position:absolute;left:0;right:0;top:190px;text-align:center}
#intro.drawn #ttl .k{display:inline-block;border:3px solid #22D3EE;color:#22D3EE;border-radius:999px;padding:8px 26px;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:30px;letter-spacing:4px}
#intro.drawn #ttl .t{margin-top:18px;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:70px;letter-spacing:-1.5px}
#intro.drawn #big{position:absolute;left:60px;right:60px;top:400px;text-align:center}
#intro.drawn #big .b{white-space:nowrap;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:112px;line-height:1;letter-spacing:-3px;background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;background-clip:text;color:transparent}
#intro.drawn #big .s{margin-top:12px;font-size:40px;color:#8B98A9;font-weight:600}
#intro.drawn #card{position:absolute;left:70px;top:600px;width:940px;height:700px;border-radius:36px;background:${PAPER};overflow:hidden;box-shadow:0 20px 60px #0008}
#intro.drawn #card svg{position:absolute;left:0;top:-110px}
#intro.drawn #cc{position:absolute;left:50px;right:50px;top:1340px;height:200px}
#intro.drawn #cc .ln{position:absolute;left:0;right:0;top:0;text-align:center;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:76px;line-height:1.15;letter-spacing:-1px;opacity:0;white-space:nowrap}
#intro.drawn #cc span{color:#5B6675;padding:0 8px;border-radius:14px}
#intro.drawn #cc span.on{background:#F5B301;color:#0B0F14}#intro.drawn #cc span.past{color:#E6EDF3}`;
  const js = `(() => { const SC = ${JSON.stringify(sc.map((s, i) => ({ id: s.id, big: s.big, small: s.small, at: cues[i], count: s.count ? [s.count[0], s.count[1], s.count[3] || 'lin'] : null })))};
  const CH = ${JSON.stringify(chunks.map(c => ({ t: c.t, e: c.e, w: c.words.map(w => [w.t, w.e]) })))}, U = ${until.toFixed(2)};
  const FMT = { ${sc.map(s => s.count ? `${JSON.stringify(s.id)}: ${s.count[2].toString()}` : '').filter(Boolean).join(', ')} };
  const $ = id => document.getElementById(id), at = id => (SC.find(s => s.id === id) || { at: 1e9 }).at, op = (el, v) => el && (el.style.opacity = v);
  const tr = (el, s) => el && el.setAttribute('transform', s);
  const fit = () => { const e = $('bigb'); let f = 112; e.style.fontSize = f + 'px'; while (e.scrollWidth > 960 && f > 60) { f -= 6; e.style.fontSize = f + 'px'; } };
  window.introFrame = t => {
    let k = 0; SC.forEach((s, i) => { if (t >= s.at) k = i; }); const s = SC[k], e = ease(t, s.at, s.at + .45);
    let big = s.big; if (s.count) { const p = ease(t, s.at + .1, s.at + 1.8), [a, b, m] = s.count; const v = m === 'log' ? a * Math.pow(b / a, p) : a + (b - a) * p; big = FMT[s.id](v); }
    $('bigb').textContent = big; $('bigs').textContent = s.small; fit();
    const bg = $('big'); bg.style.opacity = e; bg.style.transform = 'translateY(' + (1 - e) * 30 + 'px)';
    /* masa ve dizüstü */
    const tp = at('pizza'), tt = at('etiket'), tg = at('grafik');
    [...document.querySelectorAll('#card .ln')].forEach((l, i) => l.setAttribute('transform', 'translate(140 0) scale(' + Math.max(.001, ease(t, .5 + i * .35, .9 + i * .35)) + ' 1) translate(-140 0)'));
    op($('cur'), Math.floor(t * 2) % 2 ? 0 : 1);
    /* pizza kutuları düşer, buhar */
    const d1 = ease(t, tp, tp + .5), d2 = ease(t, tp + .25, tp + .75);
    tr($('box1'), 'translate(0 ' + (-(1 - d1) * 700) + ')'); tr($('box2'), 'translate(0 ' + (-(1 - d2) * 700) + ')');
    const c = ease(t, tg, tg + .4), fade = t >= tg ? 1 - c : 1;
    ['desk', 'lap', 'box1', 'box2', 'coins'].forEach(id => op($(id), fade));
    op($('steam'), (t > tp + .7 ? .5 + .3 * Math.sin(t * 4) : 0) * fade); tr($('steam'), 'translate(0 ' + (-((t * 30) % 20)) + ')');
    /* bitcoinler yağar */
    [...document.querySelectorAll('#card .cdrop')].forEach((c, i) => { const a = tp + .5 + i * .12, x = ease(t, a, a + .35); c.setAttribute('transform', 'translate(0 ' + (-(1 - x) * 700) + ')'); c.style.opacity = t >= a ? 1 : 0; });
    /* fiyat etiketi sallanarak gelir */
    const g = ease(t, tt, tt + .5); tr($('tag'), 'translate(560 430) rotate(' + (Math.sin((t - tt) * 6) * 8 * (1 - ease(t, tt, tt + 1.6))) + ' 0 40) scale(' + g + ')');
    op($('tag'), (t >= tt ? 1 : 0) * fade);
    /* grafik: masa sahnesi solar, çizgi çizilir, nokta çizgiyi izler */
    const tc = at('gun'), kc = ease(t, tc, tc + .45), cal = $('cal'); op(cal, t >= tc ? 1 : 0);
    tr(cal, 'translate(470 470) scale(' + (.6 + .4 * kc) + ') rotate(' + (1 - kc) * -12 + ')');
    const ch = $('chart'); op(ch, c * (t >= tc ? 1 - .75 * kc : 1)); tr(ch, 'translate(0 ' + (1 - c) * 60 + ')');
    const ln = $('line'); if (ln) { const L = ln.getTotalLength(); ln.style.strokeDasharray = L; const p = ease(t, tg + .2, tg + 1.9); ln.style.strokeDashoffset = L * (1 - p);
      const pt = ln.getPointAtLength(L * p); $('dot').setAttribute('cx', pt.x); $('dot').setAttribute('cy', pt.y); }
    /* altyazı: o an söylenen kelime vurgulu */
    CH.forEach((c, i) => { const el = $('cc' + i), on = t >= c.t - .05 && (i === CH.length - 1 ? t < U : t < CH[i + 1].t - .05); el.style.opacity = on ? 1 : 0;
      c.w.forEach(([a, b], j) => { $('w' + i + '_' + j).className = t >= a && t < b + .05 ? 'on' : t >= b ? 'past' : ''; }); });
  }; })();`;
  return { html, css, js, until };
}
