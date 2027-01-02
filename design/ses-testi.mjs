// Geçici: "Gogili'yi takip et" okunuşu için yazım denemesi. Her yazım 2 kez okutulur; duraklamalar (silencedetect) ve hece hece yazıya dökme.
import { writeFile } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { tts } from '../tools/sosyal-tanitim.mjs';
const KEY = process.env.OPENROUTER_KEY, model = process.env.TTS_MODEL || 'elevenlabs/eleven-v4-turbo', voice = process.env.TTS_VOICE || 'george';
const V = ["Gogili'yi takip et.", "Gogiliyi takip et.", "Gogili-yi takip et.", "Yeni dersler için Gogili'yi takip et.", "Yeni dersler için Gogiliyi takip et.", "Takip et: Gogili."];
const ml = (await (await fetch('https://openrouter.ai/api/v1/models')).json()).data.filter(m => (m.architecture?.input_modalities ?? []).includes('audio')).map(m => m.id);
const stt = ml.find(id => /gemini.*flash/.test(id) && !/image|lite|preview/.test(id)) || ml[0];
console.log('model', model, voice, 'stt', stt);
let k = 0;
for (const v of V) for (const rep of [1, 2]) {
  const r = await tts(KEY, v, { model, voice }); if (!r.audio) { console.log('HATA', v, r.why); continue; }
  const f = `t${k++}.mp3`; await writeFile(f, r.audio);
  const d = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
  const sd = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'silencedetect=n=-38dB:d=0.035', '-f', 'null', '-']).stderr.toString();
  const gaps = [...sd.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map(m => `${(+m[1]).toFixed(2)}-${(+m[2]).toFixed(2)}`);
  const b64 = (await import('node:fs')).readFileSync(f).toString('base64');
  const j = await (await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: stt, temperature: 0, messages: [{ role: 'user', content: [
      { type: 'text', text: 'Bu kısa Türkçe kayıtta söyleneni yazımı düzeltmeden, duyduğun gibi yaz. Sesler arasında belirgin bir duraklama duyduğun her yere | koy. Bitişik söylenen heceleri bitişik yaz, ayrık söylenenleri ayrı yaz. Örneğin "Gogili | yitakip et" ya da "Gogiliyi | takip et". Yalnız bu satırı yaz.' },
      { type: 'input_audio', input_audio: { data: b64, format: 'mp3' } }] }] }) })).json();
  console.log('SONUC', JSON.stringify({ metin: v, okuma: rep, sure: d.toFixed(2), duraklama: gaps, duyulan: j?.choices?.[0]?.message?.content?.trim() }));
}
