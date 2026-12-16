// Geliştirme önizlemesi: üç temanın uygulama karelerini çeker, küçük bir pano (JPEG) yapıp CI kaydına base64 olarak yazar.
// Çalıştırma: node tools/sosyal-onizle.mjs [tema...]   (yalnız .github/workflows/sosyal-onizle.yml, dallarda)
import { readFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { capture } from './sosyal-cekim.mjs';
import { THEMES } from './sosyal-tanitim.mjs';

const root = new URL('..', import.meta.url).pathname, OUT = 'onizleme';
await mkdir(OUT, { recursive: true });
let data;
try { const r = await fetch('https://gogili-worker.fly.dev/kart', { signal: AbortSignal.timeout(20000) }); data = await r.json(); if (!data.items?.length) throw 0; }
catch { data = JSON.parse(await readFile(new URL('sosyal-ornek.json', import.meta.url), 'utf8')); }
const files = [];
for (const th of (process.argv.slice(2).length ? process.argv.slice(2) : THEMES)) {
  try { const s = await capture(th, data, root.replace(/\/$/, ''), OUT); files.push(...s.map(x => x.f)); console.log(th, s.map(x => x.id).join(' ')); }
  catch (e) { console.log('::warning::' + th + ' çekilemedi: ' + String(e).slice(0, 400)); }
}
const extra = process.env.EXTRA ? process.env.EXTRA.split(',') : [];
const all = [...files, ...extra];
const n = all.length, cols = Math.min(6, n), rows = Math.ceil(n / cols);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...all.flatMap(f => ['-i', f]),
  '-filter_complex', all.map((_, i) => `[${i}]scale=230:-2[v${i}]`).join(';') + ';' + all.map((_, i) => `[v${i}]`).join('') +
  `xstack=inputs=${n}:layout=${all.map((_, i) => `${(i % cols) * 230}_${Math.floor(i / cols) * 500}`).join('|')}:fill=gray`,
  '-frames:v', '1', '-q:v', '6', `${OUT}/pano.jpg`]);
const b = (await readFile(`${OUT}/pano.jpg`)).toString('base64');
console.log(`PANO ${n} kare, ${cols}x${rows}`);
console.log('PANO-BASLA'); for (let i = 0; i < b.length; i += 4000) console.log('P:' + b.slice(i, i + 4000)); console.log('PANO-BITTI');
