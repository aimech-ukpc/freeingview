// Geçici: yayındaki videoların son cümlesi ve yeni yazımlar, iki farklı dinleme talimatıyla.
import { writeFile, readFile } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { tts } from '../tools/sosyal-tanitim.mjs';
const KEY = process.env.OPENROUTER_KEY, model = process.env.TTS_MODEL || 'elevenlabs/eleven-v4-turbo', voice = process.env.TTS_VOICE || 'george';
const ml = (await (await fetch('https://openrouter.ai/api/v1/models')).json()).data.filter(m => (m.architecture?.input_modalities ?? []).includes('audio')).map(m => m.id);
const stt = ml.find(id => /gemini.*flash/.test(id) && !/image|lite|preview/.test(id)) || ml[0];
const P = { a: 'Bu kısa Türkçe kayıtta söyleneni yazımı düzeltmeden, duyduğun gibi yaz. Duraklama duyduğun her yere | koy, bitişik söylenenleri bitişik yaz. Yalnız bu satırı yaz.',
  b: 'Bu kısa kayıttaki son iki ya da üç kelimeyi ses ses, yazım kuralı uygulamadan, Türkçe harflerle yaz. Kelimeleri ses nerede ayrılıyorsa orada ayır. Yalnız bunu yaz.' };
async function dinle(f) { const b64 = (await readFile(f)).toString('base64'), out = {};
  for (const [k, t] of Object.entries(P)) { const j = await (await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: stt, temperature: 0, messages: [{ role: 'user', content: [{ type: 'text', text: t }, { type: 'input_audio', input_audio: { data: b64, format: 'mp3' } }] }] }) })).json();
    out[k] = j?.choices?.[0]?.message?.content?.trim(); } return out; }
const B = 'https://github.com/aimech-ukpc/freeingview/releases/download/';
for (const [ad, u] of [['avwap', 'video-2027-01-02-aksam/gogili-avwap.mp4'], ['hacim-profili', 'video-2027-01-01-aksam/gogili-hacim-profili.mp4'], ['sen-de-dene', 'video-2027-01-01-sabah/gogili-sen-de-dene.mp4'], ['kac-kez', 'video-2027-01-02-sabah/gogili-kac-kez.mp4']]) {
  execFileSync('curl', ['-sSfL', '-o', ad + '.mp4', B + u]);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-sseof', '-3.4', '-i', ad + '.mp4', '-vn', '-ac', '1', '-ar', '16000', '-b:a', '64k', ad + '-son.mp3']);
  for (const r of [1, 2]) console.log('YAYIN', JSON.stringify({ ad, r, ...(await dinle(ad + '-son.mp3')) }));
}
let k = 0;
for (const v of ["Gogiliyi takip et.", "Gogili'yi takip et.", "Yeni dersler için Gogiliyi takip et.", "Yarın sabah yine buradayız, takip et."]) for (const rep of [1, 2, 3]) {
  const r = await tts(KEY, v, { model, voice }); if (!r.audio) { console.log('HATA', v, r.why); continue; }
  const f = `t${k++}.mp3`; await writeFile(f, r.audio);
  console.log('YENI', JSON.stringify({ metin: v, rep, ...(await dinle(f)) }));
}
