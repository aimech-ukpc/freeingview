// Gogili sosyal içerik: saf parçalar (metin, süzgeç, kart HTML'i). Çalıştıran: tools/sosyal.mjs · test: tests/sosyal.spec.mjs
// Dil kuralı: yalnızca ölçüm. Al/sat, hedef, tahmin yok; her içerikte "yatırım tavsiyesi vermez" notu.

export const DISCLAIMER = 'Gogili ölçer, yatırım tavsiyesi vermez.';
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/* Türkiye saatiyle "16 Aralık 2026 · 09:00" */
export function trDate(iso) {
  const d = new Date(new Date(iso).getTime() + 3 * 3600e3);
  const p = n => String(n).padStart(2, '0');
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()} · ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}
export const base = sym => sym.replace(/USDT$|USDC$|USD$/, '');
export const pct = v => (v >= 0 ? '+' : '−') + '%' + Math.abs(v).toFixed(2).replace('.', ',');
export function price(v) {
  const d = v >= 1000 ? 0 : v >= 10 ? 2 : v >= 1 ? 3 : 5;
  return v.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
}

/* Tavsiye ya da tahmin gibi okunan kelimeler. Türkçe harfler JS'in \b'sini bozduğu için kelimelere bölüp bakılır. */
const YASAK = new Set(['al', 'sat', 'alın', 'satın', 'alınır', 'satılır', 'alınmalı', 'satılmalı', 'hedef', 'hedefi', 'stop', 'fırsat', 'fırsatı', 'garanti',
  'kesin', 'kesinlikle', 'uçacak', 'çökecek', 'patlayacak', 'yükselecek', 'düşecek', 'long', 'short', 'pump', 'dump', 'tavsiye', 'öneriyorum', 'kaçırma']);
export function guard(text) {
  const bad = text.toLocaleLowerCase('tr-TR').split(/[^a-zçğıöşü]+/).filter(w => YASAK.has(w));
  return { ok: bad.length === 0, bad };
}

/* AI çalışmazsa ya da süzgeçten geçmezse: ölçümlerden kalıp metin */
export function fallbackText(items) {
  const lines = items.map(m => `${base(m.sym)} 24 saatte ${pct(m.ch24)}, 4 saatlik eğilim ${m.trend4h}${m.buy3 != null ? `, alıcı payı %${m.buy3}` : ''}.`);
  let n = lines.length, t = '';
  do t = 'Piyasa ölçümü. ' + lines.slice(0, n).join(' '); while (t.length > 240 && --n > 1);
  return t.slice(0, 240);
}

export const SOCIAL_SYS = `Sen Gogili'nin sosyal medya hesabı için günlük piyasa ölçümü yazarsın.
Türkçe, sade, en fazla 230 karakter, 2 ya da 3 kısa cümle. Emoji ve bağlantı yok, en fazla 1 hashtag.
Yalnızca verilen ölçümleri kullan, rakam uydurma. Al/sat, hedef, stop, fırsat, tahmin ya da "yükselecek/düşecek" gibi ifade YOK.
En dikkat çekici ortak durumu öne koy (ör. üçü de 4 saatlikte düşüşte), sonra bir paritenin öne çıkan ölçümünü söyle.
Düz metin döndür.`;

export function metricLine(m) {
  return [`${base(m.sym)}: ${m.px}`, `24s ${pct(m.ch24)}`, `4 saatlik eğilim ${m.trend4h}`, m.buy3 != null ? `son 3 saat alıcı payı %${m.buy3}` : '',
    m.near_up ? `en yakın üst dönüş noktası ${m.near_up}` : '', m.near_dn ? `en yakın alt dönüş noktası ${m.near_dn}` : ''].filter(Boolean).join(' · ');
}

/* X: bağlantısız (bağlantılı gönderi API'de daha pahalı ve erişimi düşük), not sonda. Telegram: bağlantı + not. */
export function texts(body) {
  const x = `${body}\n\n${DISCLAIMER}`;
  const tg = `${body}\n\nCanlı grafik: gogili.app/?ref=telegram\n${DISCLAIMER}`;
  return { x: x.length <= 280 ? x : body.slice(0, 280 - DISCLAIMER.length - 3) + '…\n\n' + DISCLAIMER, tg };
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function spark(closes, w = 400, h = 110, id = 's') {
  if (!closes?.length) return '';
  const lo = Math.min(...closes), hi = Math.max(...closes), k = hi > lo ? (h - 12) / (hi - lo) : 0;
  const pts = closes.map((c, i) => `${(i / (closes.length - 1) * w).toFixed(1)},${(h - 6 - (c - lo) * k).toFixed(1)}`);
  const last = pts[pts.length - 1].split(',');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#19C37D"/></linearGradient></defs>
<polyline points="${pts.join(' ')}" fill="none" stroke="url(#${id})" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="${last[0]}" cy="${last[1]}" r="9" fill="#19C37D"/></svg>`;
}

/* 1080×1350 (4:5) marka kartı: X, Instagram ve Telegram'da kırpılmadan görünür */
export function cardHtml(data, wordmarkSvg, { sample = false, fonts = true } = {}) {
  const rows = data.items.map((m, i) => {
    const up = m.ch24 >= 0, col = up ? '#19C37D' : '#F0475A';
    const levels = [m.near_up ? `Üst dönüş ${price(m.near_up)}` : '', m.near_dn ? `Alt dönüş ${price(m.near_dn)}` : ''].filter(Boolean).join(' · ');
    return `<div class="row">
  <div class="top"><div class="sym">${esc(base(m.sym))}<span>/USDT</span></div><div class="px">${price(m.px)}</div><div class="ch" style="color:${col};background:${col}1f">${pct(m.ch24)}</div></div>
  <div class="mid">${spark(m.closes, 936, 96, 'g' + i)}</div>
  <div class="bot"><span>4s eğilim <b>${esc(m.trend4h)}</b></span>${m.buy3 != null ? `<span class="buy">Alıcı payı <b>%${m.buy3}</b><i style="--w:${m.buy3}%"></i></span>` : ''}${levels ? `<span class="lv">${levels}</span>` : ''}</div>
</div>`;
  }).join('');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
${fonts ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@500;700&display=block">' : ''}
<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;background:#0B0F14;color:#E6EDF3;font-family:Inter,system-ui,sans-serif;padding:64px 72px;display:flex;flex-direction:column;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:center}
header svg{height:72px;width:auto}
.date{color:#8B98A9;font-size:26px}
h1{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:68px;line-height:1.1;margin-top:32px;letter-spacing:-1px}
.sub{color:#8B98A9;font-size:26px;line-height:1.3;margin-top:6px}
.rows{display:flex;flex-direction:column;gap:20px;margin-top:32px}
.row{background:#121A24;border-radius:28px;padding:22px 36px;display:flex;flex-direction:column;gap:8px;line-height:1.2}
.top{display:flex;align-items:baseline;gap:24px}
.sym{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:46px}.sym span{font-size:24px;color:#8B98A9;font-weight:500;margin-left:4px}
.px{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:46px;margin-left:auto}
.ch{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:30px;padding:6px 16px;border-radius:999px}
.mid svg{display:block}
.bot{display:flex;gap:28px;color:#8B98A9;font-size:24px;align-items:center;flex-wrap:wrap}
.bot b{color:#E6EDF3;font-weight:600}
.buy{display:inline-flex;align-items:center;gap:10px}
.buy i{display:inline-block;width:120px;height:10px;border-radius:5px;background:linear-gradient(90deg,#22D3EE var(--w),#F0475A55 var(--w))}
.lv{font-family:'JetBrains Mono',monospace;font-size:22px}
footer{display:flex;justify-content:space-between;align-items:center;margin-top:auto;font-size:24px;line-height:1.2}
footer .url{color:#22D3EE;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:34px}
footer .note{color:#8B98A9}
.sample{position:absolute;top:24px;left:50%;transform:translateX(-50%);background:#F5B301;color:#0B0F14;font-weight:700;font-size:22px;padding:6px 18px;border-radius:999px}
</style></head><body>
${sample ? '<div class="sample">ÖRNEK VERİ</div>' : ''}
<header>${wordmarkSvg}<div class="date">${esc(trDate(data.at))}</div></header>
<h1>Piyasa nabzı</h1>
<div class="sub">Son 48 saat, saatlik kapanış · ölçüm, sinyal değil</div>
<div class="rows">${rows}</div>
<footer><span class="url">gogili.app</span><span class="note">${DISCLAIMER}</span></footer>
</body></html>`;
}

/* AI ile kısa metin; başarısızsa ya da süzgeçten geçmezse kalıp metin. Dönen: { body, by } */
export async function writeBody(items, key, models, fetchFn = fetch) {
  if (key) {
    const user = 'ÖLÇÜMLER\n' + items.map(metricLine).join('\n');
    for (const model of models) {
      try {
        const r = await fetchFn('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(45000),
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'X-Title': 'Gogili sosyal' },
          body: JSON.stringify({ model, temperature: 0.3, max_tokens: 300, messages: [{ role: 'system', content: SOCIAL_SYS }, { role: 'user', content: user }] }) });
        const j = await r.json().catch(() => ({})); const t = String(j?.choices?.[0]?.message?.content ?? '').trim().replace(/^["“]|["”]$/g, '');
        if (r.ok && t && t.length <= 260 && guard(t).ok) return { body: t, by: j.model ?? model };
      } catch { /* sonraki model */ }
    }
  }
  return { body: fallbackText(items), by: 'kalıp' };
}

/* Kısa video metni (TikTok, Reels, Shorts): bağlantı tıklanmaz, adres yazı olarak; birkaç etiket */
export const videoCaption = body => `${body}\n\nCanlı grafik: gogili.app\n${DISCLAIMER}\n#bitcoin #kripto #gogili`;

export const VIDEO = { w: 1080, h: 1920, fps: 30, dur: 12, safeBottom: 380 };

/* 1080×1920 dikey video sahnesi. window.frame(t) sahneyi t. saniyeye getirir; kareler ekran görüntüsüyle alınır, böylece her kare aynı çıkar.
   Akış: başlık 0–1 sn · her parite 1,5 sn arayla gelir, çizgisi çizilir, değişim sayılır · 8. sn kapanış: marka, adres, not.
   Alttaki 380 px boş: TikTok/Reels yazıları oraya biner. */
export function videoHtml(data, wordmarkSvg, { sample = false, fonts = true } = {}) {
  const rows = data.items.slice(0, 3).map((m, i) => {
    const up = m.ch24 >= 0, col = up ? '#19C37D' : '#F0475A';
    return `<div class="row" data-ch="${m.ch24}">
  <div class="top"><div class="sym">${esc(base(m.sym))}<span>/USDT</span></div><div class="px">${price(m.px)}</div><div class="ch" style="color:${col};background:${col}1f">${pct(m.ch24)}</div></div>
  <div class="mid">${spark(m.closes, 840, 140, 'v' + i)}</div>
  <div class="bot"><span>4s eğilim <b>${esc(m.trend4h)}</b></span>${m.buy3 != null ? `<span>Alıcı payı <b>%${m.buy3}</b></span>` : ''}</div>
</div>`;
  }).join('');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
${fonts ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@500;700&display=block">' : ''}
<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;background:#0B0F14;color:#E6EDF3;font-family:Inter,system-ui,sans-serif;padding:150px 80px ${VIDEO.safeBottom}px;overflow:hidden;position:relative}
header{display:flex;justify-content:space-between;align-items:center}
header svg{height:80px;width:auto}
.date{color:#8B98A9;font-size:30px}
h1{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:96px;line-height:1.1;margin-top:48px;letter-spacing:-1px}
.sub{color:#8B98A9;font-size:30px;line-height:1.3;margin-top:8px}
.rows{display:flex;flex-direction:column;gap:28px;margin-top:48px}
.row{background:#121A24;border-radius:32px;padding:30px 40px;display:flex;flex-direction:column;gap:10px;line-height:1.2}
.top{display:flex;align-items:baseline;gap:24px}
.sym{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:54px}.sym span{font-size:28px;color:#8B98A9;font-weight:500;margin-left:4px}
.px{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:52px;margin-left:auto}
.ch{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:34px;padding:6px 18px;border-radius:999px}
.mid svg{display:block}
.bot{display:flex;gap:36px;color:#8B98A9;font-size:30px}
.bot b{color:#E6EDF3;font-weight:600}
#end{position:absolute;inset:0;background:#0B0F14f2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:36px;padding:0 80px ${VIDEO.safeBottom - 150}px;text-align:center}
#end svg{height:150px;width:auto}
#end .tag{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:64px}
#end .url{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:72px;color:#22D3EE}
#end .note{color:#8B98A9;font-size:34px}
.sample{position:absolute;top:60px;left:50%;transform:translateX(-50%);background:#F5B301;color:#0B0F14;font-weight:700;font-size:26px;padding:6px 20px;border-radius:999px;z-index:2}
</style></head><body>
${sample ? '<div class="sample">ÖRNEK VERİ</div>' : ''}
<header id="hd">${wordmarkSvg}<div class="date">${esc(trDate(data.at))}</div></header>
<div id="ti"><h1>Piyasa nabzı</h1><div class="sub">Son 48 saat · ölçüm, sinyal değil</div></div>
<div class="rows">${rows}</div>
<div id="end">${wordmarkSvg}<div class="tag">Sor. Çizsin. Ölçsün.</div><div class="url">gogili.app</div><div class="note">${DISCLAIMER}</div></div>
<script>
const q = s => document.querySelector(s), ease = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return 1 - (1 - x) ** 3; };
const pct = v => (v >= 0 ? '+' : '−') + '%' + Math.abs(v).toFixed(2).replace('.', ',');
const rows = [...document.querySelectorAll('.row')].map(r => { const l = r.querySelector('polyline'), n = l ? l.getTotalLength() : 0;
  if (l) l.style.strokeDasharray = n; return { r, l, n, dot: r.querySelector('circle'), ch: r.querySelector('.ch'), v: +r.dataset.ch }; });
const show = (el, e, dy = 30) => { el.style.opacity = e; el.style.transform = 'translateY(' + ((1 - e) * dy) + 'px)'; };
window.frame = t => {
  show(q('#hd'), ease(t, 0, 0.6)); show(q('#ti'), ease(t, 0.4, 1.0));
  rows.forEach((o, i) => { const s = 1.4 + i * 1.5, d = ease(t, s + 0.2, s + 1.6);
    show(o.r, ease(t, s, s + 0.5), 60);
    if (o.l) o.l.style.strokeDashoffset = o.n * (1 - d);
    if (o.dot) o.dot.style.opacity = d >= 1 ? 1 : 0;
    o.ch.textContent = pct(o.v * d); });
  const e = ease(t, 8, 8.7); q('#end').style.opacity = e; q('#end').style.transform = 'scale(' + (0.96 + 0.04 * e) + ')';
};
window.frame(0);
</script>
</body></html>`;
}
