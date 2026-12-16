// Geliştirme önizlemesi: birkaç hikâyenin (MOD=tanitim ise temaların) videosunu üretir (göndermez), her birinden kareler alıp tek pano (JPEG) yapar ve CI kaydına base64 yazar.
// Çalıştırma: node tools/sosyal-onizle.mjs [hikâye ya da tema...]   (yalnız .github/workflows/sosyal-onizle.yml, dallarda)
import { readFile, mkdir } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { THEMES } from './sosyal-tanitim.mjs';

const TAN = process.env.MOD === 'tanitim';

const OUT = 'onizleme', ths = process.argv.slice(2).length ? process.argv.slice(2) : TAN ? THEMES : ['pizza', 'karapersembe', 'bugun'], cells = [];
const ONE = ths.length === 1, W = ONE ? 270 : 150, N = ONE ? 18 : 11, PER = ONE ? 6 : 11;   // tek hikâyede daha büyük ve sık kare
await mkdir(OUT, { recursive: true });
for (const th of ths) {
  const o = `${OUT}/${th}`;
  spawnSync('node', ['tools/sosyal.mjs'], { stdio: 'inherit', env: { ...process.env, ...(TAN ? { TEMA: th } : { HIKAYE: th }), OUT: o, SEND: '0' } });
  const v = JSON.parse(await readFile(`${o}/veri.json`, 'utf8')), d = v.dur;
  const ts = [...Array(N)].map((_, i) => +(0.9 + i * (d - 1.4) / (N - 1)).toFixed(2));
  for (const [i, t] of ts.entries()) { const f = `${o}/k${i}.jpg`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', `${o}/video.mp4`, '-frames:v', '1', '-vf', `scale=${W}:-2`, f]); cells.push({ f, r: ths.indexOf(th) + Math.floor(i / PER), c: i % PER }); }
}
const cols = Math.max(...cells.map(x => x.c)) + 1;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...cells.flatMap(x => ['-i', x.f]), '-filter_complex',
  cells.map((_, i) => `[${i}]`).join('') + `xstack=inputs=${cells.length}:layout=${cells.map(x => `${x.c * W}_${x.r * Math.round(W * 16 / 9)}`).join('|')}:fill=gray`,
  '-frames:v', '1', '-q:v', '5', `${OUT}/pano.jpg`]);
const b = (await readFile(`${OUT}/pano.jpg`)).toString('base64');
console.log(`PANO ${cells.length} kare, ${cols} sütun`);
console.log('PANO-BASLA'); for (let i = 0; i < b.length; i += 4000) console.log('P:' + b.slice(i, i + 4000)); console.log('PANO-BITTI');
