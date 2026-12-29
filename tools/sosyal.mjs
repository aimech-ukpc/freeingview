// Gogili günlük sosyal içerik: sesli dikey video → Telegram (Instagram Reels ve TikTok'a elle paylaşılmak üzere).
// MOD=hikaye (varsayılan): önce kripto tarihinden bir hikâye ya da günün piyasa olayı, sonra Gogili'ye bağ (tools/sosyal-hikaye.mjs).
// MOD=tanitim: düz ürün tanıtımı (temalar sırayla: AI asistan, sınırsız çizim, piyasanın içi).
// Çalıştırma: node tools/sosyal.mjs   (zamanlı: .github/workflows/sosyal.yml, her gün 09:00 TR)
// Akış: sunucudan piyasa ölçümü → seslendirme metni (AI, yoksa kalıp) → seslendirme (OpenRouter, ElevenLabs) → hikâyede tüm ekran çizimli anlatım (tools/sosyal-anlatim.mjs), yoksa uygulamanın gerçek ekranından kareler
//       (tools/sosyal-cekim.mjs) → hızlı geçişli 1080×1920 reklam kurgusu + üretilen telifsiz müzik (ffmpeg).
// Ortam: KART_URL (varsayılan https://gogili-worker.fly.dev/kart) · OPENROUTER_KEY, AI_MODEL · TTS_MODEL, TTS_VOICE · TEMA (ai|sinirsiz|nabiz, boşsa güne göre) · HIKAYE (hikâye kimliği ya da bugun) · OUT
//        TG_BOT_TOKEN + TG_CHAT_ID: SEND=1 ise video kanala gider (video olmazsa piyasa kartı). TG_OZEL_CHAT_ID: video ve X metni özel sohbete.
//        SADECE_OZEL=1: kanala gönderme, yalnızca özel sohbet (deneme).
// Sunucuya ulaşılamazsa örnek veriyle "ÖRNEK VERİ" damgalı içerik üretir ve hiçbir yere göndermez.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { cardHtml, texts, writeBody } from './sosyal-lib.mjs';
import { themeFor, writeScript, promoCaption, promoHtml, promoDur, tts, adHtml, audioArgs, PROMO } from './sosyal-tanitim.mjs';
import { capture, serve } from './sosyal-cekim.mjs';
import { storyFor, resolveStory, writeStory, storyCaption, platformCaptions, storyDur, storySplit, storyIntro, STORIES } from './sosyal-hikaye.mjs';
import { hasDrawn, drawnHtml } from './sosyal-anlatim.mjs';
import { basename } from 'node:path';

const env = (k, d = '') => process.env[k] || d;
const OUT = env('OUT', 'sosyal-cikti'), KART = env('KART_URL', 'https://gogili-worker.fly.dev/kart'), KEY = env('OPENROUTER_KEY');
const MODELS = env('AI_MODEL', 'anthropic/claude-haiku-5.5,deepseek/deepseek-v4.1-flash-1017').split(',').map(s => s.trim()).filter(Boolean);
const root = new URL('..', import.meta.url), ROOT = root.pathname.replace(/\/$/, '');
const why = (what, list) => list?.length && console.log(`::warning::${what} için denenen modeller kabul edilmedi:\n  ` + list.join('\n  '));

// Yeni strateji (Utku, 29 Aralık 2026: "Yeni akışa geç"; belge: Gogili TikTok stratejisi). 30 Aralık sabahından itibaren günlük video:
//   Pazartesi, Çarşamba, Cuma, Pazar → Piyasa röntgeni (o sabahın gerçek verisi)
//   Salı, Perşembe, Cumartesi → "20 Saniyede Grafik" dersi, sıradaki hazır ders; hazır ders kalmadıysa röntgen
// "A mı B mi?", çizgi filmli "Grafikle konuş" ve uzun dersler bu tarihten sonra sıraya girmez (dosyaları duruyor, elle çağrılabilir).
// Elle: HIKAYE=rontgen ya da HIKAYE=ders-<ders> (ör. ders-likidasyon) aynı üreticiyi bugünden bağımsız çalıştırır.
// 29 Aralık: likidasyon dersi 29 Aralık akşamına alındı; hazır ders yoksa ders günü röntgen çıkar.
export const STRATEJI = { bas: '2026-12-30', dersGun: [2, 4, 6], dersler: [] };
export function stratejiFor(iso, forced = '') {
  if (forced === 'rontgen') return { ornek: 'rontgen' };
  const dm = forced.match(/^ders-([a-z]+)(-duz)?$/);
  if (dm) return { ornek: 'ders', ders: dm[1], duz: !!dm[2] };
  if (forced) return null;
  const gun = new Date(Date.parse(iso) + 3 * 3600e3).toISOString().slice(0, 10);
  if (gun < STRATEJI.bas) return null;
  const d = new Date(gun + 'T00:00:00Z'), dow = d.getUTCDay();
  if (!STRATEJI.dersGun.includes(dow)) return { ornek: 'rontgen', gun };
  // kaçıncı ders günü (başlangıçtan bu yana): o sıradaki ders hazırsa ders, değilse röntgen
  let n = 0; for (let t = Date.parse(STRATEJI.bas + 'T00:00:00Z'); t < d.getTime(); t += 86400e3) if (STRATEJI.dersGun.includes(new Date(t).getUTCDay())) n++;
  const ders = STRATEJI.dersler[n];
  return ders ? { ornek: 'ders', ders, gun } : { ornek: 'rontgen', gun, dersYok: n + 1 };
}
const yeni = env('MOD', 'hikaye') === 'hikaye' ? stratejiFor(new Date().toISOString(), env('HIKAYE')) : null;
if (yeni && import.meta.url === `file://${process.argv[1]}`) {
  if (yeni.dersYok) console.log(`::warning::${yeni.dersYok}. ders henüz hazır değil; bugün Piyasa röntgeni.`);
  console.log(`Yeni strateji: ${yeni.ornek}${yeni.ders ? ' · ' + yeni.ders : ''}${yeni.gun ? ' · ' + yeni.gun : ''}`);
  const r = spawnSync('node', ['tools/sosyal-strateji.mjs'], { stdio: 'inherit', env: { ...process.env, ORNEK: yeni.ornek, DERS: yeni.ders ?? '', DUZ: yeni.duz ? '1' : '', OUT, SEND: env('SEND') } });
  process.exit(r.status ?? 1);
}

async function getData() {
  try {
    const r = await fetch(KART, { signal: AbortSignal.timeout(30000) });
    const j = await r.json();
    if (r.ok && j.items?.length) return { data: j, sample: false };
    console.log('::warning::Kart verisi alınamadı:', r.status, JSON.stringify(j).slice(0, 200));
  } catch (e) { console.log('::warning::Kart verisi alınamadı:', String(e)); }
  return { data: JSON.parse(await readFile(new URL('tools/sosyal-ornek.json', root), 'utf8')), sample: true };
}

async function render(html, file) {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: file, type: 'png' });
  } finally { await b.close(); }
}

/* Kareler JPEG olarak ffmpeg'e akar; ses izi hazır dosyadan (müzik + seslendirme). src: sayfa adresi ya da HTML. */
async function renderVideo(src, file, dur, audio) {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: PROMO.w, height: PROMO.h }, deviceScaleFactor: 1 });
    if (src.startsWith('http')) await p.goto(src, { waitUntil: 'networkidle' }); else await p.setContent(src, { waitUntil: 'networkidle' });
    await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]));
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(PROMO.fps), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
      '-map', '0:v', '-map', '1:a', '-shortest', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg çıkış kodu ' + c))); });
    for (let f = 0; f < PROMO.fps * dur; f++) {
      await p.evaluate(t => window.frame(t), f / PROMO.fps);
      if (!ff.stdin.write(await p.screenshot({ type: 'jpeg', quality: 92 }))) await once(ff.stdin, 'drain');
    }
    ff.stdin.end(); await done;
  } finally { await b.close(); }
}

const seconds = f => { try { return +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim() || 0; } catch { return 0; } };

/* Telegram çağrısı; ağ hatasında 3 kez dener (büyük video yüklemesi ara sıra kopuyor) */
async function tg(method, chat, fields = {}, file) {
  for (let k = 1; ; k++) {
    try { return await tgOnce(method, chat, fields, file); }
    catch (e) { if (k >= 3 || String(e).startsWith('Error: Telegram')) throw e; console.log(`::warning::Telegram ${method} denemesi ${k} olmadı, yeniden:`, String(e.cause ?? e)); await new Promise(r => setTimeout(r, 5000 * k)); }
  }
}
async function tgOnce(method, chat, fields = {}, file) {
  const fd = new FormData();
  fd.set('chat_id', chat);
  for (const [k, v] of Object.entries(fields)) fd.set(k, String(v));
  if (file) fd.set(file.field, new Blob([file.data], { type: file.type }), file.name);
  const r = await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/${method}`, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`Telegram ${method}: ` + (j.description ?? r.status));
}

const { data, sample } = await getData();
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
const wordmarkLight = (await readFile(new URL('img/gogili-wordmark-light.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
await mkdir(OUT, { recursive: true });

// 1) Konu ve seslendirme metni
const MOD = env('MOD', 'hikaye') === 'tanitim' ? 'tanitim' : 'hikaye';
const pick = MOD === 'hikaye' ? storyFor(data.at, env('HIKAYE')) : null;
// "A mı B mi?" serisi (Salı ve Pazar): kendi üreticisi var, video ve açıklamayı o üretir ve gönderir
if (pick?.kind === 'ab') {
  console.log(`Seri: A mı B mi? · ${pick.bolum}`);
  const r = spawnSync('node', ['tools/sosyal-ab.mjs'], { stdio: 'inherit', env: { ...process.env, BOLUM: pick.bolum, OUT } });
  process.exit(r.status ?? 1);
}
const story = pick ? resolveStory(pick, data.items) : null;
const theme = story ? story.shots : themeFor(data.at, env('TEMA'));
const { script, by, why: sWhy } = story ? await writeStory(story, KEY, MODELS) : await writeScript(theme, data.items, data.at, KEY, MODELS);
why('Seslendirme metni', sWhy);
console.log(`${story ? `Hikâye: ${story.id}` : `Tema: ${theme}`} · metin (${by}):\n${script}\n`);
// hikâyede kareler hikâyenin coiniyle çekilir
const shotData = story?.item ? { ...data, items: [story.item, ...data.items.filter(m => m !== story.item)] } : data;

// 2) Seslendirme
let voice = null, voiceSec = 0;
const v = await tts(KEY, script, { model: env('TTS_MODEL', 'elevenlabs/eleven-v4-turbo'), voice: env('TTS_VOICE', 'george') });
if (v.audio) { voice = `${OUT}/ses.mp3`; await writeFile(voice, v.audio); voiceSec = seconds(voice); console.log(`Ses: ${v.by}, ${voiceSec.toFixed(1)} sn`); }
else console.log('::warning::Seslendirme yok, video sessiz:', v.why);

// 3) Ses izi (müzik + seslendirme) ve video: önce uygulamanın gerçek ekranıyla reklam kurgusu, olmazsa çizimli sahne
const VA = story ? 0.1 : PROMO.voiceAt;   // hikâyede ses ilk karede başlar (21 Aralık)
const dur = story ? storyDur(voiceSec) : promoDur(voiceSec), mp4 = `${OUT}/video.mp4`, audio = `${OUT}/ses-izi.wav`;
let video = false, kind = '';
try { execFileSync('ffmpeg', audioArgs(dur, voice, audio, { music: story ? 0.32 : 0.45, voiceAt: VA })); } catch (e) { console.log('::warning::Müzik üretilemedi:', String(e).slice(0, 300));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...(voice ? ['-i', voice, '-af', `adelay=${VA * 1000}:all=1,apad`] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo']), '-t', String(dur), '-ac', '2', audio]); }
const drawn = story && hasDrawn(story) && env('ANLATIM', '1') !== '0';   // çizimli anlatım: tüm ekran çizim, uygulama ekranı kaydı yok
if (drawn) try {
  const until = storySplit(script, voiceSec, dur, { voiceAt: VA });
  const { html } = drawnHtml(story, script, voiceSec, dur, until, { wordmarkSvg: wordmark, wordmarkLightSvg: wordmarkLight, no: Math.max(1, STORIES.findIndex(s => s.id === story.id) + 1), voiceAt: VA, sample });
  await writeFile(`${OUT}/sahne.html`, html);
  await renderVideo(html, mp4, dur, audio);
  video = true; kind = 'çizimli anlatım';
} catch (e) { console.log('::warning::Çizimli anlatım olmadı, uygulama ekranına geçiliyor:', String(e).slice(0, 400)); }
if (!video) try {
  const shots = await capture(theme, shotData, ROOT, OUT);
  const until = story ? storySplit(script, voiceSec, dur) : 0;
  const intro = story ? storyIntro(story, until, { wordmarkSvg: wordmark }) : null;
  await writeFile(`${OUT}/sahne.html`, adHtml(theme, Object.fromEntries(shots.map(s => [s.id, basename(s.f)])), shotData, wordmark, { sample, dur, intro }));
  const srv = await serve(ROOT);
  try { await renderVideo(`${srv.url}/${OUT}/sahne.html`, mp4, dur, audio); } finally { await srv.close(); }
  video = true; kind = 'uygulama ekranı';
} catch (e) { console.log('::warning::Uygulama ekranıyla video olmadı, çizimli sahneye geçiliyor:', String(e).slice(0, 400)); }
if (!video && !story) try { await renderVideo(promoHtml(theme, data, wordmark, { sample, dur }), mp4, dur, audio); video = true; kind = 'çizimli sahne'; }
catch (e) { console.log('::warning::Video üretilemedi:', String(e)); }
if (video) console.log(`Video (${kind}): ${mp4}, ${dur} sn, ${((await readFile(mp4)).length / 1e6).toFixed(1)} MB`);

// 4) Metinler
const capOf = (t, o) => story ? storyCaption(story, t, o) : promoCaption(theme, t, o);
const cap = capOf(script);                                                            // TikTok/Reels/Shorts
const plain = capOf(script, { tags: false });
const tgCap = plain.replace(/gogili\.app(?![\/\w])/, 'gogili.app/?ref=telegram');      // kanal: tıklanır bağlantı, kaynak izi
const x = plain.length <= 280 ? plain : capOf(script.split(/(?<=[.!?])\s+/).slice(-2).join(' '), { tags: false });
await writeFile(`${OUT}/seslendirme.txt`, script); await writeFile(`${OUT}/metin-video.txt`, cap);
await writeFile(`${OUT}/metin-x.txt`, x); await writeFile(`${OUT}/metin-telegram.txt`, tgCap);
const pc = story ? platformCaptions(story, script) : null;                            // Instagram ve TikTok açıklamaları (Utku yapıştırır)
if (pc) { await writeFile(`${OUT}/metin-instagram.txt`, pc.ig); await writeFile(`${OUT}/metin-tiktok.txt`, pc.tt); console.log(`\nInstagram:\n${pc.ig}\n\nTikTok:\n${pc.tt}\n`); }

// Video olmazsa yedek: piyasa kartı
let png = null, cardCap = '';
if (!video) {
  const { body, by: cBy, why: cWhy } = await writeBody(data.items, KEY, MODELS);
  why('Piyasa metni', cWhy);
  png = `${OUT}/kart.png`; cardCap = texts(body).tg;
  await render(cardHtml(data, wordmark, { sample }), png);
  console.log(`Yedek kart (${cBy}) üretildi.`);
}
await writeFile(`${OUT}/veri.json`, JSON.stringify({ sample, mod: MOD, story: story?.id ?? null, theme, by, tts: v.by ?? null, dur, ...data }, null, 1));

const canSend = env('TG_BOT_TOKEN') && env('TG_CHAT_ID');
const vid = async () => ({ field: 'video', data: await readFile(mp4), type: 'video/mp4', name: 'gogili.mp4' });
if (env('SEND') !== '1') console.log('Gönderim kapalı (SEND=1 değil): yalnızca üretildi.');
else if (sample) console.log('::warning::Örnek veriyle üretildi, gönderilmedi.');
else if (!canSend) console.log('::warning::TG_BOT_TOKEN ve TG_CHAT_ID secret olarak eklenmeli; gönderilmedi.');
else {
  if (env('SADECE_OZEL') !== '1') {
    if (video) await tg('sendVideo', env('TG_CHAT_ID'), { caption: tgCap.slice(0, 1024), width: PROMO.w, height: PROMO.h, supports_streaming: true }, await vid());
    else await tg('sendPhoto', env('TG_CHAT_ID'), { caption: cardCap.slice(0, 1024) }, { field: 'photo', data: await readFile(png), type: 'image/png', name: 'gogili-kart.png' });
    console.log(`Kanala ${video ? 'video' : 'kart'} gönderildi.`);
  } else console.log('Yalnızca özel sohbet: kanala gönderilmedi.');
  const me = env('TG_OZEL_CHAT_ID');
  if (me) {
    const head = pc ? 'Bugünün videosu. Sıradaki mesajlar: 1) Instagram açıklaması, 2) TikTok açıklaması, 3) X metni. Mesaja uzun basıp Kopyala de.' : cap;
    if (video) await tg('sendVideo', me, { caption: head.slice(0, 1024), width: PROMO.w, height: PROMO.h, supports_streaming: true }, await vid());
    if (pc) { await tg('sendMessage', me, { text: pc.ig }); await tg('sendMessage', me, { text: pc.tt }); }
    await tg('sendMessage', me, { text: x });
    console.log(`Video${pc ? ', Instagram ve TikTok açıklamaları' : ''} ve X metni özel sohbete gönderildi.`);
  } else console.log('TG_OZEL_CHAT_ID yok: video yalnızca Artifacts içinde.');
}
