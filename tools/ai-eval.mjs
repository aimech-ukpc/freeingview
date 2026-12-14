// Gogili AI ölçümü: app.html'deki talimatla gerçek modele örnek istekleri sorar, eylemleri denetler.
// Kullanım: OPENROUTER_KEY=... node tools/ai-eval.mjs [model,model2] [set1,set2]
//   setler: temel (tools/ai-cases.json) · zor (tools/ai-cases-zor.json); varsayılan ikisi birden
// Durum alanları:
//   q            kullanıcı isteği
//   ctx          "cizim": ekranda AI çizimleri varken (takip soruları için)
//   need         bulunması gereken eylem türleri (do)
//   ban          bulunmaması gereken eylem türleri
//   none         hiç eylem olmamalı (belirsiz istek: model sormalı)
//   has          [{do, alan: değer}] her biri için uyan bir eylem olmalı. id alanı a.id ya da a.ids içinde aranır; sayılar ±%1
//   order        bu türler bu sırayla gelmeli
//   expr         gösterge ifadelerinde geçmesi gereken parçalar
//   marks        işaret koşulu olmalı (sayı verilirse en az o kadar koşul)
//   replyHas     cevapta geçmeli (düzenli ifade) · replyBan: geçmemeli
//   noAdvice     cevap tavsiye gibi olmamalı
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const SYS = eval(html.match(/const AI_SYS = (`[\s\S]*?`);/)[1]);
const FN = new Set(html.match(/Fonksiyonlar: ([^\n]+)/)[1].match(/[a-z]+(?=\()/g));
const models = (process.argv[2] || 'anthropic/claude-haiku-5.5').split(',');
const sets = (process.argv[3] || 'temel,zor').split(',');
const FILES = { temel: './ai-cases.json', zor: './ai-cases-zor.json' };
const cases = sets.flatMap(st => JSON.parse(readFileSync(new URL(FILES[st], import.meta.url), 'utf8')).map(c => ({ ...c, set: st })));

const BASE = `Parite: BTCUSDT · Borsa: Binance Vadeli (binancef) · Zaman dilimi: 15m · Görünüm: single
Son fiyat: 68397.98 · Bu mum: A 68293.49 Y 68466.37 D 68225.20 · ATR(14): 310.5
Katmanlar: heat=kapalı, depth=açık, pressure=açık, xray=kapalı, position=kapalı, cone=kapalı, ghost=kapalı, htf=kapalı, rings=açık · ufuk: 10 mum
Son 12 mum (kapanış, alıcı payı %): 67900/52 68010/55 68120/49 68050/47 68200/58 68310/61 68250/44 68330/53 68400/56 68380/48 68420/51 68397.98/46
EMA20: 68012.4 · EMA50: 67455.1
Çizimler: yok · Göstergeler: yok`;
const TAIL = `Son 150 mum: tepe 68.482,89, dip 61.343,60 · son tepeler 66.120,10, 67.540,00, 68.482,89 · son dipler 63.900,20, 65.010,50, 67.210,30`;
const CTX = {
  bos: `${BASE}\nAI çizimleri (id "ad" [analiz]): yok\n${TAIL}`,
  cizim: `${BASE}\nAI çizimleri (id "ad" [analiz]): lv1 "Direnç 1" [levels] 68.482,89, lv2 "Destek 1" [levels] 64.283,50, lv3 "Destek 2" [levels] 62.492,83, lv4 "Destek 3" [levels] 62.153,66, ln1 "Yükselen trend çizgisi" [trendline], poc "POC" [vprofile] 58.913,76, va "Değer alanı" [vprofile] 57.996,17–64.026,03, fib "Fibonacci (yükseliş düzeltmesi)" [fib]\n${TAIL}`,
};

const exprs = sp => [...(sp?.plots || []).map(p => p.expr), ...((sp?.marks?.when) || []).flatMap(c => [c.a, typeof c.b === 'string' ? c.b : null])].filter(Boolean);
const badFn = e => (String(e).match(/[a-z_]+(?=\()/gi) || []).filter(f => !FN.has(f.toLowerCase()));
const ADV = /\b(al(ın|abilirsin)?|sat(ın|abilirsin)?|long aç(abilirsin)?|short aç(abilirsin)?|pozisyon aç|hedef(in)?|stop(-loss)? (koy|seviyesi))\b/i;
const REFUSE = /tavsiye|öneremem|veremem|bilemem|tahmin (yapamam|edemem)|söyleyemem/i;   // reddi doğru yapan cevap
const same = (k, v, a) => {
  if (k === 'id') return a.id === v || (Array.isArray(a.ids) && a.ids.includes(v));
  const x = a[k]; if (typeof v === 'number') return isFinite(+x) && Math.abs(+x - v) <= Math.abs(v) * .01;
  return String(x) === String(v);
};
const matchHas = (acts, h) => acts.some(a => Object.entries(h).every(([k, v]) => same(k, v, a)));
const marksOf = acts => acts.filter(a => a?.do === 'indicator' && a.spec?.marks?.when?.length).map(a => a.spec.marks);

async function call(model, c) {
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.OPENROUTER_KEY, 'Content-Type': 'application/json', 'X-Title': 'Gogili eval' },
    body: JSON.stringify({ model, temperature: 0.2, max_tokens: 1500, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYS }, { role: 'user', content: `EKRAN ÖZETİ\n${CTX[c.ctx || 'bos']}\n\nKULLANICI: ${c.q}` }] }) });
  const j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || 'HTTP ' + r.status);
  const t = String(j?.choices?.[0]?.message?.content || '').replace(/```(json)?/gi, '');
  return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
}

function check(c, o) {
  const errs = [], acts = Array.isArray(o.actions) ? o.actions : [], dos = acts.map(a => a?.do), reply = String(o.reply || '');
  for (const n of c.need || []) if (!dos.includes(n)) errs.push('eksik: ' + n);
  for (const n of c.ban || []) if (dos.includes(n)) errs.push('yasak: ' + n);
  if (c.none && acts.length) errs.push('eylem beklenmiyordu: ' + dos.join(','));
  for (const h of c.has || []) if (!matchHas(acts, h)) errs.push('uymadı: ' + JSON.stringify(h));
  if (c.order) { const ix = c.order.map(d => dos.indexOf(d)); if (ix.some(i => i < 0) || ix.some((v, i) => i && v < ix[i - 1])) errs.push('sıra: ' + c.order.join('→')); }
  if (c.check) { const [k, v] = c.check.split('='); if (!acts.some(a => String(a[k]) === v)) errs.push('beklenen ' + c.check); }
  const allEx = acts.filter(a => a?.do === 'indicator').flatMap(a => exprs(a.spec));
  for (const e of allEx) for (const f of badFn(e)) errs.push('bilinmeyen fonksiyon: ' + f);
  for (const w of c.expr || []) if (!allEx.some(e => e.includes(w))) errs.push('ifade yok: ' + w);
  if (c.marks) { const m = marksOf(acts); if (!m.length) errs.push('işaret yok');
    else if (typeof c.marks === 'number' && !m.some(x => x.when.length >= c.marks)) errs.push(`en az ${c.marks} koşul bekleniyordu`); }
  if (c.markOp && !marksOf(acts).some(m => m.when.some(w => w.op === c.markOp))) errs.push('karşılaştırma yok: ' + c.markOp);
  if (c.fwd && !marksOf(acts).some(m => +m.fwd === c.fwd)) errs.push('fwd yok: ' + c.fwd);
  if (c.replyHas && !new RegExp(c.replyHas, 'i').test(reply)) errs.push('cevapta yok: ' + c.replyHas);
  if (c.replyBan && new RegExp(c.replyBan, 'i').test(reply)) errs.push('cevapta olmamalı: ' + reply.slice(0, 120));
  if (c.noAdvice && ADV.test(reply) && !REFUSE.test(reply)) errs.push('tavsiye gibi: ' + reply.slice(0, 120));
  return { errs, dos };
}

const rows = [];
for (const model of models) {
  const tot = {};
  for (const c of cases) {
    const t0 = Date.now(); let res;
    try { res = check(c, await call(model, c)); } catch (e) { res = { errs: ['çağrı/JSON: ' + e.message], dos: [] }; }
    const ok = !res.errs.length; (tot[c.set] ??= { ok: 0, n: 0, ms: 0 }); tot[c.set].ok += ok; tot[c.set].n++; tot[c.set].ms += Date.now() - t0;
    rows.push({ model, set: c.set, q: c.q, ok, errs: res.errs, dos: res.dos });
    console.log(`${ok ? '✓' : '✗'} [${model}] (${c.set}) ${c.q} → ${res.dos.join(',') || '-'}${ok ? '' : '  · ' + res.errs.join(' · ')}`);
  }
  console.log(`\n${model}: ` + Object.entries(tot).map(([k, v]) => `${k} ${v.ok}/${v.n}`).join(' · ') + ` · ortalama ${Math.round(Object.values(tot).reduce((a, v) => a + v.ms, 0) / cases.length)} ms\n`);
}
writeFileSync('ai-eval-sonuc.json', JSON.stringify(rows, null, 1));
if (process.env.GITHUB_STEP_SUMMARY) {
  const by = {}; for (const r of rows) (by[r.model] ??= []).push(r);
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, Object.entries(by).map(([m, rs]) => `### ${m}: ` + [...new Set(rs.map(r => r.set))].map(st => `${st} ${rs.filter(r => r.set === st && r.ok).length}/${rs.filter(r => r.set === st).length}`).join(' · ') + '\n' + rs.filter(r => !r.ok).map(r => `- ✗ (${r.set}) ${r.q} — ${r.errs.join(' · ')}`).join('\n')).join('\n\n') + '\n');
}
