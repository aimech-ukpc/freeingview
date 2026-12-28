/* Yayın paketi: node tools/yayin.mjs → dist/. Yalnızca aşağıdaki listede olan dosyalar yayınlanır; betik ve stiller sıkıştırılır, açıklamalar ve iç adlar silinir.
   Yeni bir sayfa ya da dosya eklenince LISTE'ye de eklenmeli; sayfaların istediği yerel dosya pakette yoksa derleme hata verir. */
import fs from 'fs'; import path from 'path'; import { transformSync } from 'esbuild';
const K = path.resolve(import.meta.dirname, '..'), D = path.join(K, 'dist');
const SAYFA = ['404', 'ai', 'app', 'frekans', 'gizlilik', 'hesap', 'index', 'izleme', 'kosullar', 'lab', 'likidasyon', 'yeni', 'yonetim'].map(x => x + '.html');
const BETIK = ['config.js', 'expr.js', 'nav.js', 'sw.js'], AYNEN = ['manifest.json', 'robots.txt', 'sitemap.xml', 'NOTICE', 'icons', 'img', 'vendor'];
const js = (s, ic) => transformSync(ic ? `(()=>{${s}\n})()` : s, { loader: 'js', minify: true, target: 'es2022', charset: 'utf8', legalComments: 'none' }).code.trim().replace(/<\/script/gi, '<\\/script');
const css = s => transformSync(s, { loader: 'css', minify: true, charset: 'utf8', legalComments: 'none' }).code.trim();
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
for (const f of AYNEN) fs.cpSync(path.join(K, f), path.join(D, f), { recursive: true });
for (const f of BETIK) fs.writeFileSync(path.join(D, f), js(fs.readFileSync(path.join(K, f), 'utf8'), false));
fs.writeFileSync(path.join(D, '_redirects'), '/ /index.html 200\n');   // html_handling "none" kök adresi kendiliğinden index.html'e bağlamaz
let once = 0, sonra = 0; const eksik = [];
for (const f of SAYFA) {
  const s = fs.readFileSync(path.join(K, f), 'utf8'), parca = [], sakla = x => `\0${parca.push(x) - 1}\0`;
  const o = s.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (m, a, b) => sakla(b.trim() && !/type="application\/(ld\+)?json"/.test(a) ? `<script${a}>${js(b, true)}</script>` : m))
    .replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (m, a, b) => sakla(`<style${a}>${css(b)}</style>`)).replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s*\n/g, '\n').replace(/\0(\d+)\0/g, (m, i) => parca[i]);
  for (const m of o.matchAll(/<(?:script|link|img|a|iframe|source)\b[^>]*?\s(?:src|href)="([^"#?]+)/g)) if (!/^([a-z]+:|\/\/|\$)/i.test(m[1]) && !m[1].includes('${') && !fs.existsSync(path.join(m[1].startsWith('/') ? D : path.dirname(path.join(D, f)), m[1])) && !SAYFA.includes(m[1].replace(/^\.?\//, '')) && m[1] !== '/' && m[1] !== './') eksik.push(`${f}: ${m[1]}`);
  fs.writeFileSync(path.join(D, f), o); once += s.length; sonra += o.length;
}
for (const m of fs.readFileSync(path.join(D, 'sw.js'), 'utf8').matchAll(/["'`]\.\/([\w./-]+)["'`]/g)) if (!fs.existsSync(path.join(D, m[1]))) eksik.push('sw.js: ' + m[1]);
if (eksik.length) { console.error('Pakette olmayan dosya isteniyor:\n' + [...new Set(eksik)].join('\n')); process.exit(1); }
console.log(`dist hazır: ${SAYFA.length} sayfa, ${Math.round(once / 1024)} → ${Math.round(sonra / 1024)} KB`);
