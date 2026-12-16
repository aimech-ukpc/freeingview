// Gogili günlük sosyal içerik: sunucudaki piyasa ölçümü → kısa metin (AI, yoksa kalıp) → marka kartı (PNG) → Telegram.
// Çalıştırma: node tools/sosyal.mjs   (zamanlı: .github/workflows/sosyal.yml, her gün 09:00 TR)
// Ayrıca 12 sn'lik dikey video (video.mp4, 1080×1920) çizilir: kareler Chromium'dan, birleştirme ffmpeg ile.
// Ortam: KART_URL (varsayılan https://gogili-worker.fly.dev/kart) · OPENROUTER_KEY, AI_MODEL · OUT (çıktı klasörü, sosyal-cikti)
//        TG_BOT_TOKEN + TG_CHAT_ID: ikisi de varsa ve SEND=1 ise kart Telegram'a gider (kanal ya da kendi sohbetin).
//        TG_OZEL_CHAT_ID: varsa video (TikTok/Reels metniyle) ve X metni bu sohbete de gider; telefondan indirip yüklemek için.
// Sunucuya ulaşılamazsa örnek veriyle "ÖRNEK VERİ" damgalı kart üretir ve hiçbir yere göndermez.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { cardHtml, texts, writeBody, videoHtml, videoCaption, VIDEO } from './sosyal-lib.mjs';

const env = (k, d = '') => process.env[k] || d;
const OUT = env('OUT', 'sosyal-cikti'), KART = env('KART_URL', 'https://gogili-worker.fly.dev/kart');
const MODELS = env('AI_MODEL', 'anthropic/claude-haiku-5.5,deepseek/deepseek-v4.1-flash-1017').split(',').map(s => s.trim()).filter(Boolean);
const root = new URL('..', import.meta.url);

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

/* Kareler JPEG olarak ffmpeg'e akar; sessiz ses izi eklenir (bazı uygulamalar sessiz videoyu sorunlu görüyor) */
async function renderVideo(html, file) {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: VIDEO.w, height: VIDEO.h }, deviceScaleFactor: 1 });
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(VIDEO.fps), '-c:v', 'mjpeg', '-i', '-',
      '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg çıkış kodu ' + c))); });
    for (let f = 0; f < VIDEO.fps * VIDEO.dur; f++) {
      await p.evaluate(t => window.frame(t), f / VIDEO.fps);
      if (!ff.stdin.write(await p.screenshot({ type: 'jpeg', quality: 92 }))) await once(ff.stdin, 'drain');
    }
    ff.stdin.end(); await done;
  } finally { await b.close(); }
}

async function tg(method, chat, fields = {}, file) {
  const fd = new FormData();
  fd.set('chat_id', chat);
  for (const [k, v] of Object.entries(fields)) fd.set(k, String(v));
  if (file) fd.set(file.field, new Blob([file.data], { type: file.type }), file.name);
  const r = await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/${method}`, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`Telegram ${method}: ` + (j.description ?? r.status));
}

const { data, sample } = await getData();
const { body, by } = await writeBody(data.items, env('OPENROUTER_KEY'), MODELS);
const t = texts(body);
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
await mkdir(OUT, { recursive: true });
const png = `${OUT}/kart.png`;
await render(cardHtml(data, wordmark, { sample }), png);
const mp4 = `${OUT}/video.mp4`, vcap = videoCaption(body);
let video = false;
try { await renderVideo(videoHtml(data, wordmark, { sample }), mp4); video = true; console.log(`Video: ${mp4} (${((await readFile(mp4)).length / 1e6).toFixed(1)} MB)`); }
catch (e) { console.log('::warning::Video üretilemedi:', String(e)); }
await writeFile(`${OUT}/metin-x.txt`, t.x); await writeFile(`${OUT}/metin-telegram.txt`, t.tg); await writeFile(`${OUT}/metin-video.txt`, vcap);
await writeFile(`${OUT}/veri.json`, JSON.stringify({ sample, by, ...data }, null, 1));
console.log(`Metin (${by}):\n${t.x}\n`);

const canSend = env('TG_BOT_TOKEN') && env('TG_CHAT_ID');
if (env('SEND') !== '1') console.log('Gönderim kapalı (SEND=1 değil): yalnızca üretildi.');
else if (sample) console.log('::warning::Örnek veriyle üretildi, gönderilmedi.');
else if (!canSend) console.log('::warning::TG_BOT_TOKEN ve TG_CHAT_ID secret olarak eklenmeli; gönderilmedi.');
else {
  const onlyMe = env('SADECE_OZEL') === '1';   // deneme: kanala gönderme, yalnızca özel sohbete
  if (!onlyMe) {
    await tg('sendPhoto', env('TG_CHAT_ID'), { caption: t.tg.slice(0, 1024) }, { field: 'photo', data: await readFile(png), type: 'image/png', name: 'gogili-kart.png' });
    console.log('Kart Telegram\'a gönderildi.');
  } else console.log('Yalnızca özel sohbet: kanala gönderilmedi.');
  const me = env('TG_OZEL_CHAT_ID');
  if (me) {
    if (video) await tg('sendVideo', me, { caption: vcap.slice(0, 1024), width: VIDEO.w, height: VIDEO.h, supports_streaming: true },
      { field: 'video', data: await readFile(mp4), type: 'video/mp4', name: 'gogili-video.mp4' });
    await tg('sendMessage', me, { text: t.x });
    console.log('Video ve X metni özel sohbete gönderildi.');
  } else console.log('TG_OZEL_CHAT_ID yok: video yalnızca Artifacts içinde.');
}
