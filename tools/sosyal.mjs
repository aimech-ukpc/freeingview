// Gogili günlük sosyal içerik: sunucudaki piyasa ölçümü → kısa metin (AI, yoksa kalıp) → marka kartı (PNG) → Telegram.
// Çalıştırma: node tools/sosyal.mjs   (zamanlı: .github/workflows/sosyal.yml, her gün 09:00 TR)
// Ortam: KART_URL (varsayılan https://gogili-worker.fly.dev/kart) · OPENROUTER_KEY, AI_MODEL · OUT (çıktı klasörü, sosyal-cikti)
//        TG_BOT_TOKEN + TG_CHAT_ID: ikisi de varsa ve SEND=1 ise kart Telegram'a gider (kanal ya da kendi sohbetin).
// Sunucuya ulaşılamazsa örnek veriyle "ÖRNEK VERİ" damgalı kart üretir ve hiçbir yere göndermez.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { cardHtml, texts, writeBody } from './sosyal-lib.mjs';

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

async function telegram(png, caption) {
  const fd = new FormData();
  fd.set('chat_id', env('TG_CHAT_ID')); fd.set('caption', caption.slice(0, 1024));
  fd.set('photo', new Blob([png], { type: 'image/png' }), 'gogili-kart.png');
  const r = await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/sendPhoto`, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error('Telegram: ' + (j.description ?? r.status));
}

const { data, sample } = await getData();
const { body, by } = await writeBody(data.items, env('OPENROUTER_KEY'), MODELS);
const t = texts(body);
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
await mkdir(OUT, { recursive: true });
const png = `${OUT}/kart.png`;
await render(cardHtml(data, wordmark, { sample }), png);
await writeFile(`${OUT}/metin-x.txt`, t.x); await writeFile(`${OUT}/metin-telegram.txt`, t.tg);
await writeFile(`${OUT}/veri.json`, JSON.stringify({ sample, by, ...data }, null, 1));
console.log(`Metin (${by}):\n${t.x}\n`);

const canSend = env('TG_BOT_TOKEN') && env('TG_CHAT_ID');
if (env('SEND') !== '1') console.log('Gönderim kapalı (SEND=1 değil): yalnızca üretildi.');
else if (sample) console.log('::warning::Örnek veriyle üretildi, gönderilmedi.');
else if (!canSend) console.log('::warning::TG_BOT_TOKEN ve TG_CHAT_ID secret olarak eklenmeli; gönderilmedi.');
else { await telegram(await readFile(png), t.tg); console.log('Telegram\'a gönderildi.'); }
