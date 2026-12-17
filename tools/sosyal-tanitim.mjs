// Gogili günlük tanıtım videosu: tema seçimi, seslendirme metni (AI, yoksa kalıp), seslendirme (OpenRouter TTS), 1080×1920 sahne.
// Temalar sırayla döner: ai (Türkçe soru-cevap asistanı) · sinirsiz (ücretsiz, sınırsız çizim ve alarm) · nabiz (emir duvarları, likidasyon, baskı).
// Ürün iddiaları index.html'deki metinle aynı tutulur: AI için yeni üyeye "ilk ay Pro hediye" (hediye ayında günde 50 soru) vardır, sınırsız olan çizim ve alarmdır.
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
    'Yeni üye olan herkese ilk ay Pro hediyedir, kart istenmez; hediye ayında yapay zekâya günde 50 soru sorulur (soru sayısı sınırsız DEĞİL, bunu asla sınırsız diye anlatma).',
    'Gogili yatırım tavsiyesi vermez; ölçer ve açıklar.'],
  sinirsiz: [
    'Gogili\'de grafik, çizim ve fiyat alarmları ücretsiz ve sınırsızdır; bildirimle gelir.',
    'Reklam yoktur.',
    'Kurulum yok, kart yok; grafik ve çizim girişsiz çalışır. Alarmın telefona bildirim olarak gelmesi için ücretsiz giriş gerekir. Çizim için abonelik ya da ödeme gerekmez.'],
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

/* Sondaki adresi tek biçime getirir: "gogili.app" ya da eksikse "gogili nokta app" */
export const normScript = t => { const s = String(t ?? '').trim().replace(/\s*(gogili\s*(\.|nokta)\s*app)\.?\s*$/i, '').replace(/[\s.,;:]*$/, '');
  return s ? s + (/[!?]$/.test(s) ? ' ' : '. ') + 'gogili nokta app' : ''; };
export async function writeScript(theme, items, iso, key, models, fetchFn = fetch) {
  const r = await chat(key, models, PROMO_SYS, promoUser(theme, items, iso), t => acceptScript(normScript(t)), fetchFn, 0.8);
  return r.text ? { script: normScript(r.text), by: r.by, why: r.why } : { script: fallbackScript(theme, items), by: 'kalıp', why: r.why };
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
<div class="badge" id="bd">İlk ay Pro hediye</div>`,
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

/* ---------- Reklam kurgusu: uygulamanın gerçek ekran kareleri (tools/sosyal-cekim.mjs) hızlı geçişlerle ----------
   Kareler 1170×2532 (390×844, 3x); videoda 1080 genişliğe oturur (2337 yükseklik), odak noktasına yakınlaşıp kayar.
   f: odak (kare içinde oran), z: yakınlık (1 = genişliğe otur), cap: alt yazı (TikTok alanının hemen üstünde). */
export const HOOK = { ai: ['Grafiğe', 'Türkçe', 'sor.'], sinirsiz: ['Sınırsız', 'çizim.', '0 ₺'], nabiz: ['Mumun', 'arkasını', 'gör.'] };
export const PLAN = {
  ai: [
    { id: 'grafik', w: 1.1, z: [1.0, 1.12], f: [[0.5, 0.3], [0.55, 0.3]], cap: 'Grafiği aç' },
    { id: 'yaz35', w: 0.45, z: [1.7, 1.75], f: [[0.5, 0.86], [0.5, 0.86]], cap: 'Türkçe sor' },
    { id: 'yaz70', w: 0.45, z: [1.75, 1.8], f: [[0.5, 0.86], [0.5, 0.86]], cap: 'Türkçe sor' },
    { id: 'yaz100', w: 0.6, z: [1.8, 1.85], f: [[0.5, 0.86], [0.5, 0.86]], cap: 'Türkçe sor' },
    { id: 'bekle', w: 0.8, z: [1.3, 1.35], f: [[0.5, 0.78], [0.5, 0.78]], cap: 'Gogili grafiği okur' },
    { id: 'cevap', w: 2.2, z: [1.0, 1.06], f: [[0.5, 0.5], [0.5, 0.58]], cap: 'Türkçe cevaplar' },
    { id: 'cizim', w: 2.4, z: [1.05, 1.3], f: [[0.4, 0.3], [0.35, 0.33]], cap: 'Ve grafiğe çizer', badge: 'İlk ay Pro hediye' },
  ],
  sinirsiz: [
    { id: 'grafik', w: 0.9, z: [1.0, 1.1], f: [[0.5, 0.3], [0.5, 0.3]], cap: 'Grafiği aç', n: 0 },
    { id: 'ciz2', w: 0.8, z: [1.1, 1.15], f: [[0.5, 0.33], [0.5, 0.33]], cap: 'Çiz', n: 2 },
    { id: 'ciz4', w: 0.8, z: [1.15, 1.2], f: [[0.45, 0.35], [0.45, 0.35]], cap: 'Çiz', n: 4 },
    { id: 'ciz7', w: 2.0, z: [1.2, 1.35], f: [[0.45, 0.35], [0.4, 0.33]], cap: 'Ne kadar istersen çiz', n: 7, inf: true },
    { id: 'alarm', w: 2.4, z: [1.0, 1.05], f: [[0.5, 0.6], [0.5, 0.66]], cap: 'Alarm da sınırsız', pills: ['Sınırsız çizim', 'Sınırsız alarm', 'Reklamsız', '0 ₺'] },
  ],
  nabiz: [
    { id: 'katman', w: 2.2, z: [1.3, 1.5], f: [[0.4, 0.3], [0.45, 0.33]], cap: 'Bekleyen emir duvarları' },
    { id: 'katman', w: 1.8, z: [1.5, 1.6], f: [[0.45, 0.74], [0.45, 0.76]], cap: 'Alıcı-satıcı baskısı' },
    { id: 'katman2', w: 2.0, z: [1.2, 1.45], f: [[0.55, 0.5], [0.6, 0.55]], cap: 'Likidasyonlar' },
    { id: 'katman2', w: 1.4, z: [1.0, 1.05], f: [[0.5, 0.5], [0.5, 0.5]], cap: 'Hepsi ham veriden, ücretsiz' },
  ],
};
const HOOK_T = 1.5, END_T = 3.2;

/* Zaman çizelgesi: kancadan sonra kareler ağırlıklarına göre, sonda kapanış kartı */
export function adTimeline(theme, dur, start = HOOK_T) {
  const plan = PLAN[theme], tot = plan.reduce((a, s) => a + s.w, 0), span = Math.max(4, dur - start - END_T);
  let t = start;
  return plan.map(s => { const d = span * s.w / tot, o = { ...s, t0: t, t1: t + d }; t += d; return o; });
}

/* shots: { id: göreli adres } (sahne sayfasıyla aynı sunucudan) */
/* intro: { html, css, js, until } verilirse kanca kartı yerine o gösterilir (hikâye girişi, tools/sosyal-hikaye.mjs), kareler until'de başlar */
export function adHtml(theme, shots, data, wordmarkSvg, { sample = false, fonts = true, dur = PROMO.minDur, intro = null } = {}) {
  const tl = adTimeline(theme, dur, intro ? intro.until : HOOK_T), endAt = dur - END_T, H = Math.round(1080 * 2532 / 1170);
  const imgs = [...new Set(tl.map(s => s.id))].map(id => `<img id="im-${id}" src="${esc(shots[id])}" alt="">`).join('');
  const pills = tl.find(s => s.pills)?.pills ?? [];
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
${fonts ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700;800&family=Inter:wght@400;600&display=block">' : ''}
<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;background:#0B0F14;color:#E6EDF3;font-family:Inter,system-ui,sans-serif;overflow:hidden;position:relative}
#stage{position:absolute;inset:0;overflow:hidden}
#stage img{position:absolute;left:0;top:0;width:1080px;height:${H}px;transform-origin:0 0;opacity:0;will-change:transform}
#shade{position:absolute;left:0;right:0;bottom:0;height:900px;background:linear-gradient(transparent,#0B0F14ee 55%,#0B0F14)}
#topshade{position:absolute;left:0;right:0;top:0;height:220px;background:linear-gradient(#0B0F14cc,transparent)}
#flash{position:absolute;inset:0;background:#E6EDF3;opacity:0}
#cap{position:absolute;left:60px;right:60px;top:1330px;text-align:center;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:84px;line-height:1.05;letter-spacing:-1.5px;text-shadow:0 6px 30px #000a}
#cap .g{background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;background-clip:text;color:transparent}
#badge{position:absolute;left:50%;top:1200px;transform:translateX(-50%);background:#F5B301;color:#0B0F14;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:50px;padding:14px 40px;border-radius:999px;opacity:0;white-space:nowrap}
#cnt{position:absolute;right:50px;top:240px;background:#0B0F14dd;border:3px solid #F5B301;border-radius:28px;padding:14px 30px;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:40px;color:#8B98A9;opacity:0}
#cnt b{color:#F5B301;font-size:64px;margin-left:12px;font-family:Outfit,Inter,sans-serif}
#pills{position:absolute;left:60px;right:60px;top:1150px;display:flex;flex-wrap:wrap;justify-content:center;gap:16px}
#pills span{background:#121A24;border:3px solid #19C37D;border-radius:999px;padding:12px 28px;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:42px;opacity:0}
#pills span:last-child{background:#19C37D;color:#0B0F14}
#hook{position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,#122033,#0B0F14 70%);display:flex;flex-direction:column;justify-content:center;padding:0 90px 300px}
#hook div{font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:170px;line-height:1;letter-spacing:-4px;opacity:0}
#hook div:last-child{background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;background-clip:text;color:transparent}
#hook svg{height:84px;width:auto;margin-bottom:60px;opacity:0}
#end{position:absolute;inset:0;background:radial-gradient(circle at 50% 38%,#122033,#0B0F14 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 80px 230px;text-align:center;opacity:0}
#end svg{height:150px;width:auto}
#end .tag{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:62px}
#end .cta{background:linear-gradient(90deg,#22D3EE,#19C37D);color:#0B0F14;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:60px;padding:22px 56px;border-radius:999px}
#end .url{font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:76px;color:#22D3EE}
#end .note{color:#8B98A9;font-size:32px}
.sample{position:absolute;top:60px;left:50%;transform:translateX(-50%);background:#F5B301;color:#0B0F14;font-weight:700;font-size:26px;padding:6px 20px;border-radius:999px;z-index:5}
${intro ? intro.css : ''}
</style></head><body data-theme="${theme}"${intro ? ' data-intro="1"' : ''}>
<div id="stage">${imgs}</div><div id="topshade"></div><div id="shade"></div>
<div id="pills">${pills.map(p => `<span>${esc(p)}</span>`).join('')}</div>
<div id="badge"></div><div id="cnt">Çizim<b id="cn">0</b></div><div id="cap"></div><div id="flash"></div>
${intro ? intro.html : `<div id="hook">${wordmarkSvg}${HOOK[theme].map(w => `<div>${esc(w)}</div>`).join('')}</div>`}
<div id="end">${wordmarkSvg}<div class="tag">Sor. Çizsin. Ölçsün.</div><div class="cta">Ücretsiz başla</div><div class="url">gogili.app</div><div class="note">${DISCLAIMER}</div></div>
${sample ? '<div class="sample">ÖRNEK VERİ</div>' : ''}
<script>
const TL = ${JSON.stringify(tl).replace(/</g, '\\u003c')}, H = ${H}, END = ${endAt}, HOOK_T = ${intro ? intro.until : HOOK_T};
const q$ = s => document.querySelector(s), cl = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (t, a, b) => { const x = cl((t - a) / (b - a), 0, 1); return 1 - (1 - x) ** 3; };
const io = (t, a, b) => { const x = cl((t - a) / (b - a), 0, 1); return x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2; };
const lerp = (a, b, k) => a + (b - a) * k;
function place(img, z, fx, fy, enter) {
  const w = 1080 * z, h = H * z;
  let tx = cl(540 - fx * w, 1080 - w, 0), ty = cl(800 - fy * h, Math.min(0, 1250 - h), 0);   // alt kenar boşalabilir (koyu zemin, gölge)
  ty += (1 - enter) * 140;
  img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + (z * (1 + (1 - enter) * .06)) + ')';
}
${intro ? intro.js : ''}
window.frame = t => {
  const hook = q$('#hook') || q$('#intro');
  hook.style.opacity = 1 - ease(t, HOOK_T - .25, HOOK_T);
  if (window.introFrame) window.introFrame(t);
  else { q$('#hook svg').style.opacity = ease(t, 0, .3);
  [...hook.querySelectorAll('div')].forEach((d, i) => { const e = ease(t, .15 + i * .3, .45 + i * .3);
    d.style.opacity = e; d.style.transform = 'translateY(' + (1 - e) * 60 + 'px) scale(' + (0.9 + .1 * e) + ')'; }); }
  document.querySelectorAll('#stage img').forEach(im => im.style.opacity = 0);
  const i = TL.findIndex(s => t >= s.t0 && t < s.t1), s = TL[i] ?? (t >= TL.at(-1).t1 ? TL.at(-1) : null);
  if (s) {
    const im = q$('#im-' + s.id), k = io(t, s.t0, s.t1), enter = ease(t, s.t0, s.t0 + .22);
    im.style.opacity = 1;
    place(im, lerp(s.z[0], s.z[1], k), lerp(s.f[0][0], s.f[1][0], k), lerp(s.f[0][1], s.f[1][1], k), i > 0 && TL[i - 1].id === s.id ? 1 : enter);
    q$('#flash').style.opacity = i > 0 && TL[i - 1].id !== s.id ? .35 * (1 - ease(t, s.t0, s.t0 + .12)) : 0;
    const cap = q$('#cap'), ce = s.cap === (TL[i - 1] || {}).cap ? 1 : ease(t, s.t0 + .05, s.t0 + .3);
    if (cap.dataset.v !== s.cap) { cap.dataset.v = s.cap; const w = s.cap.split(' '); cap.innerHTML = w.slice(0, -1).join(' ') + (w.length > 1 ? ' ' : '') + '<span class="g">' + w.at(-1) + '</span>'; }
    cap.style.opacity = ce; cap.style.transform = 'translateY(' + (1 - ce) * 40 + 'px)';
    const b = q$('#badge'); if (s.badge) { b.textContent = s.badge; const e = ease(t, lerp(s.t0, s.t1, .45), lerp(s.t0, s.t1, .45) + .3); b.style.opacity = e; b.style.transform = 'translateX(-50%) scale(' + (.7 + .3 * e) + ')'; } else b.style.opacity = 0;
    const c = q$('#cnt'); if (s.n != null) { c.style.opacity = ease(t, s.t0, s.t0 + .2); q$('#cn').textContent = s.inf && t > lerp(s.t0, s.t1, .55) ? '∞' : s.n; } else c.style.opacity = 0;
    [...document.querySelectorAll('#pills span')].forEach((p, j) => { if (!s.pills) { p.style.opacity = 0; return; } const e = ease(t, s.t0 + .3 + j * .25, s.t0 + .6 + j * .25); p.style.opacity = e; p.style.transform = 'translateY(' + (1 - e) * 30 + 'px)'; });
  }
  const e = ease(t, END, END + .45); const end = q$('#end'); end.style.opacity = e; end.style.transform = 'scale(' + (1.04 - .04 * e) + ')';
};
window.frame(0);
</script>
</body></html>`;
}

/* Telifsiz arka plan müziği: ffmpeg ifadeleriyle üretilir (120 BPM, Am–F–C–G; davul, bas, pad, arp). Dosya ya da lisans yok. */
export function musicExpr() {
  const B = 0.5, bar = 'mod(t,8)';
  const pick = (a, b, c, d) => `if(lt(${bar},2),${a},if(lt(${bar},4),${b},if(lt(${bar},6),${c},${d})))`;
  const kick = `0.9*sin(2*PI*(45*mod(t,${B})+2*(1-exp(-30*mod(t,${B})))))*exp(-9*mod(t,${B}))`;
  const hat = `0.18*(random(0)*2-1)*exp(-70*mod(t+0.25,${B}))+0.22*(random(1)*2-1)*exp(-25*mod(t+1,2))*gte(t,1)`;
  const bf = pick(55, 43.65, 65.41, 49), benv = '(1-exp(-200*mod(t,0.25)))*exp(-5*mod(t,0.25))';
  const bass = `0.38*${benv}*(sin(2*PI*${bf}*t)+0.5*sin(4*PI*${bf}*t)+0.25*sin(6*PI*${bf}*t))`;
  const ch = [pick(220, 174.61, 261.63, 196), pick(261.63, 220, 329.63, 246.94), pick(329.63, 261.63, 392, 293.66)];
  const pad = `0.06*(0.6+0.4*sin(2*PI*t*2))*min(1,mod(t,2)*4)*(${ch.map(f => `sin(2*PI*${f}*t)+0.3*sin(2*PI*${f}*2.003*t)`).join('+')})`;
  const arp = `0.05*exp(-10*mod(t,0.25))*sin(2*PI*if(lt(mod(t,0.5),0.25),${ch[0]}*2,${ch[2]}*2)*t)*gte(t,4)`;
  return { kick, hat, tone: `${bass}+${pad}+${arp}` };
}

/* Ses izi için ffmpeg argümanları: müzik + (varsa) seslendirme; seslendirme konuşurken müzik kısılır */
export function audioArgs(dur, voice, out, { voiceAt = PROMO.voiceAt, music = 0.45 } = {}) {
  const m = musicExpr(), src = e => ['-f', 'lavfi', '-i', `aevalsrc='${e}':s=44100:d=${dur}`];
  const mus = `[1]highpass=f=6000[h];[2]lowpass=f=2500[tn];[0][h][tn]amix=inputs=3:normalize=0,acompressor=threshold=0.3:ratio=3,volume=${music},afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, dur - 1.5)}:d=1.5,aformat=sample_rates=44100:channel_layouts=stereo`;
  const fc = voice
    ? `${mus}[m];[3]adelay=${Math.round(voiceAt * 1000)}:all=1,apad,atrim=0:${dur},aformat=sample_rates=44100:channel_layouts=stereo,asplit[v1][v2];[m][v1]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[md];[md][v2]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]`
    : `${mus}[o]`;
  return ['-y', '-loglevel', 'error', ...src(m.kick), ...src(m.hat), ...src(m.tone), ...(voice ? ['-i', voice] : []), '-filter_complex', fc, '-map', '[o]', '-t', String(dur), out];
}
