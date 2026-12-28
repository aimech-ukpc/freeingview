// "Yakın plan" kısa video üretici (24 Aralık, Utku seçti: "Gece 3").
// İlk karede olay başlar: kameraya yakın yorgun bir yüz fısıldar, arkadaki ekranda çizgiler çoğalır.
// Sonra grafiğe tek cümle yazılır, yapay zekâ karmaşayı silip tek temiz çizgi çizer. Hedef 15-18 sn, sondaki Gogili ekranı ~1,5 sn.
// Elle: sosyal.yml mod=ab, hikaye=<bölüm> (sosyal-ab.mjs bu dosyaya devreder). SEND=1 ve SADECE_OZEL=1 ise yalnız özel sohbete gider.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { audioArgs, PROMO, tts } from './sosyal-tanitim.mjs';
import { DISCLAIMER } from './sosyal-lib.mjs';

export const YAKIN = {
  gece3: {
    lines: [
      ['Saat üç. On dördüncü çizgiyi çiziyorum.', 'Saat 3. <b>On dördüncü</b> çizgi.', 'fisilti'],
      ['Hangisi doğruydu, artık bilmiyorum.', 'Hangisi doğruydu? <b>Bilmiyorum.</b>', 'fisilti'],
      ['Grafiğe tek cümle yazdım: trendi çiz.', '<b>Tek cümle</b> yazdım.'],
      ['Yapay zekâ tek çizgi çizdi.', 'Yapay zekâ <b>tek çizgi</b> çizdi.'],
      ['Ben de uyudum.', 'Ben de <b>uyudum.</b>'],
      ['Yarın gece iki. Takip et.', '']],
    gece: 1, sonraki: 'RSI formülü',
    yaz: 'Trendi çiz', toast: 'Trend çizildi',
    tt: 'Gece 3\'te grafiğe 14 çizgi çizen tek ben miyim?', ask: 'Sen kaçıncı çizgidesin? Yorumlara yaz.',
    tags: '#keşfet #keşfetteyiz #fyp #viral #kripto' },
  // 25 Ara, bölüm 2: deneme değişkeni giriş = eylem (ilk karede kupa devriliyor); ekran = elle yazılan RSI kodu
  gece3b: {
    lines: [
      ['Beşinci kahve de devrildi. Hâlâ RSI yazıyorum.', '5. kahve. Hâlâ <b>RSI formülü.</b>', 'fisilti'],
      ['Satır dokuzda hata. Hangi parantez?', 'Hata: <b>satır 9.</b> Hangi parantez?', 'fisilti'],
      ['Grafiğe tek cümle yazdım: RSI ekle.', '<b>Tek cümle</b> yazdım.'],
      ['Yapay zekâ çizdi. Kod yok.', 'Yapay zekâ çizdi. <b>Kod yok.</b>'],
      ['Ben de uyudum.', 'Ben de <b>uyudum.</b>'],
      ['Yarın gece üç. Takip et.', '']],
    gece: 2, sonraki: 'Fiyat alarmı', ekran: 'kod', acilis: 'kupa', sayac: 'hata', kupa: 'x5',
    yaz: "RSI ekle, 70 ve 30'u göster", toast: 'RSI eklendi',
    tt: 'RSI formülünü gece 3\'te elle yazan tek ben miyim?', ask: 'Sen kaçıncı kahvede pes ettin? Yorumlara yaz.',
    tags: '#keşfet #keşfetteyiz #fyp #viral #trend' },
  // 26 Ara, bölüm 3: deneme değişkeni giriş = önce sonuç (ilk karede uyuyan yüz + alarm bildirimi, sonra "3 saat önce"); ekran = fiyat alarmı
  gece3c: {
    lines: [
      ['Dün gece deliksiz uyudum.', 'Dün gece <b>deliksiz</b> uyudum.', 'fisilti'],
      ['Üç saat önce: on dördüncü yenileme.', '3 saat önce: <b>14. yenileme.</b>', 'fisilti'],
      ['Grafiğe yazdım: dört bine gelince haber ver.', '<b>Tek cümle</b> yazdım.'],
      ['Yapay zekâ seviyeyi çizdi, alarmı kurdu.', 'Yapay zekâ <b>alarmı kurdu.</b>'],
      ['Ben de uyudum.', 'Ben de <b>uyudum.</b>'],
      ['Yarın gece dört. Takip et.', '']],
    gece: 3, sonraki: 'Hacim patlaması', ekran: 'alarm', acilis: 'once', sayac: 'yenile', sayacBas: 2, sembol: 'ETH/USDT · 4s',
    yaz: "ETH 4.000'e gelince haber ver", toast: 'Alarm kuruldu: 4.000', notif: 'ETH 4.000 seviyesine geldi',
    tt: 'Fiyatı gece 3\'te 14 kez yenileyen tek ben miyim?', ask: 'Sen gece kaç kez fiyata bakıyorsun? Yorumlara yaz.',
    tags: '#keşfet #keşfetteyiz #fyp #viral #kripto' },
  // 28 Ara, bölüm 5: deneme değişkeni giriş = ekran kaydı görünümü (REC, monitöre yakın), ekran = yatay piyasada destek ve direnç
  gece3e: {
    lines: [
      ['Ekran kaydı, saat üç. Hangisi destek?', '<b>Hangisi</b> destek?', 'fisilti'],
      ['On dört çizgi çektim, hiçbiri tutmadı.', 'On dört çizgi, <b>hiçbiri</b> tutmadı.', 'fisilti'],
      ['Grafiğe yazdım: destek ve direnci çiz.', '<b>Tek cümle</b> yazdım.'],
      ['Yapay zekâ iki çizgi çizdi.', 'Yapay zekâ <b>iki çizgi</b> çizdi.'],
      ['Ben de uyudum.', 'Ben de <b>uyudum.</b>'],
      ['Yarın gece altı. Takip et.', '']],
    gece: 5, sonraki: 'EMA kesişimi', ekran: 'seviye', acilis: 'rec', yatay: true, sayacBas: 2, sembol: 'SOL/USDT · 1s',
    yaz: 'Destek ve direnci çiz', toast: 'Destek ve direnç çizildi',
    tt: 'Gece 3 ekran kaydı: 14 çizgi, hiçbiri tutmadı.', ask: 'Sen kaç çizgide pes ettin? Yorumlara yaz.',
    tags: '#keşfet #keşfetteyiz #fyp #viral #kripto' },
  // 27 Ara, bölüm 4: deneme değişkeni giriş = ekranda şok rakam (ilk karede dev "247"); ekran = hacim çubukları
  gece3d: {
    lines: [
      ['İki yüz kırk yedi mum saydım.', '<b>247</b> mum saydım.', 'fisilti'],
      ['Hacim patlaması hangisiydi? Bilmiyorum.', 'Hacim patlaması <b>hangisi?</b>', 'fisilti'],
      ['Grafiğe yazdım: hacim patlamalarını işaretle.', '<b>Tek cümle</b> yazdım.'],
      ['Yapay zekâ üçünü işaretledi.', 'Yapay zekâ <b>üçünü</b> işaretledi.'],
      ['Ben de uyudum.', 'Ben de <b>uyudum.</b>'],
      ['Yarın gece beş. Takip et.', '']],
    gece: 4, sonraki: 'Destek ve direnç', ekran: 'hacim', acilis: 'rakam', sayac: 'mum', sayacBas: 246, sembol: 'BTC/USDT · 1s',
    yaz: 'Hacim patlamalarını işaretle', toast: '3 hacim patlaması',
    tt: 'Gece 3\'te 247 mum sayan tek ben miyim?', ask: 'Sen en son kaç mum saydın? Yorumlara yaz.',
    tags: '#keşfet #keşfetteyiz #fyp #viral #kripto' },
  // 27 Ara, Utku: "Kısa kalıba geçir" → 28 Aralık fitil dersi kısa kalıpta (~17 sn). Olay ilk karede: uzun fitil parlıyor.
  dfitil: {
    lines: [
      ['Bu uzun fitil ne anlatıyor?', 'Bu <b>uzun fitil</b> ne anlatıyor?', 'fisilti'],
      ['Fiyat indi, geri döndü.', 'Fiyat <b>indi</b>, geri <b>döndü.</b>', 'fisilti'],
      ['Grafiğe yazdım: fitilin ucuna çizgi çek.', '<b>Tek cümle</b> yazdım.'],
      ['Yapay zekâ seviyeyi çizdi.', 'Yapay zekâ <b>seviyeyi</b> çizdi.'],
      ['Uzun fitil: dönülen yer.', 'Uzun fitil: <b>dönülen yer.</b>'],
      ['Yarın yeni video. Takip et.', '']],
    ders: true, fitil: 10, temiz: true, uyku: false, son1: 'Grafik dersi', son2: 'Her gün yeni bir video',
    yaz: 'Fitilin ucuna çizgi çek', toast: 'Seviye çizildi',
    tt: 'Bu uzun fitil ne anlatıyor? Kısa grafik dersi', ask: 'Sıradaki derste ne anlatalım? Yorumlara yaz.',
    tags: '#keşfet #keşfetteyiz #fyp #viral #kripto' },
  // 25 Ara, kısa ders denemesi (Utku: "Bu dersleri bi deneyelim"): trend çizgisi dersi Gece 3 tarzında, ~17 sn
  dtrend: {
    lines: [
      ['Saat üç. Trend çizgisi nereden çizilir?', 'Trend çizgisi <b>nereden</b> çizilir?', 'fisilti'],
      ['Yükselen trend diplerden çizilir.', 'Yükselen trend <b>diplerden</b> çizilir.', 'fisilti'],
      ['Grafiğe yazdım: dipleri birleştir.', '<b>Tek cümle</b> yazdım.'],
      ['Yapay zekâ dipleri birleştirdi.', 'Yapay zekâ <b>dipleri</b> buldu.'],
      ['Kural basit: dipten dibe.', 'Kural: <b>dipten dibe.</b>'],
      ['Yarın yeni ders. Takip et.', '']],
    ders: true, dipler: true, uyku: false, son1: 'Grafik dersi', son2: 'Her gün yeni bir video',
    yaz: 'Dipleri birleştir', toast: 'Trend çizildi',
    tt: 'Trend çizgisi nereden çizilir? 17 saniyede grafik dersi', ask: 'Sıradaki derste ne anlatalım? Yorumlara yaz.',
    tags: '#keşfet #keşfetteyiz #fyp #viral #kripto' },
};

const env = (k, d = '') => process.env[k] || d;
if (import.meta.url === `file://${process.argv[1]}`) await main();

export async function main() {
const OUT = env('OUT', 'sosyal-cikti'), root = new URL('..', import.meta.url), BOLUM = env('BOLUM', 'gece3'), EP = YAKIN[BOLUM];
if (!EP) throw new Error('Bilinmeyen yakın plan bölümü: ' + BOLUM);
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
await mkdir(OUT, { recursive: true });
const sec = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

// 1) Seslendirme. Fısıltı satırlarında "[whispers]" etiketi denenir; etiket sesli okunursa (belirgin uzama) etiketsiz sürüm kullanılır.
const LINES = EP.lines.map(([say, show, kind], i) => ({ id: 'l' + (i + 1), say, show, kind }));
const KEY = env('OPENROUTER_KEY'), model = env('TTS_MODEL', 'elevenlabs/eleven-v4-turbo'), voice = env('TTS_VOICE', 'george');
const say = async (text, f) => { let v = await tts(KEY, text, { model, voice }); if (!v.audio) v = await tts(KEY, text, { model, voice });
  if (!v.audio) throw new Error('Seslendirme üretilemedi: ' + v.why); await writeFile(f, v.audio); return sec(f); };
const PAD = { l2: 0.1, l4: 0.2, l5: 0.15 };
let t = 0.05;
for (const L of LINES) {
  L.f = `${OUT}/${L.id}.mp3`;
  if (L.kind === 'fisilti') {
    const d0 = await say(L.say, `${OUT}/${L.id}-duz.mp3`), d1 = await say('[whispers] ' + L.say, L.f);
    if (d1 > d0 + 0.45) { await writeFile(L.f, await readFile(`${OUT}/${L.id}-duz.mp3`)); L.d = d0; console.log(`${L.id}: fısıltı etiketi okunmuş görünüyor (${d1.toFixed(2)} > ${d0.toFixed(2)} sn), düz ses kullanıldı`); }
    else { L.d = d1; console.log(`${L.id}: fısıltı sesi kullanıldı (${d1.toFixed(2)} sn, düz ${d0.toFixed(2)} sn)`); }
  } else L.d = await say(L.say, L.f);
  L.at = t; t += L.d + 0.12 + (PAD[L.id] ?? 0);
}
const last = LINES.at(-1), DUR = +(last.at + last.d + 0.45).toFixed(2), FR = Math.ceil(DUR * PROMO.fps);
const T = Object.fromEntries(LINES.map(L => [L.id, { at: +L.at.toFixed(2), d: +L.d.toFixed(2) }]));
console.log(`Yakın plan: ${BOLUM} · zaman çizelgesi:`, JSON.stringify(T), 'süre', DUR);

// ses izi: seslendirme (fısıltılar biraz öne) + kısık müzik + efektler
const S = k => T[k].at, E = k => T[k].at + T[k].d, bt = (a, b) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`;
const music = `${OUT}/muzik.wav`, voiceWav = `${OUT}/ses.wav`, sfx = `${OUT}/efekt.wav`, audio = `${OUT}/ses-izi.wav`;
execFileSync('ffmpeg', audioArgs(Math.ceil(DUR), null, music, { music: 0.1 }));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...LINES.flatMap(L => ['-i', L.f]), '-filter_complex',
  LINES.map((L, i) => `[${i}]${L.kind === 'fisilti' ? 'volume=1.35,' : ''}adelay=${Math.round(L.at * 1000)}:all=1[a${i}]`).join(';') + ';' + LINES.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${LINES.length}:normalize=0,apad,atrim=0:${DUR}`, '-ac', '2', '-ar', '44100', voiceWav]);
// yeni çizgilerin başladığı anlar: 5'i ilk cümlede (sayaç 9'dan 14'e), 7'si ikinci cümlede
const MESS = EP.acilis === 'once' ? [...Array(12)].map((_, i) => S('l2') + .1 + i * (T.l2.d - .3) / 11) : [...[0, .15, .35, .6, .85].map(x => x * T.l1.d * .94), ...[0, 1, 2, 3, 4, 5, 6].map(i => S('l2') + i * (T.l2.d - .2) / 6)];
const tq = S('l3') + T.l3.d * .45, tq1 = E('l3') - .05, tx = S('l4') + .15, tline = S('l4') + T.l4.d * .35;
const scribble = a => `0.10*(2*random(2)-1)*${bt(a, a + .3)}*(0.5+0.5*sin(2*PI*23*t))`;
const tick = `0.10*sin(2*PI*2200*t)*lt(mod(t,1),0.012)*${bt(0, S('l3'))}`;
const typing = `0.16*(2*random(1)-1)*${bt(tq, tq1)}*lt(mod(t,0.085),0.012)`;
const whoosh = a => `0.25*(2*random(0)-1)*${bt(a, a + .4)}*sin(PI*(t-${a.toFixed(2)})/0.4)`;
const ding = a => `0.3*(sin(2*PI*1318*t)+0.6*sin(2*PI*1760*t))*${bt(a, a + 1)}*exp(-4.5*(t-${a.toFixed(2)}))`;
const crash = `0.5*(2*random(3)-1)*${bt(0.38, 0.9)}*exp(-7*(t-0.38))+0.4*sin(2*PI*90*t)*${bt(0.38, 0.7)}*exp(-12*(t-0.38))`;
const SFX = [tick, ...(EP.acilis === 'kupa' ? [crash] : []), ...(EP.acilis === 'rakam' ? [`0.22*sin(2*PI*1800*t)*lt(mod(t,0.05),0.008)*${bt(0, 0.8)}`, ding(0.85)] : []), ...(EP.acilis === 'once' ? [ding(0.85), whoosh(S('l2') - .25)] : []), ...MESS.slice(5).map(scribble), typing, whoosh(tx - .05), ding(tline + .45), ding(S('l6') + .1)].join('+');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `aevalsrc='${SFX}':s=44100:d=${DUR}`, '-ac', '2', sfx]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', music, '-i', voiceWav, '-i', sfx, '-filter_complex', '[0][1][2]amix=inputs=3:normalize=0,alimiter=limit=0.95,atrim=0:' + DUR, '-ac', '2', audio]);

// 2) Çizim
const SKIN = '#E8B98F', INK = '#1B2430';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const CH = { x0: 130, x1: 950, y0: 420, y1: 860 };
const cy = EP.yatay ? i => 655 + 100 * Math.sin(i * 0.95) : i => 800 - i * 19 + 34 * Math.sin(i * 1.7);
const lowY = i => { const o = cy(i), c = cy(i + 1) + (i % 3 === 1 ? 22 : -10); return Math.min(o, c) + Math.max(10, Math.abs(c - o)) + 16; };
const LOWS = [...Array(16)].map((_, i) => [CH.x0 + 20 + i * 51, lowY(i)]);
const DIP = (() => { if (!EP.dipler) return null;  // en uzun alt zarf kenarı, tüm fitillerin altında kalan çizgi
  let best = null; for (let a = 0; a < 16; a++) for (let b = a + 3; b < 16; b++) { const [x1, y1] = LOWS[a], [x2, y2] = LOWS[b], m = (y2 - y1) / (x2 - x1);
    if (LOWS.every(([x, y]) => y <= y1 + m * (x - x1) + 0.5) && (!best || b - a > best.b - best.a)) best = { a, b, m, x1, y1 }; }
  const f = x => best.y1 + best.m * (x - best.x1), on0 = LOWS.filter(([x, y]) => f(x) - y < 7), on = on0.length > 3 ? [on0[0], on0[Math.floor(on0.length / 2)], on0.at(-1)] : on0;
  return { d: `M150 ${f(150).toFixed(0)} L955 ${f(955).toFixed(0)}`, on }; })();
const FI = EP.fitil ?? -1, FIT = (() => { if (FI < 0) return null; const o = cy(FI), c = cy(FI + 1) + (FI % 3 === 1 ? 22 : -10), top = Math.min(o, c), h = Math.max(10, Math.abs(c - o));
  return { x: CH.x0 + 20 + FI * 51, y: Math.min(845, top + h + 16 + 170) }; })();
const candles = [...Array(16)].map((_, i) => { const x = CH.x0 + 20 + i * 51, o = cy(i), c = cy(i + 1) + (i % 3 === 1 ? 22 : -10), up = c < o, top = Math.min(o, c), h = Math.max(10, Math.abs(c - o));
  return `<line x1="${x}" x2="${x}" y1="${top - 16}" y2="${i === FI ? FIT.y : top + h + 16}" stroke="${up ? '#19C37D' : '#F0475A'}" stroke-width="4"/><rect x="${x - 13}" y="${top}" width="26" height="${h}" rx="3" fill="${up ? '#19C37D' : '#F0475A'}"/>`; }).join('');
const COLS = ['#FFB020', '#4EA1FF', '#C77DFF', '#F0475A', '#F5B301', '#FFFFFF', '#FF7AB6', '#9BE15D'];
const mess = [...Array(6 + MESS.length)].map((_, i) => { const k = i % 3, c = COLS[i % COLS.length];
  const y1 = CH.y0 + rnd() * (CH.y1 - CH.y0), y2 = k === 0 ? y1 : CH.y0 + rnd() * (CH.y1 - CH.y0), xa = CH.x0 + (k === 2 ? rnd() * 300 : 0), xb = CH.x1 - (k === 2 ? rnd() * 200 : 0);
  return `<path class="ms" d="M${xa.toFixed(0)} ${y1.toFixed(0)} L${xb.toFixed(0)} ${y2.toFixed(0)}" stroke="${c}" stroke-width="${4 + (i % 3)}" ${i % 4 === 3 ? 'stroke-dasharray="14 10"' : ''} pathLength="1" fill="none"/>`; }).join('');
const pill = (x, y, w, s, col, fs = 30, fg = '#0B0F14') => `<rect x="${x}" y="${y}" width="${w}" height="${fs * 1.8}" rx="${fs * .9}" fill="${col}"/><text x="${x + w / 2}" y="${y + fs * 1.25}" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="${fs}" fill="${fg}">${s}</text>`;

const KOD = EP.ekran === 'kod', KUPA = EP.acilis === 'kupa', ALARM = EP.ekran === 'alarm', ONCE = EP.acilis === 'once', SEVIYE = EP.ekran === 'seviye', REC = EP.acilis === 'rec', HACIM = EP.ekran === 'hacim', RAKAM = EP.acilis === 'rakam';
const VOLB = [22, 26, 20, 30, 78, 24, 28, 22, 32, 86, 26, 30, 24, 92, 28, 34], vx = i => 150 + i * 51, vtop = i => 850 - VOLB[i] * 1.6, VAVG = 850 - 40 * 1.6;
const SV = (() => { if (!SEVIYE) return null; const ce = [...Array(16)].map((_, i) => { const o = cy(i), c = cy(i + 1) + (i % 3 === 1 ? 22 : -10), top = Math.min(o, c), h = Math.max(10, Math.abs(c - o)); return [top - 16, top + h + 16]; });
  return { hi: Math.min(...ce.map(e => e[0])) - 6, lo: Math.max(...ce.map(e => e[1])) + 6 }; })();
const seviyeMess = SV ? [...Array(18)].map((_, k) => { const y = SV.hi + 30 + ((k * 53) % Math.max(60, SV.lo - SV.hi - 60)), c = COLS[k % COLS.length];
  return `<path class="ms" d="M140 ${y} L960 ${y}" stroke="${c}" stroke-width="${4 + (k % 3)}" ${k % 4 === 3 ? 'stroke-dasharray="14 10"' : ''} pathLength="1" fill="none"/>`; }).join('') : '';
const volBars = VOLB.map((v, i) => `<rect x="${vx(i) - 15}" y="${vtop(i)}" width="30" height="${v * 1.6}" rx="4" fill="#5B6472"/>`).join('');
const hacimMess = [...Array(18)].map((_, k) => { const i = k % 16; return `<text class="ms" x="${vx(i)}" y="${vtop(i) - 12 - (k >= 16 ? 34 : 0)}" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="30" fill="${k >= 16 ? '#F0475A' : '#F5B301'}">${k >= 16 ? '?' : k + 1}</text>`; }).join('');
const hacimAfter = `<g id="after" opacity="0">${VOLB.map((v, i) => v > 60 ? `<rect x="${vx(i) - 15}" y="${vtop(i)}" width="30" height="${v * 1.6}" rx="4" fill="#F5B301"/><path d="M${vx(i)} ${vtop(i) - 8} l-16 -26 h32 Z" fill="#F5B301" stroke="#0B0F14" stroke-width="3"/>` : '').join('')}</g>`;
const alarmMess = [...Array(18)].map((_, k) => `<text class="ms" x="${170 + (k * 137) % 760}" y="${470 + (k * 89) % 360}" font-family="Outfit" font-weight="900" font-size="60" fill="#F0475A">↻</text>`).join('');
const CODE = ['// RSI hesabı', 'let yuk = 0, dus = 0;', 'for (i = 1; i <= 14; i++) {', '  fark = kapanis[i] - kapanis[i-1]', '  if (fark > 0) yuk += fark', '  else dus -= fark', '}', 'rs = (yuk/14) / (dus/14)', 'rsi = 100 - 100 / (1 + rs'];
const esc = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wave = (x, y, w) => `M${x} ${y} ` + [...Array(Math.round(w / 16))].map((_, i) => `q4 ${i % 2 ? 7 : -7} 8 0 t8 0`).join(' ');
const codeMess = CODE.map((l, i) => `<text x="130" y="${440 + i * 46}" font-family="JetBrains Mono,monospace" font-size="29" fill="${i ? '#C9D1DB' : '#6B7584'}">${esc(l)}</text>`).join('')
  + [...Array(6 + 12)].map((_, k) => { const i = 1 + (k * 5) % 8, x = 140 + (k % 3) * 150, w = 120 + (k * 37) % 160; return `<path class="ms" d="${wave(x, 450 + i * 46, w)}" stroke="#F0475A" stroke-width="4" fill="none" pathLength="1"/>`; }).join('')
  + `<g id="errp" opacity="0"><rect x="300" y="730" width="640" height="76" rx="18" fill="#F0475A"/><text x="620" y="780" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="34" fill="#fff">Hata: satır 9, ")" eksik</text></g>`;
const rsiPts = [...Array(17)].map((_, i) => [CH.x0 + 10 + i * 51, 760 - 55 * Math.sin(i * .8) - i * 2.5]);
const after = `<g id="after" opacity="0"><g transform="translate(0 122) scale(1 .62)">${''}CANDLES</g>
  <rect x="120" y="650" width="840" height="190" rx="12" fill="#121A24"/><path d="M130 685 H950" stroke="#F0475A" stroke-width="4" stroke-dasharray="12 10"/><path d="M130 805 H950" stroke="#19C37D" stroke-width="4" stroke-dasharray="12 10"/>
  ${pill(880, 650, 66, '70', '#F0475A', 22)}${pill(880, 790, 66, '30', '#19C37D', 22)}${pill(140, 600, 130, 'RSI 14', '#F5B301', 24)}</g>`;
const face = `<g id="body"><path d="M-430 640 Q-400 360 -150 330 L150 330 Q400 360 430 640 Z" fill="#3B4656" stroke="${INK}" stroke-width="8"/>
  <path d="M-150 330 Q0 420 150 330" fill="none" stroke="#2A3340" stroke-width="10"/><path d="M-60 380 L-70 560 M60 380 L70 560" stroke="#C9D1DB" stroke-width="8" stroke-linecap="round"/></g>
 <ellipse cx="0" cy="-40" rx="330" ry="360" fill="#2E3846" stroke="${INK}" stroke-width="8"/>
 <rect x="-60" y="230" width="120" height="110" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>
 <g id="head">
  <ellipse cx="-252" cy="10" rx="40" ry="62" fill="${SKIN}" stroke="${INK}" stroke-width="8"/><ellipse cx="252" cy="10" rx="40" ry="62" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>
  <ellipse cx="0" cy="0" rx="250" ry="290" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>
  <ellipse cx="0" cy="60" rx="230" ry="230" fill="url(#glow)"/>
  <path d="M-250 -60 Q-270 -250 -120 -300 L-90 -350 L-40 -300 L10 -365 L50 -300 L110 -350 L130 -285 Q260 -240 250 -60 Q220 -170 120 -190 Q40 -150 -40 -200 Q-150 -150 -250 -60 Z" fill="#3A2A20" stroke="${INK}" stroke-width="8"/>
  <path d="M-140 70 Q-95 100 -50 70 M50 70 Q95 100 140 70" fill="none" stroke="#8E6FA0" stroke-width="12" stroke-linecap="round" opacity=".7"/>
  <path d="M-140 88 Q-95 120 -50 88 M50 88 Q95 120 140 88" fill="none" stroke="#8E6FA0" stroke-width="8" stroke-linecap="round" opacity=".4"/>
  ${[-1, 1].map(s => `<g transform="translate(${s * 95} 10)"><clipPath id="ec${s}"><ellipse rx="55" ry="42"/></clipPath><ellipse rx="55" ry="42" fill="#F6F2EA" stroke="${INK}" stroke-width="7"/>
   <g clip-path="url(#ec${s})"><path d="M${-50 * s} -8 l18 6 M${-48 * s} 14 l16 -4 M${46 * s} 12 l-14 -2" stroke="#E0786E" stroke-width="3"/><g class="iris"><circle r="24" fill="#4A3324"/><circle r="11" fill="#0B0F14"/><circle cx="8" cy="-8" r="6" fill="#fff"/></g>
   <rect class="lid" x="-60" y="-50" width="120" height="100" fill="${SKIN}"/><path class="lidl" d="M-60 0 H60" stroke="${INK}" stroke-width="7"/></g></g>`).join('')}
  <path id="br" d="M-160 -70 L-50 -55 M50 -55 L160 -70" stroke="#3A2A20" stroke-width="16" stroke-linecap="round" fill="none"/>
  <path d="M0 30 Q-26 110 -6 120 Q10 126 26 116" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <ellipse id="mo" cx="0" cy="185" rx="34" ry="8" fill="#5A2A2A" stroke="${INK}" stroke-width="6"/>
  <path id="sm" d="M-60 175 Q0 225 60 175" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" opacity="0"/>
  <path id="sw" d="M200 -120 q-16 26 0 38 q16 -12 0 -38 Z" fill="#9AD6F0" stroke="${INK}" stroke-width="4"/>
 </g>
 <g id="mug" transform="translate(-330 470)"><rect x="-70" y="-120" width="140" height="160" rx="18" fill="#F0F0F0" stroke="${INK}" stroke-width="7"/><path d="M70 -90 q50 0 50 40 q0 40 -50 40" fill="none" stroke="${INK}" stroke-width="10"/>
  <text x="0" y="-25" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="44" fill="#F0475A">${EP.kupa ?? 'x4'}</text><circle class="hand" opacity="${KUPA ? 0 : 1}" cx="-10" cy="60" r="70" fill="${SKIN}" stroke="${INK}" stroke-width="7"/></g>`;

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Inter:wght@400;600&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;background:#141B2B;position:relative;font-family:Outfit,Inter,sans-serif}
#cap{position:absolute;left:50px;right:50px;top:120px;text-align:center;z-index:3}
#cap b{background:#F5B301;border-radius:12px;padding:0 10px}
#cap span{display:none;background:#fff;color:#0B0F14;font-weight:800;font-size:74px;line-height:1.18;padding:16px 30px;border-radius:24px;box-shadow:0 8px 0 #0B0F1444}
#end{position:absolute;inset:0;background:radial-gradient(circle at 50% 38%,#122033,#0B0F14 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 80px 200px;text-align:center;opacity:0;z-index:4}
#end svg{height:130px;width:auto}#end .ep{font-weight:900;font-size:64px;color:#F5B301}#end .nx{font-weight:800;font-size:56px;color:#E6EDF3}#end .fl{font-weight:900;font-size:60px;color:#0B0F14;background:#22D3EE;border-radius:40px;padding:10px 44px}#end .tag{font-weight:700;font-size:58px;color:#E6EDF3}#end .free{font-weight:800;font-size:60px;color:#19C37D}#end .url{font-weight:800;font-size:84px;color:#22D3EE}#end .note{color:#8B98A9;font-size:30px;font-family:Inter}
</style></head><body>
<div id="cap">${LINES.slice(0, 5).map(L => `<span id="c${L.id}">${L.show}</span>`).join('')}</div>
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><radialGradient id="glow" cx="50%" cy="30%" r="60%"><stop offset="0" stop-color="#22D3EE" stop-opacity=".22"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></radialGradient></defs>
 <g id="world">
  <rect width="1080" height="1920" fill="#141B2B"/><circle cx="1010" cy="250" r="44" fill="#F7F1D0" opacity=".85"/>${[[60, 220], [940, 140], [700, 200], [180, 300]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#F7F1D0"/>`).join('')}
  <g id="mon"><rect x="90" y="320" width="900" height="640" rx="26" fill="#0B0F14" stroke="#2A3442" stroke-width="14"/>
   <text x="130" y="385" font-family="Outfit" font-weight="700" font-size="30" fill="#C9D1DB">${EP.sembol ?? 'BTC/USDT · 4s'}</text>
   <text id="clk" x="950" y="390" text-anchor="end" font-family="Outfit" font-weight="900" font-size="54" fill="#F0475A">03:00</text>
   ${KOD ? after.replace('CANDLES', candles) : HACIM ? `<g transform="translate(0 122) scale(1 .62)">${candles}</g>${volBars}${hacimAfter}` : `<g>${candles}</g>`}
   ${FIT ? `<g id="fx"><line x1="${FIT.x}" x2="${FIT.x}" y1="${FIT.y - 150}" y2="${FIT.y}" stroke="#F5B301" stroke-width="14" stroke-linecap="round"/><circle id="fxr" cx="${FIT.x}" cy="${FIT.y}" r="34" fill="none" stroke="#F5B301" stroke-width="9"/><g id="fxp">${pill(FIT.x + 40, FIT.y - 140, 245, 'uzun fitil', '#F5B301', 42)}</g></g>` : ''}
   <g id="mess"${EP.temiz ? ' style="display:none"' : ''}>${KOD ? codeMess : ALARM ? alarmMess : HACIM ? hacimMess : SEVIYE ? seviyeMess : mess}</g>
   ${ALARM ? `<g id="after" opacity="0">${pill(140, 400, 150, '4.000', '#F5B301', 28)}<g transform="translate(900 450)"><circle r="34" fill="#F5B301"/><path d="M-14 8 Q-14 -18 0 -18 Q14 -18 14 8 Z M-19 8 H19 M-5 15 H5" stroke="#0B0F14" stroke-width="5" fill="#0B0F14"/></g></g>` : ''}
   <g id="cnt"${EP.temiz ? ' style="display:none"' : ''}><g id="cntS">${pill(-110, -30, 220, `${EP.sayac ?? 'çizgi'}: <tspan id="cn">14</tspan>`, '#F0475A', 32, '#fff')}</g></g>
   ${KOD ? `<path id="trend" d="M${rsiPts.map(p => p.map(v => v.toFixed(0)).join(' ')).join(' L')}" fill="none" stroke="#F5B301" stroke-width="7" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`
     : HACIM ? `<path id="trend" d="M140 ${VAVG} L960 ${VAVG}" stroke="#8B98A9" stroke-width="4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`
     : SV ? `<path id="trend" d="M150 ${SV.lo} L955 ${SV.lo}" stroke="#19C37D" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path id="trend2" d="M150 ${SV.hi} L955 ${SV.hi}" stroke="#F0475A" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><g id="svp" opacity="0">${pill(160, SV.lo + 14, 170, 'destek', '#19C37D', 34)}${pill(160, SV.hi - 74, 170, 'direnç', '#F0475A', 34, '#fff')}</g>`
     : FIT ? `<path id="trend" d="M150 ${FIT.y} L955 ${FIT.y}" stroke="#F5B301" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><g id="fxo" opacity="0">${pill(160, FIT.y - 80, 310, 'dönülen yer', '#F5B301', 40)}</g>`
     : ALARM ? `<path id="trend" d="M150 450 L955 450" stroke="#F5B301" stroke-width="7" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`
     : `<path id="trend" d="${DIP ? DIP.d : 'M150 842 L955 505'}" stroke="#22D3EE" stroke-width="12" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`}
   ${DIP ? `<g id="dips" opacity="0">${DIP.on.map(([x, y], i) => `<circle cx="${x}" cy="${y + 4}" r="20" fill="none" stroke="#F5B301" stroke-width="7"/>${pill(x - 50, y + 30, 100, 'dip ' + (i + 1), '#F5B301', 22)}`).join('')}</g>` : ''}
   <g id="toast" opacity="0">${pill(340, 420, 400, EP.toast, '#19C37D', 34)}</g>
   <g id="bar" opacity="0"><rect x="130" y="870" width="820" height="66" rx="33" fill="#121A24" stroke="#22D3EE" stroke-width="4"/><circle cx="168" cy="903" r="14" fill="none" stroke="#22D3EE" stroke-width="5"/><circle cx="178" cy="893" r="4" fill="#19C37D"/>
    <text x="200" y="915" font-family="Inter" font-weight="600" font-size="34" fill="#E6EDF3"><tspan id="bq"></tspan><tspan id="cur" fill="#22D3EE">|</tspan></text></g>
   <rect id="off" x="97" y="327" width="886" height="626" rx="20" fill="#05070A" opacity="0"/></g>
  <g id="me" transform="translate(540 1330)">${face}</g>
  ${RAKAM ? `<g id="big"><text id="bigN" x="540" y="760" text-anchor="middle" font-family="Outfit" font-weight="900" font-size="300" fill="#F0475A" stroke="#fff" stroke-width="10" paint-order="stroke">247</text></g>` : ''}
  <g id="spill" opacity="${KUPA ? 1 : 0}"><ellipse id="pud" cx="300" cy="1790" rx="0" ry="0" fill="#6B3E1E" stroke="${INK}" stroke-width="5"/></g>
  ${KUPA ? `<g id="drops">${[[-60, -40], [10, -80], [70, -30], [-20, -110]].map(([x, y], i) => `<circle class="dr" data-x="${x}" data-y="${y}" r="${14 - i * 2}" fill="#6B3E1E"/>`).join('')}</g>` : ''}
  <g id="zz" opacity="0"><text x="760" y="1040" font-family="Outfit" font-weight="900" font-size="90" fill="#F7F1D0">Z</text><text x="850" y="960" font-family="Outfit" font-weight="900" font-size="64" fill="#F7F1D0">z</text><text x="920" y="900" font-family="Outfit" font-weight="900" font-size="46" fill="#F7F1D0">z</text></g>
 </g>
 ${REC ? `<g id="rec"><rect x="0" y="0" width="1080" height="1920" fill="none" stroke="#F0475A" stroke-width="14"/><g transform="translate(60 250)"><rect width="300" height="74" rx="37" fill="#0B0F14" opacity=".85"/><circle id="recd" cx="42" cy="37" r="16" fill="#F0475A"/><text x="72" y="50" font-family="Outfit" font-weight="800" font-size="38" fill="#fff">REC <tspan id="rect">03:00:14</tspan></text></g></g>` : ''}
 <rect id="dark" width="1080" height="1920" fill="#05070A" opacity="0"/>
 ${ONCE ? `<g id="notif" opacity="0"><g transform="translate(0 260)"><rect x="70" y="300" width="940" height="170" rx="36" fill="#fff" stroke="#1B2430" stroke-width="6"/><circle cx="160" cy="385" r="44" fill="#121A24"/><circle cx="156" cy="390" r="20" fill="none" stroke="#22D3EE" stroke-width="7"/><circle cx="172" cy="374" r="6" fill="#19C37D"/>
  <text x="230" y="370" font-family="Outfit" font-weight="800" font-size="40" fill="#0B0F14">Gogili</text><text x="230" y="425" font-family="Inter" font-weight="600" font-size="34" fill="#5B6472">${EP.notif}</text></g></g>
 <rect id="flash" width="1080" height="1920" fill="#CDE7EF" opacity="0"/>
 <g id="rw" opacity="0">${pill(290, 900, 500, '⏪ 3 saat önce', '#F5B301', 48)}</g>` : ''}
</svg>
<div id="end"><div class="ep">${EP.son1 ?? `Uykusuz gece ${EP.gece}/14`}</div><div class="nx">${EP.son2 ?? `Yarın gece ${EP.gece + 1}: ${EP.sonraki}`}</div><div class="fl">Takip et</div>${wordmark}<div class="tag">Grafiğe Türkçe yaz, yapay zekâ çizsin.</div><div class="url">gogili.app</div><div class="note">${DISCLAIMER}</div></div>
<script>
const KOD=${KOD},KUPA=${KUPA},T=${JSON.stringify(T)},MS=${JSON.stringify(MESS)},Q=${JSON.stringify(EP.yaz)},$=i=>document.getElementById(i),$$=q=>[...document.querySelectorAll(q)],cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(t,a,b)=>{const p=cl((t-a)/(b-a));return p<.5?4*p*p*p:1-(-2*p+2)**3/2;};
const s=k=>T[k].at,e=k=>T[k].at+T[k].d,talk=t=>['l1','l2','l3','l4','l5'].some(k=>t>=s(k)&&t<e(k)-.05);
const tq=${tq.toFixed(2)},tq1=${tq1.toFixed(2)},tx=${tx.toFixed(2)},tl=${tline.toFixed(2)};
const core=t=>{
  // kamera: ilk karede yakın, hafif el kamerası titremesi; uykuda geri çekilir
  const z=1.12-0.08*ease(t,0,.6)+0.06*ease(t,s('l2'),e('l2'))-0.1*ease(t,s('l4'),s('l4')+.6)-0.04*ease(t,s('l5'),e('l5'));
  const hx=t<s('l4')?Math.sin(t*7.3)*5+Math.sin(t*13.1)*3:0, hy=t<s('l4')?Math.cos(t*6.1)*4:0;
  $('world').setAttribute('transform','translate('+(540+hx)+' '+(1100+hy)+') scale('+z+') translate(-540 -1100)');
  if(${REC}){ const r=1-ease(t,s('l2')-.15,s('l2')+.45), zr=1+0.42*r; $('world').setAttribute('transform','translate(540 '+(640+460*(1-r))+') scale('+(z*zr)+') translate(-540 '+(-640-460*(1-r))+')'+' translate('+hx*(1-r)+' '+hy*(1-r)+')');
    $('rec').setAttribute('opacity',r); $('recd').setAttribute('opacity',Math.floor(t*2)%2?0.25:1); $('rect').textContent='03:00:'+String(14+Math.floor(t)).padStart(2,'0'); }
  ['l1','l2','l3','l4','l5'].forEach(k=>{const on=(k==='l1'&&t<e(k)+.2)||(t>=s(k)-.05&&t<e(k)+.2&&!(k==='l5'&&t>=s('l6')-.1));const el=$('c'+k);el.style.display=on?'inline-block':'none';
    el.style.transform=on?'scale('+(1+0.1*(1-ease(t,Math.max(0,s(k)-.05),s(k)+.15)))+')':'';});
  // çizgiler: ilk 6'sı hazır, kalanlar konuşma boyunca eklenir; sayaç artar
  const L=$$('#mess .ms'); let n=6; L.forEach((p,i)=>{ if(i<6){p.style.strokeDashoffset=0;p.style.opacity=1;return;} const a=MS[i-6]; const v=1-ease(t,a,a+.3); if(p.tagName==='text') p.style.opacity=1-v; else p.style.strokeDashoffset=v; if(t>=a) n++; });
  $('cn').textContent=String(${EP.sayacBas ?? 9}+MS.filter(a=>a<=t).length);
  const lastA=Math.max(...MS.filter(a=>a<=t),-9), pop=t-lastA<.25?1+0.25*(1-(t-lastA)/.25):1;
  $('cnt').setAttribute('transform','translate(830 450) scale('+pop+')');
  const gone=ease(t,tx,tx+.35); if($('after')) $('after').setAttribute('opacity',gone); if($('errp')) $('errp').setAttribute('opacity',t>=s('l2')&&t<tx?1:0); $('mess').setAttribute('opacity',1-gone); $('cnt').setAttribute('opacity',1-gone);
  $('mess').setAttribute('transform', t<tx?'translate('+(Math.sin(t*40)*(t>s('l2')?3:0))+' 0)':'');
  $('clk').setAttribute('opacity', t<s('l3')&&Math.floor(t*2)%2?0.55:1);
  // yazma çubuğu ve sonuç
  $('bar').setAttribute('opacity',ease(t,s('l3')+.1,s('l3')+.35)*(1-ease(t,e('l4')+.1,e('l4')+.4)));
  $('bq').textContent=Q.slice(0,Math.round(cl((t-tq)/(tq1-tq))*Q.length)); $('cur').setAttribute('opacity',Math.floor(t*3)%2?0:1);
  if($('fx')){ $('fxr').setAttribute('r',34*(1+0.3*Math.abs(Math.sin(t*4)))); $('fxp').setAttribute('opacity',1-ease(t,tl,tl+.3)); $('fxo').setAttribute('opacity',ease(t,tl+.4,tl+.7)); }
  $('trend').style.strokeDashoffset=1-ease(t,tl,tl+.5);
  if($('trend2')){ $('trend2').style.strokeDashoffset=1-ease(t,tl+.25,tl+.75); $('svp').setAttribute('opacity',ease(t,tl+.5,tl+.8)); } if($('dips')) $('dips').setAttribute('opacity',ease(t,tl+.4,tl+.7)); $('toast').setAttribute('opacity',ease(t,tl+.45,tl+.65)*(1-ease(t,s('l5'),s('l5')+.2)));
  // yüz: yorgun → telaşlı → rahat → uyku
  const sleep=${EP.uyku === false ? 0 : 1}*ease(t,s('l5')+.15,s('l5')+.6), relief=ease(t,tl+.3,tl+.7), stress=ease(t,s('l2'),s('l2')+.3)*(1-relief);
  const shock=KUPA?1-ease(t,.9,1.3):0, lid=((0.42+0.12*stress)*(1-relief)+0.05*relief)*(1-shock)+0.02*shock, blink=(t%3.1>2.95)?1:0, ld=Math.max(lid,blink,sleep);
  const lb=-42+ld*84; $$('.lid').forEach(r=>r.setAttribute('y',lb-100)); $$('.lidl').forEach(p=>p.setAttribute('transform','translate(0 '+lb+')'));
  const lx=t<tq?Math.sin(t*1.3)*4:-14+14*relief, ly=t>=tq&&t<tl?6:0; $$('.iris').forEach(g=>g.setAttribute('transform','translate('+lx+' '+ly+') scale('+(1-0.15*stress)+')'));
  $('br').setAttribute('d',shock>.5?'M-160 -95 Q-105 -125 -50 -105 M50 -105 Q105 -125 160 -95':stress>.1?'M-160 -60 L-50 -85 M50 -85 L160 -60':relief>.5?'M-160 -90 Q-105 -110 -50 -95 M50 -95 Q105 -110 160 -90':'M-160 -70 L-50 -55 M50 -55 L160 -70');
  const tk=talk(t)&&sleep<.5, ry=tk?7+16*Math.abs(Math.sin(t*17)):6;
  $('mo').setAttribute('ry',relief>.5&&!tk?0:ry); $('mo').setAttribute('rx',tk?28+6*Math.abs(Math.sin(t*11)):30); $('sm').setAttribute('opacity',relief>.5&&!tk?1:0);
  $('sw').setAttribute('opacity',stress*(1-relief)); $('sw').setAttribute('transform','translate(0 '+((t*60)%80)+')');
  $('head').setAttribute('transform','rotate('+(sleep*14+(1-relief)*Math.sin(t*2)*2)+' 0 300)');
  if(KUPA){const r=-25+120*ease(t,0,.5), p=ease(t,0,.5); $('mug').setAttribute('transform','translate('+(-250-30*p)+' '+(250+150*p)+') rotate('+r+')');
    $('pud').setAttribute('rx',170*ease(t,.38,.9)); $('pud').setAttribute('ry',38*ease(t,.38,.9));
    $$('#drops .dr').forEach(c=>{const p=cl((t-.38)/.6), x=+c.dataset.x, y=+c.dataset.y; c.setAttribute('cx',300+x*p*2.2); c.setAttribute('cy',1740+y*Math.sin(Math.PI*p)*1.8); c.setAttribute('opacity',p>0&&p<1?1:0);});}
  else $('mug').setAttribute('transform','translate(-330 '+(470-120*ease(t,s('l2')+.2,s('l2')+.6)*(1-ease(t,e('l2'),e('l2')+.3)))+')');
  $('off').setAttribute('opacity',sleep*.9); $('dark').setAttribute('opacity',sleep*.45); $('zz').setAttribute('opacity',sleep); $('zz').setAttribute('transform','translate(0 '+(-sleep*20-((t*30)%20))+')');
  $('end').style.opacity=ease(t,s('l6')-.12,s('l6')+.15);
};
const RAKAM=${RAKAM}, ONCE=${ONCE}, TF=${(S('l5') + .6).toFixed(2)};
window.frame=t=>{ const fw=ONCE&&t<s('l2')-.12; core(fw?TF:t);
  if(RAKAM){ const k=1+0.25*(1-ease(t,0,.3))+0.04*Math.sin(t*9);
    $('big').setAttribute('opacity',1-ease(t,s('l2')-.2,s('l2')+.2)); $('big').setAttribute('transform','translate(540 700) scale('+k+') translate(-540 -700)'); }
  if(!ONCE) return;
  if(fw){ ['l2','l3','l4','l5'].forEach(k=>$('c'+k).style.display='none'); const c=$('cl1'); c.style.display='inline-block'; c.style.transform='scale('+(1+0.1*(1-ease(t,0,.15)))+')';
    $('dark').setAttribute('opacity',.12); $('off').setAttribute('opacity',.45); $('zz').setAttribute('opacity',1); $('end').style.opacity=0; }
  const nt=ease(t,.75,1.0); $('notif').setAttribute('opacity',fw?nt:0); $('notif').setAttribute('transform','translate(0 '+(-(1-nt)*140)+')');
  const r0=s('l2')-.12, on=t>=r0-.1&&t<r0+.9; $('rw').setAttribute('opacity',on?1:0); $('flash').setAttribute('opacity',.75*cl(1-Math.abs(t-r0)/.3));
  if(on) $('world').setAttribute('transform', $('world').getAttribute('transform')+' translate('+(Math.sin(t*90)*10*(1-cl((t-r0)/.9)))+' 0)');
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
  for (let f = 0; f < FR; f++) { await pg.evaluate(x => window.frame(x), f / PROMO.fps);
    if (!ff.stdin.write(await pg.screenshot({ type: 'jpeg', quality: 92 }))) await once(ff.stdin, 'drain'); }
  ff.stdin.end(); await done;
} finally { await b.close(); }
const REAL = sec(mp4);
console.log(`Video: ${mp4}, ${REAL.toFixed(1)} sn · son ekran ${(DUR - S('l6') + .12).toFixed(1)} sn`);

// önizleme panosu: ilk 3 saniye sık, sonra her sahneden bir kare
const ts = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, S('l3') + .6, tq1, tline + .6, S('l5') + .5, S('l6') + .6].map(x => +Math.min(x, REAL - .05).toFixed(2));
const W = 200, cells = ts.map((x, i) => { const f = `${OUT}/k${i}.jpg`; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(x), '-i', mp4, '-frames:v', '1', '-vf', `scale=${W}:-2`, f]); return f; });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...cells.flatMap(f => ['-i', f]), '-filter_complex', cells.map((_, i) => `[${i}]`).join('') + `hstack=inputs=${cells.length}`, '-frames:v', '1', '-q:v', '5', `${OUT}/pano.jpg`]);
const pb = (await readFile(`${OUT}/pano.jpg`)).toString('base64');
console.log('PANO-BASLA', JSON.stringify(ts)); for (let i = 0; i < pb.length; i += 4000) console.log('P:' + pb.slice(i, i + 4000)); console.log('PANO-BITTI');

// açıklama ve gönderim
const tt = [EP.ders ? EP.tt : `${EP.tt} Uykusuz gece ${EP.gece}/14`, EP.ders ? 'Her gün yeni bir video için takip et.' : 'Devamı yarın gece, takip et.', 'Grafiğe Türkçe yaz, yapay zekâ çizsin: Gogili. Çizim ücretsiz, link profilde.', EP.ask, DISCLAIMER, '', EP.tags].join('\n');
await writeFile(`${OUT}/metin-tiktok.txt`, tt); await writeFile(`${OUT}/veri.json`, JSON.stringify({ seri: 'yakin', bolum: BOLUM, dur: REAL, T }, null, 1)); console.log('\nTikTok:\n' + tt);
async function tg(method, chat, fields = {}, file) {
  const fd = new FormData(); fd.set('chat_id', chat); for (const [k, v] of Object.entries(fields)) fd.set(k, String(v));
  if (file) fd.set(file.field, new Blob([file.data], { type: file.type }), file.name);
  const j = await (await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/${method}`, { method: 'POST', body: fd })).json().catch(() => ({}));
  if (!j.ok) throw new Error(`Telegram ${method}: ` + (j.description ?? '?'));
}
const me = env('TG_OZEL_CHAT_ID');
if (env('SEND') !== '1') console.log('Gönderim kapalı (SEND=1 değil): yalnızca üretildi.');
else if (env('SADECE_OZEL') !== '1') console.log('::warning::Örnek yalnız özel sohbete gider; gönderilmedi.');
else if (!me || !env('TG_BOT_TOKEN')) console.log('::warning::TG_BOT_TOKEN ve TG_OZEL_CHAT_ID yok; gönderilmedi.');
else {
  await tg('sendVideo', me, { caption: `${EP.ders ? 'Kısa ders örneği' : `Uykusuz gece ${EP.gece}/14`} (${REAL.toFixed(0)} sn). Sıradaki mesaj TikTok açıklaması; mesaja uzun basıp Kopyala de.`, width: PROMO.w, height: PROMO.h, supports_streaming: true },
    { field: 'video', data: await readFile(mp4), type: 'video/mp4', name: `gogili-${BOLUM}.mp4` });
  await tg('sendMessage', me, { text: tt });
  console.log('Yakın plan örneği ve TikTok açıklaması özel sohbete gönderildi.');
}
}
