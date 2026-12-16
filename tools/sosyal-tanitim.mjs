// Gogili günlük tanıtım videosu: tema seçimi, seslendirme metni (AI, yoksa kalıp), seslendirme (OpenRouter TTS), 1080×1920 sahne.
// Temalar sırayla döner: ai (Türkçe soru-cevap asistanı) · sinirsiz (ücretsiz, sınırsız çizim ve alarm) · nabiz (emir duvarları, likidasyon, baskı).
// Ürün iddiaları index.html'deki metinle aynı tutulur: AI ücretsiz kısmı "ilk 5 soru"dur, sınırsız olan çizim ve alarmdır.
import { DISCLAIMER, base, pct, price, guard, chat, esc, spark, trDate } from './sosyal-lib.mjs';

export const THEMES = ['ai', 'sinirsiz', 'nabiz'];
export const PROMO = { w: 1080, h: 1920, fps: 30, minDur: 12, maxDur: 30, safeBottom: 380, voiceAt: 0.5 };

/* Gün sırasına göre tema; TEMA ile elle seçilebilir */
export function themeFor(iso, forced) {
  if (THEMES.includes(forced)) return forced;
  return THEMES[Math.floor(new Date(iso).getTime() / 86400e3) % THEMES.length];
}

/* Video süresi: ses + 2 sn (kapanış kartı için), 12–30 sn arası */
export const promoDur = voiceSec => Math.min(PROMO.maxDur, Math.max(PROMO.minDur, Math.ceil((voiceSec || 0) + PROMO.voiceAt + 2)));

const NAMES = { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP', DOGE: 'Dogecoin' };
const spoken = sym => NAMES[base(sym)] ?? base(sym);   // seslendirmede kısaltma yerine ad
const say = v => String(Math.abs(v).toFixed(1)).replace('.', ',');          // seslendirme için: "1,9"
const dir = v => v >= 0 ? 'artıda' : 'ekside';

/* Ürün gerçekleri: AI yalnızca bunları kullanır */
export const FACTS = {
  ai: [
    'Gogili grafiğin yanında Türkçe konuşan bir yapay zekâ asistanıdır; kullanıcı grafiğe soru sorar, Gogili grafiği okuyup Türkçe cevaplar ve çizer.',
    'Giriş yapan herkes için ilk 5 soru ücretsizdir (soru sayısı sınırsız DEĞİL, bunu asla sınırsız diye anlatma).',
    'Gogili yatırım tavsiyesi vermez; ölçer ve açıklar.'],
  sinirsiz: [
    'Gogili\'de grafik, çizim ve fiyat alarmları ücretsiz ve sınırsızdır; bildirimle gelir.',
    'Reklam yoktur.',
    'Kurulum yok, kart yok; grafik girişsiz çalışır. Çizim için abonelik ya da ödeme gerekmez.'],
  nabiz: [
    'Gogili bekleyen emir duvarlarını, likidasyonları ve alıcı-satıcı baskısını gösterir.',
    'Hepsini borsanın ham verisinden kendisi hesaplar.',
    'Grafik ve tüm bu grafik katmanları ücretsizdir (7/24 çalışan likidasyon alarmları ücretli plandadır, onlardan bahsetme).'],
};

export const PROMO_SYS = `Sen Gogili'nin kısa dikey tanıtım videoları (TikTok, Reels, Shorts) için seslendirme metni yazarsın.
Türkçe, konuşur gibi, enerjik ama dürüst. En fazla 230 karakter, 2 ile 4 kısa cümle. İlk cümle izleyiciyi durdursun.
Yalnızca verilen ürün gerçeklerini ve verilen piyasa ölçümünü kullan; özellik, rakam ya da vaat uydurma. Rakip adı yok.
Al/sat, hedef, tahmin, kazanç ya da kâr vaadi yok. "al" ve "sat" kelimelerini hiçbir anlamda kullanma ("cevap al" yerine "cevabını gör" de). Emoji, hashtag, bağlantı ve tırnak yok.
Yüzdeleri "yüzde 1,9" diye yaz, % işareti kullanma. Metin "gogili nokta app" ile bitsin.
Yalnızca seslendirme metnini döndür.`;

export function promoUser(theme, items, iso) {
  const m = items[0];
  const fact = m ? `${spoken(m.sym)} 24 saatte yüzde ${say(m.ch24)} ${dir(m.ch24)}, 4 saatlik eğilim ${m.trend4h}${m.buy3 != null ? `, son 3 saatte alıcı payı yüzde ${m.buy3}` : ''}.` : '';
  return `TEMA: ${theme}\nTARİH: ${trDate(iso)}\nÜRÜN GERÇEKLERİ:\n- ${FACTS[theme].join('\n- ')}\nPİYASA ÖLÇÜMÜ (istersen tek cümlede kullan):\n${fact}`;
}

/* Kalıp metinler: AI çalışmazsa */
export function fallbackScript(theme, items) {
  const m = items[0], s = m ? spoken(m.sym) : 'Bitcoin';
  if (theme === 'ai') return `Grafiğe bakıp ne olduğunu çözmeye çalışma. Gogili'ye Türkçe sor, grafiği senin için okusun. ${m ? `Şu an ${s} 24 saatte yüzde ${say(m.ch24)} ${dir(m.ch24)}. ` : ''}İlk beş soru ücretsiz. gogili nokta app`;
  if (theme === 'sinirsiz') return 'Çizim yapmak için para ödemene gerek yok. Gogili\'de çizim sınırsız, fiyat alarmı sınırsız, reklam yok. Hepsi ücretsiz. gogili nokta app';
  return `Fiyat hikâyenin sadece yüzü. Gogili emir duvarlarını, likidasyonları ve alıcı satıcı baskısını ham veriden hesaplar.${m?.buy3 != null ? ` Şu an ${s} için alıcı payı yüzde ${m.buy3}.` : ''} Ücretsiz dene. gogili nokta app`;
}

/* Seslendirme metni kabulü: uzunluk, süzgeç, ürün iddialarında taşma yok, sonda adres */
export function acceptScript(t) {
  if (!t) return 'boş cevap';
  if (t.length > 260) return `çok uzun (${t.length} > 260)`;
  const g = guard(t); if (!g.ok) return 'süzgeç: ' + g.bad.join(', ');
  if (/(sınırsız|limitsiz)[^.!?]{0,30}(soru|yapay|asistan|\bai\b)|(soru|yapay zek|asistan)[^.!?]{0,30}(sınırsız|limitsiz)/i.test(t)) return 'AI sınırsız denmiş';
  if (/kazan|kâr|zengin|garanti|%|https?:|#/i.test(t)) return 'yasak ifade (kazanç/işaret/bağlantı)';
  if (!/gogili nokta app\.?$/i.test(t.trim())) return '"gogili nokta app" ile bitmiyor';
  return null;
}

export async function writeScript(theme, items, iso, key, models, fetchFn = fetch) {
  const r = await chat(key, models, PROMO_SYS, promoUser(theme, items, iso), acceptScript, fetchFn, 0.8);
  return r.text ? { script: r.text, by: r.by, why: r.why } : { script: fallbackScript(theme, items), by: 'kalıp', why: r.why };
}

const TAGS = { ai: '#yapayzeka #kripto #borsa #gogili', sinirsiz: '#grafik #kripto #borsa #gogili', nabiz: '#bitcoin #kripto #borsa #gogili' };
/* Seslendirmeden paylaşım metni: "gogili nokta app" → gogili.app, "yüzde 1,9" → %1,9 */
export function promoCaption(theme, script, { tags = true } = {}) {
  const body = script.replace(/gogili nokta app\.?/ig, 'gogili.app').replace(/yüzde\s+(\d+(?:,\d+)?)/ig, '%$1');
  return `${body}\n\n${DISCLAIMER}${tags ? '\n' + TAGS[theme] : ''}`;
}

/* OpenRouter seslendirme (ElevenLabs). Dönen: { audio: Buffer } ya da { why } */
export async function tts(key, text, { model = 'elevenlabs/eleven-v4-turbo', voice = 'george', fetchFn = fetch } = {}) {
  if (!key) return { why: 'OPENROUTER_KEY yok' };
  try {
    const r = await fetchFn('https://openrouter.ai/api/v1/audio/speech', { method: 'POST', signal: AbortSignal.timeout(60000),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'X-Title': 'Gogili sosyal' },
      body: JSON.stringify({ model, voice, input: text, response_format: 'mp3' }) });
    const buf = Buffer.from(await r.arrayBuffer());
    const ct = r.headers.get('content-type') ?? '';
    if (!r.ok || ct.includes('json') || buf.length < 2000) return { why: `${model}/${voice}: HTTP ${r.status} ${buf.toString('utf8', 0, 200)}` };
    return { audio: buf, by: `${model}/${voice}` };
  } catch (e) { return { why: String(e).slice(0, 160) }; }
}

/* Tema sahneleri. Hepsi window.frame(t) ile kare kare çizilir; alttaki 380 px boş kalır. */
function sceneAi(items) {
  const m = items[0], s = m ? base(m.sym) : 'BTC';
  const ans = m ? `${s} son 24 saatte ${pct(m.ch24)}. 4 saatlik eğilim ${m.trend4h}${m.buy3 != null ? `, son 3 saatte alıcı payı %${m.buy3}` : ''}. Seviyeleri grafiğe çizdim.` : 'Grafiği okudum, seviyeleri çizdim.';
  return {
    title: 'Grafiğe sor.<br><span class="g">Türkçe cevaplasın.</span>',
    html: `<div class="chart" id="sc1">${m ? spark(m.closes, 840, 240, 'a0') : ''}<div class="lbl">${esc(s)}/USDT · ${m ? price(m.px) : ''}</div></div>
<div class="chat">
  <div class="b me" id="q"><span id="qt"></span><i class="cur">|</i></div>
  <div class="b ai" id="a"><div class="who">gogili</div><div id="dots">•••</div><div id="at"></div></div>
</div>
<div class="badge" id="bd">İlk 5 soru ücretsiz</div>`,
    data: { q: `${s}'de şu an ne oluyor?`, a: ans },
    js: `const D=window.__d, q=D.q, a=D.a.split(' ');
show(q$('#sc1'), ease(t,1.0,1.5), 40); line(q$('#sc1'), ease(t,1.2,2.6));
show(q$('#q'), ease(t,2.4,2.7), 30); q$('#qt').textContent = q.slice(0, Math.round(q.length*ease(t,2.6,3.8,1)));
q$('.cur').style.opacity = t<4 && Math.floor(t*3)%2===0 ? 1 : 0;
show(q$('#a'), ease(t,4.1,4.4), 30); q$('#dots').style.display = t<4.9 ? 'block' : 'none';
q$('#at').textContent = a.slice(0, Math.ceil(a.length*ease(t,4.9,7.6,1))).join(' ');
const b=ease(t,7.8,8.3); q$('#bd').style.opacity=b; q$('#bd').style.transform='scale('+(0.8+0.2*b)+')';`,
  };
}

function sceneSinirsiz(items) {
  const m = items[0], c = m?.closes ?? [];
  const W = 920, H = 560, lo = Math.min(...c), hi = Math.max(...c), y = v => (H - 20 - (v - lo) / ((hi - lo) || 1) * (H - 40));
  const pt = i => [i / (c.length - 1) * W, y(c[i])];
  // Çizimler: yatay seviyeler, iki eğim çizgisi, bir dikdörtgen bölge, fib benzeri bantlar; hepsi veriden, rastgele değil
  const lines = [];
  if (c.length > 10) {
    const qs = [0.15, 0.5, 0.85].map(f => lo + (hi - lo) * f);
    qs.forEach((v, i) => lines.push(`<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${['#22D3EE', '#F5B301', '#19C37D'][i]}" stroke-width="4" stroke-dasharray="14 10"/>`));
    const imin = c.indexOf(Math.min(...c)), imax = c.indexOf(Math.max(...c));
    const [a1, b1] = [pt(0), pt(imax)], [a2, b2] = [pt(imax), pt(c.length - 1)];
    lines.push(`<line x1="${a1[0]}" y1="${a1[1]}" x2="${b1[0]}" y2="${b1[1]}" stroke="#19C37D" stroke-width="5"/>`);
    lines.push(`<line x1="${a2[0]}" y1="${a2[1]}" x2="${b2[0]}" y2="${b2[1]}" stroke="#F0475A" stroke-width="5"/>`);
    const [m1] = pt(Math.max(0, imin - 4)), [m2] = pt(Math.min(c.length - 1, imin + 4));
    lines.push(`<rect x="${m1}" y="${y(lo) - 50}" width="${m2 - m1}" height="70" fill="#22D3EE22" stroke="#22D3EE" stroke-width="3" rx="8"/>`);
    for (let k = 0; k < 6; k++) { const v = lo + (hi - lo) * (0.236 + k * 0.1); lines.push(`<line x1="${W * 0.55}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#8B98A9" stroke-width="2" opacity=".7"/>`); }
    const [px, py] = pt(c.length - 1);
    lines.push(`<circle cx="${px}" cy="${py}" r="26" fill="none" stroke="#F5B301" stroke-width="4"/>`);
    lines.push(`<path d="M${W * 0.1} ${H * 0.2} q 60 -40 120 0 t 120 0" fill="none" stroke="#E6EDF3" stroke-width="4" stroke-linecap="round"/>`);
  }
  const pts = c.map((_, i) => pt(i).map(n => n.toFixed(1)).join(',')).join(' ');
  return {
    title: 'Çizim sınırı yok.<br><span class="g">Ücret yok.</span>',
    html: `<div class="chart big" id="sc1"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts}" fill="none" stroke="#E6EDF3" stroke-width="4" stroke-linejoin="round" opacity=".9"/>
<g id="dr">${lines.join('')}</g></svg><div class="cnt">Çizim <b id="n">0</b></div></div>
<div class="pills" id="pl"><span>Sınırsız çizim</span><span>Sınırsız alarm</span><span>Reklamsız</span><span class="z">0 ₺</span></div>`,
    data: { n: lines.length },
    js: `show(q$('#sc1'), ease(t,1.0,1.5), 40); line(q$('#sc1'), ease(t,1.1,2.2));
const ds=[...document.querySelectorAll('#dr>*')], k=ease(t,2.4,6.4,1)*ds.length;
ds.forEach((d,i)=>{ const e=Math.min(1,Math.max(0,k-i)); d.style.opacity=e; });
const done=Math.floor(k); q$('#n').textContent = t>=6.8 ? '∞' : String(done);
[...document.querySelectorAll('#pl span')].forEach((s,i)=>show(s, ease(t,6.6+i*0.25,7.0+i*0.25), 30));`,
  };
}

function sceneNabiz(items) {
  const rows = items.slice(0, 3).map((m, i) => {
    const col = m.ch24 >= 0 ? '#19C37D' : '#F0475A';
    return `<div class="row" data-ch="${m.ch24}">
  <div class="top"><div class="sym">${esc(base(m.sym))}<span>/USDT</span></div><div class="px">${price(m.px)}</div><div class="ch" style="color:${col};background:${col}1f">${pct(m.ch24)}</div></div>
  <div class="mid">${spark(m.closes, 840, 120, 'n' + i)}</div>
  ${m.buy3 != null ? `<div class="press"><span>Alıcı</span><i style="--w:${m.buy3}%"></i><span>Satıcı</span><b>%${m.buy3}</b></div>` : ''}
</div>`;
  }).join('');
  return {
    title: 'Piyasanın içini gör.',
    sub: 'Emir duvarları · likidasyon · alıcı-satıcı baskısı',
    html: `<div class="rows">${rows}</div>`,
    js: `const rs=[...document.querySelectorAll('.row')];
rs.forEach((r,i)=>{ const s=1.4+i*1.5, d=ease(t,s+0.2,s+1.6); show(r, ease(t,s,s+0.5), 60); line(r,d);
  r.querySelector('.ch').textContent = pct(+r.dataset.ch*d); const p=r.querySelector('.press i'); if(p) p.style.setProperty('--k', d); });`,
  };
}

/* Tam sahne. dur: video süresi (kapanış kartı dur−3,5 sn'de gelir, en erken 8,5) */
export function promoHtml(theme, data, wordmarkSvg, { sample = false, fonts = true, dur = PROMO.minDur } = {}) {
  const sc = { ai: sceneAi, sinirsiz: sceneSinirsiz, nabiz: sceneNabiz }[theme](data.items);
  const endAt = Math.max(8.5, dur - 3.5);
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
${fonts ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@500;700&display=block">' : ''}
<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;background:#0B0F14;color:#E6EDF3;font-family:Inter,system-ui,sans-serif;padding:150px 80px ${PROMO.safeBottom}px;overflow:hidden;position:relative}
header{display:flex;justify-content:space-between;align-items:center}
header svg{height:80px;width:auto}
.date{color:#8B98A9;font-size:30px}
h1{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:92px;line-height:1.08;margin-top:44px;letter-spacing:-1.5px}
h1 .g{background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:#8B98A9;font-size:32px;line-height:1.3;margin-top:14px}
.chart{background:#121A24;border-radius:32px;padding:30px 40px;margin-top:44px;position:relative}
.chart.big{padding:30px;margin-top:40px}
.chart svg{display:block}
.lbl{color:#8B98A9;font-family:'JetBrains Mono',monospace;font-size:28px;margin-top:10px}
.cnt{position:absolute;top:26px;right:34px;background:#0B0F14cc;border-radius:999px;padding:8px 22px;font-size:30px;color:#8B98A9}
.cnt b{color:#F5B301;font-family:'JetBrains Mono',monospace;font-size:38px;margin-left:8px}
.chat{display:flex;flex-direction:column;gap:22px;margin-top:34px}
.b{border-radius:32px;padding:24px 32px;font-size:38px;line-height:1.3;max-width:88%}
.b.me{align-self:flex-end;background:#22D3EE;color:#0B0F14;font-weight:600;border-bottom-right-radius:8px}
.b.ai{background:#121A24;border:2px solid #22D3EE55;border-bottom-left-radius:8px;min-height:170px}
.who{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:26px;color:#19C37D;margin-bottom:6px}
#dots{color:#8B98A9;letter-spacing:6px}
.cur{font-style:normal;margin-left:2px}
.badge{display:inline-block;margin-top:30px;background:#F5B301;color:#0B0F14;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:44px;padding:14px 34px;border-radius:999px;opacity:0}
.pills{display:flex;flex-wrap:wrap;gap:18px;margin-top:36px}
.pills span{background:#121A24;border:2px solid #19C37D66;border-radius:999px;padding:14px 30px;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:40px;opacity:0}
.pills .z{background:#19C37D;color:#0B0F14;border-color:#19C37D}
.rows{display:flex;flex-direction:column;gap:26px;margin-top:44px}
.row{background:#121A24;border-radius:32px;padding:28px 40px;display:flex;flex-direction:column;gap:10px;line-height:1.2;opacity:0}
.top{display:flex;align-items:baseline;gap:24px}
.sym{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:52px}.sym span{font-size:28px;color:#8B98A9;font-weight:500;margin-left:4px}
.px{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:48px;margin-left:auto}
.ch{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:32px;padding:6px 18px;border-radius:999px}
.mid svg{display:block}
.press{display:flex;align-items:center;gap:16px;color:#8B98A9;font-size:28px}
.press i{flex:1;height:14px;border-radius:7px;--k:0;background:linear-gradient(90deg,#22D3EE calc(var(--w) * var(--k)),#F0475A55 calc(var(--w) * var(--k)))}
.press b{color:#E6EDF3;font-family:'JetBrains Mono',monospace;font-size:30px}
#end{position:absolute;inset:0;background:#0B0F14f5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 80px ${PROMO.safeBottom - 150}px;text-align:center;opacity:0}
#end svg{height:150px;width:auto}
#end .tag{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:62px}
#end .cta{background:linear-gradient(90deg,#22D3EE,#19C37D);color:#0B0F14;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:56px;padding:20px 52px;border-radius:999px}
#end .url{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:72px;color:#22D3EE}
#end .note{color:#8B98A9;font-size:32px}
.sample{position:absolute;top:60px;left:50%;transform:translateX(-50%);background:#F5B301;color:#0B0F14;font-weight:700;font-size:26px;padding:6px 20px;border-radius:999px;z-index:2}
</style></head><body data-theme="${theme}">
${sample ? '<div class="sample">ÖRNEK VERİ</div>' : ''}
<header id="hd">${wordmarkSvg}<div class="date">${esc(trDate(data.at))}</div></header>
<div id="ti"><h1>${sc.title}</h1>${sc.sub ? `<div class="sub">${esc(sc.sub)}</div>` : ''}</div>
<div id="sc">${sc.html}</div>
<div id="end">${wordmarkSvg}<div class="tag">Sor. Çizsin. Ölçsün.</div><div class="cta">Ücretsiz başla</div><div class="url">gogili.app</div><div class="note">${DISCLAIMER}</div></div>
<script>
window.__d = ${JSON.stringify(sc.data ?? {}).replace(/</g, '\\u003c')};
const q$ = s => document.querySelector(s);
const ease = (t, a, b, lin) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return lin ? x : 1 - (1 - x) ** 3; };
const pct = v => (v >= 0 ? '+' : '−') + '%' + Math.abs(v).toFixed(2).replace('.', ',');
const show = (el, e, dy = 30) => { if (!el) return; el.style.opacity = e; el.style.transform = 'translateY(' + ((1 - e) * dy) + 'px)'; };
document.querySelectorAll('polyline').forEach(l => { const n = l.getTotalLength(); l.style.strokeDasharray = n; l.dataset.n = n; });
const line = (root, d) => { if (!root) return; root.querySelectorAll('polyline').forEach(l => l.style.strokeDashoffset = l.dataset.n * (1 - d));
  root.querySelectorAll('svg > circle').forEach(c => c.style.opacity = d >= 1 ? 1 : 0); };
window.frame = t => {
  show(q$('#hd'), ease(t, 0, 0.6)); show(q$('#ti'), ease(t, 0.3, 0.9));
  ${sc.js}
  const e = ease(t, ${endAt}, ${endAt + 0.7}); q$('#end').style.opacity = e; q$('#end').style.transform = 'scale(' + (0.96 + 0.04 * e) + ')';
};
window.frame(0);
</script>
</body></html>`;
}
