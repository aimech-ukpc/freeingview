// Hikâye sahne görsellerini bir kez üretir (bkz. docs/sosyal-icerik.md): Krea (krea/krea-2-medium), OpenRouter Image API üzerinden, OPENROUTER_KEY ile.
// Çıktı: img/hikaye/<hikâye>-<n>.jpg (1080×1920). Var olanı atlar (FORCE=1 hepsini yeniden üretir). Tek hikâye: node tools/sosyal-gorsel.mjs pizza
// Yalnız .github/workflows/sosyal-gorsel.yml ile elle çalıştırılır; günlük videolar repodaki dosyaları kullanır, her gün görsel üretilmez.
import { writeFile, mkdir, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { STORIES, SCENE_STYLE, scenePath } from './sosyal-hikaye.mjs';

const KEY = process.env.OPENROUTER_KEY, MODEL = process.env.IMG_MODEL || 'krea/krea-2-medium', FORCE = process.env.FORCE === '1';
if (!KEY) { console.log('::error::OPENROUTER_KEY yok'); process.exit(1); }
const only = process.argv.slice(2), exists = f => access(f).then(() => true, () => false);
await mkdir('img/hikaye', { recursive: true });
let cost = 0, made = 0, fail = 0;
for (const st of STORIES.filter(s => !only.length || only.includes(s.id))) {
  for (const [n, scene] of (st.scenes ?? []).entries()) {
    const out = scenePath(st.id, n);
    if (!FORCE && await exists(out)) { console.log('var:', out); continue; }
    let ok = false;
    for (let k = 1; k <= 2 && !ok; k++) {
      try {
        const r = await fetch('https://openrouter.ai/api/v1/images', { method: 'POST', signal: AbortSignal.timeout(180000),
          headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', 'X-Title': 'Gogili sosyal' },
          body: JSON.stringify({ model: MODEL, prompt: `${scene}. ${SCENE_STYLE}`, aspect_ratio: '9:16' }) });
        const j = await r.json().catch(() => ({}));
        const b64 = j?.data?.[0]?.b64_json;
        if (!r.ok || !b64) { console.log(`::warning::${out} deneme ${k}: HTTP ${r.status} ${JSON.stringify(j?.error ?? j).slice(0, 200)}`); continue; }
        const raw = `${out}.raw`; await writeFile(raw, Buffer.from(b64, 'base64'));
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920', '-q:v', '4', out]);
        execFileSync('rm', ['-f', raw]);
        cost += +(j?.usage?.cost ?? 0); made++; ok = true; console.log(`üretildi: ${out} (${j?.usage?.cost ?? '?'} $)`);
      } catch (e) { console.log(`::warning::${out} deneme ${k}: ${String(e).slice(0, 200)}`); }
    }
    if (!ok) fail++;
  }
}
console.log(`Toplam: ${made} görsel, ${fail} başarısız, maliyet ${cost.toFixed(3)} $`);
if (fail) process.exitCode = 1;
