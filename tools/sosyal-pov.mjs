// POV espri denemesi (23 Aralık, Utku: "Kısa, yakalayıcı ve farklı bir tarz"): 9 sn, seslendirme yok, ekran yazısı + hızlı kesme.
// Popüler ses TikTok'ta elle eklenir; videoda yalnız üretilen telifsiz müzik var. Günlük sıraya girmez, MOD=pov ile elle çalışır.
// Çalıştırma: MOD=pov node tools/sosyal.mjs değil, node tools/sosyal-pov.mjs (sosyal.yml mod=pov). SEND=1 ve SADECE_OZEL=1 ise özel sohbete gider.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { audioArgs, PROMO } from './sosyal-tanitim.mjs';
import { DISCLAIMER } from './sosyal-lib.mjs';

const env = (k, d = '') => process.env[k] || d;
const OUT = env('OUT', 'sosyal-cikti'), DUR = 9, root = new URL('..', import.meta.url);
const wordmark = (await readFile(new URL('img/gogili-wordmark.svg', root), 'utf8')).replace(/<\?xml[^>]*>/, '');
await mkdir(OUT, { recursive: true });

// grafik: 14 mum, yatay bant içinde gidip gelen fiyat (destek ~ alt, direnç ~ üst)
const C = [], N = 14, X0 = 70, DX = 58;
let p = 430; for (let i = 0; i < N; i++) { const o = p, c = 300 + 150 * (0.5 + 0.45 * Math.sin(i * 1.3 + 0.6)) + (i % 3) * 6;
  C.push({ x: X0 + i * DX, o, c, h: Math.min(o, c) - 14 - (i % 4) * 5, l: Math.max(o, c) + 14 + (i % 3) * 6 }); p = c; }
const SUP = Math.max(...C.map(k => k.l)) + 6, RES = Math.min(...C.map(k => k.h)) - 6;
const candles = C.map(k => `<line x1="${k.x}" x2="${k.x}" y1="${k.h}" y2="${k.l}" stroke="${k.c < k.o ? '#19C37D' : '#F0475A'}" stroke-width="4"/><rect x="${k.x - 15}" y="${Math.min(k.o, k.c)}" width="30" height="${Math.max(6, Math.abs(k.c - k.o))}" rx="4" fill="${k.c < k.o ? '#19C37D' : '#F0475A'}"/>`).join('');

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Inter:wght@500;700&display=block">
<style>
*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;background:#05070A;overflow:hidden;position:relative;font-family:Outfit,Inter,sans-serif;color:#fff}
#glow{position:absolute;left:140px;top:560px;width:800px;height:1100px;border-radius:50%;background:radial-gradient(#22D3EE33,transparent 65%);filter:blur(30px)}
#top{position:absolute;left:60px;right:60px;top:170px;text-align:center}
.cap{display:inline-block;background:#fff;color:#0B0F14;font-weight:800;font-size:74px;line-height:1.15;padding:14px 30px;border-radius:22px;letter-spacing:-1px}
.cap b{color:#0B0F14;background:#F5B301;border-radius:12px;padding:0 10px}
#t2,#t3{position:absolute;left:0;right:0;top:0;opacity:0}
#phone{position:absolute;left:150px;top:520px;width:780px;height:1180px;border-radius:70px;background:#0B0F14;border:6px solid #2A3442;box-shadow:0 0 0 14px #111820;overflow:hidden}
#phone .hd{position:absolute;left:40px;top:48px;display:flex;align-items:center;gap:16px;font-weight:700;font-size:36px;color:#E6EDF3}
#phone .tm{position:absolute;right:40px;top:50px;font-size:32px;color:#8B98A9;font-family:Inter}
#chart{position:absolute;left:0;top:130px}
#ask{position:absolute;left:40px;right:40px;bottom:60px;height:110px;border-radius:55px;background:#121A24;border:3px solid #2A3442;display:flex;align-items:center;padding:0 36px;font-family:Inter;font-weight:500;font-size:40px;color:#E6EDF3}
#cur{display:inline-block;width:4px;height:46px;background:#22D3EE;margin-left:4px}
#ai{position:absolute;left:40px;right:40px;bottom:200px;border-radius:34px;background:#121A24;border:3px solid #22D3EE;padding:26px 32px;font-family:Inter;font-weight:500;font-size:36px;color:#E6EDF3;opacity:0}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
#react{position:absolute;left:40px;right:40px;top:1220px;text-align:center;opacity:0}
#react .cap{background:#F5B301;font-size:70px}
#end{position:absolute;inset:0;background:radial-gradient(circle at 50% 38%,#122033,#0B0F14 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 80px 200px;text-align:center;opacity:0}
#end svg{height:150px;width:auto}#end .tag{font-weight:700;font-size:62px;color:#E6EDF3}
#end .free{font-weight:800;font-size:56px;color:#19C37D}#end .url{font-weight:800;font-size:80px;color:#22D3EE}#end .note{color:#8B98A9;font-size:30px;font-family:Inter}
</style></head><body>
<div id="glow"></div>
<div id="top"><div id="t1"><span class="cap">POV: gece 3, grafiğe <b>“destek nerede?”</b> yazdın</span></div>
<div id="t2"><span class="cap">ve o an…</span></div>
<div id="t3"><span class="cap">2 saattir elle çizdiğin çizgiler:</span></div></div>
<div id="phone"><div class="hd"><svg width="44" height="44" viewBox="0 0 44 44"><circle cx="20" cy="24" r="14" fill="none" stroke="#22D3EE" stroke-width="6"/><circle cx="34" cy="10" r="5" fill="#19C37D"/></svg>BTC/USDT · 4s</div><div class="tm">03:00</div>
<svg id="chart" width="780" height="700" viewBox="0 0 900 700">${candles}
<g id="manual" opacity="0"><path d="M60 ${RES + 40} L300 ${RES - 30} L520 ${RES + 70} L840 ${RES - 10}" stroke="#8B98A9" stroke-width="5" fill="none" stroke-dasharray="10 12"/><path d="M60 ${SUP - 60} L420 ${SUP + 20} L840 ${SUP - 90}" stroke="#8B98A9" stroke-width="5" fill="none" stroke-dasharray="10 12"/><path d="M80 ${RES + 140} L820 ${SUP - 160}" stroke="#8B98A9" stroke-width="5" fill="none" stroke-dasharray="10 12"/></g>
<path id="sup" d="M40 ${SUP} H880" stroke="#19C37D" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
<path id="res" d="M40 ${RES} H880" stroke="#F0475A" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
<g id="lbl" opacity="0"><rect x="60" y="${SUP + 14}" width="170" height="54" rx="27" fill="#19C37D"/><text x="145" y="${SUP + 52}" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="32" fill="#0B0F14">destek</text>
<rect x="60" y="${RES - 68}" width="170" height="54" rx="27" fill="#F0475A"/><text x="145" y="${RES - 30}" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="32" fill="#0B0F14">direnç</text></g></svg>
<div id="ai">Fiyat bu iki seviyeden defalarca döndü. Çizdim.</div>
<div id="ask"><span id="q"></span><span id="cur"></span></div></div>
<div id="react"><span class="cap">ben bunu 2 saattir elle çiziyordum</span></div>
<div id="flash"></div>
<div id="end">${wordmark}<div class="tag">Grafiğe Türkçe sor, yapay zekâ çizsin.</div><div class="free">Çizim sınırsız ve ücretsiz</div><div class="url">gogili.app</div><div class="note">${DISCLAIMER}</div></div>
<script>
const $=i=>document.getElementById(i),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(t,a,b)=>1-(1-cl((t-a)/(b-a)))**3;
const Q='destek nerede?';
window.frame=t=>{
  // 0–2.6 sn: POV yazısı ilk karede; soru yazılır
  $('t1').style.opacity=t<2.9?1:0; $('q').textContent=Q.slice(0,Math.round(cl((t-0.5)/1.6)*Q.length));
  $('cur').style.opacity=(t<2.4&&Math.floor(t*3)%2===0)||t<2.1?1:0;
  // 2.6–3.0: "ve o an…" + titreşim; 3.0: flaş, çizgiler anında
  $('t2').style.opacity=t>=2.9&&t<4.6?1:0;
  const sh=t>2.6&&t<3.0?Math.sin(t*90)*10:0; $('phone').style.transform='translate('+sh+'px,0) scale('+(1+0.04*ease(t,3.0,3.3)*(t<4.6?1:0))+')';
  $('flash').style.opacity=t>=3&&t<3.35?(1-(t-3)/0.35)*0.85:0;
  $('sup').style.strokeDashoffset=1-ease(t,3.0,3.35); $('res').style.strokeDashoffset=1-ease(t,3.1,3.45);
  $('lbl').style.opacity=ease(t,3.3,3.6); $('ai').style.opacity=ease(t,3.6,3.9); $('ai').style.transform='translateY('+(1-ease(t,3.6,3.9))*30+'px)';
  // 4.6–7.2: elle çizilmiş dağınık çizgiler + tepki
  $('t3').style.opacity=t>=4.6&&t<7.3?1:0; $('manual').setAttribute('opacity',t>=4.6&&t<7.3?1:0);
  $('react').style.opacity=t>=5.2&&t<7.3?1:0; $('react').style.transform='rotate('+(t>=5.2&&t<5.6?Math.sin(t*60)*3:-2)+'deg) scale('+(0.8+0.2*ease(t,5.2,5.4))+')';
  // 7.3–9: kapanış
  $('end').style.opacity=ease(t,7.3,7.6);
};
window.frame(0);
</script></body></html>`;
await writeFile(`${OUT}/sahne.html`, html);

// ses: yalnız müzik (seslendirme yok)
const audio = `${OUT}/ses-izi.wav`, mp4 = `${OUT}/video.mp4`;
execFileSync('ffmpeg', audioArgs(DUR, null, audio, { music: 0.5 }));
const b = await chromium.launch();
try {
  const pg = await b.newPage({ viewport: { width: PROMO.w, height: PROMO.h }, deviceScaleFactor: 1 });
  await pg.setContent(html, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(PROMO.fps), '-c:v', 'mjpeg', '-i', '-', '-i', audio, '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))); });
  for (let f = 0; f < PROMO.fps * DUR; f++) { await pg.evaluate(t => window.frame(t), f / PROMO.fps);
    if (!ff.stdin.write(await pg.screenshot({ type: 'jpeg', quality: 92 }))) await once(ff.stdin, 'drain'); }
  ff.stdin.end(); await done;
} finally { await b.close(); }
console.log(`Video: ${mp4}, ${DUR} sn`);

// önizleme panosu (CI kaydına)
const ts = [0.2, 1.5, 2.8, 3.2, 3.9, 5.0, 6.2, 8.0], W = 270, cells = ts.map((t, i) => { const f = `${OUT}/k${i}.jpg`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', mp4, '-frames:v', '1', '-vf', `scale=${W}:-2`, f]); return f; });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...cells.flatMap(f => ['-i', f]), '-filter_complex', cells.map((_, i) => `[${i}]`).join('') + `hstack=inputs=${cells.length}`, '-frames:v', '1', '-q:v', '5', `${OUT}/pano.jpg`]);
const pb = (await readFile(`${OUT}/pano.jpg`)).toString('base64');
console.log('PANO-BASLA'); for (let i = 0; i < pb.length; i += 4000) console.log('P:' + pb.slice(i, i + 4000)); console.log('PANO-BITTI');

// açıklama ve gönderim
const tt = ['POV: gece 3, grafiğe "destek nerede?" yazdın.', 'Gogili\'de grafiğe Türkçe sor, yapay zekâ üstüne çizsin. Çizim sınırsız ve ücretsiz; yeni üyelere ilk ay Pro hediye, günde 50 soru, kart istenmez. Link profilde.',
  'Sen kaç saattir elle çiziyorsun? Yorumlara yaz.', DISCLAIMER, '', '#pov #kripto #yapayzeka #trader #grafik'].join('\n');
await writeFile(`${OUT}/metin-tiktok.txt`, tt); console.log('\nTikTok:\n' + tt);
async function tg(method, chat, fields = {}, file) {
  const fd = new FormData(); fd.set('chat_id', chat); for (const [k, v] of Object.entries(fields)) fd.set(k, String(v));
  if (file) fd.set(file.field, new Blob([file.data], { type: file.type }), file.name);
  const j = await (await fetch(`https://api.telegram.org/bot${env('TG_BOT_TOKEN')}/${method}`, { method: 'POST', body: fd })).json().catch(() => ({}));
  if (!j.ok) throw new Error(`Telegram ${method}: ` + (j.description ?? '?'));
}
const me = env('TG_OZEL_CHAT_ID');
if (env('SEND') !== '1') console.log('Gönderim kapalı (SEND=1 değil): yalnızca üretildi.');
else if (env('SADECE_OZEL') !== '1') console.log('::warning::POV denemesi yalnız özel sohbete gider; SADECE_OZEL=1 değil, gönderilmedi.');
else if (!me || !env('TG_BOT_TOKEN')) console.log('::warning::TG_BOT_TOKEN ve TG_OZEL_CHAT_ID yok; gönderilmedi.');
else {
  await tg('sendVideo', me, { caption: 'POV espri denemesi (9 sn, seslendirme yok: popüler sesi TikTok\'ta ekle). Sıradaki mesaj TikTok açıklaması.', width: PROMO.w, height: PROMO.h, supports_streaming: true },
    { field: 'video', data: await readFile(mp4), type: 'video/mp4', name: 'gogili-pov.mp4' });
  await tg('sendMessage', me, { text: tt });
  console.log('POV videosu ve açıklaması özel sohbete gönderildi.');
}
