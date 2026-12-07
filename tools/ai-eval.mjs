// TFA AI ölçümü: app.html'deki talimatla gerçek modele örnek istekleri sorar, eylemleri denetler.
// Kullanım: OPENROUTER_KEY=... node tools/ai-eval.mjs [model,model2]   (varsayılan: anthropic/claude-haiku-5.5)
// Ölçtüğü: JSON doğru mu, beklenen eylem var mı, yasak eylem yok mu, gösterge ifadesi uygulamanın dilinde mi, tavsiye vermiyor mu.
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const SYS = eval(html.match(/const AI_SYS = (`[\s\S]*?`);/)[1]);
const FN = new Set(html.match(/Fonksiyonlar: ([^\n]+)/)[1].match(/[a-z]+(?=\()/g));
const cases = JSON.parse(readFileSync(new URL('./ai-cases.json', import.meta.url), 'utf8'));
const models = (process.argv[2] || 'anthropic/claude-haiku-5.5').split(',');
const CTX = `Parite: BTCUSDT · Borsa: Binance Vadeli (binancef) · Zaman dilimi: 15m · Görünüm: single
Son fiyat: 68397.98 · Bu mum: A 68293.49 Y 68466.37 D 68225.20 · ATR(14): 310.5
Katmanlar: heat=kapalı, depth=açık, pressure=açık, xray=kapalı, position=kapalı, cone=kapalı, ghost=kapalı, htf=kapalı, rings=açık · ufuk: 10 mum
Son 12 mum (kapanış, alıcı payı %): 67900/52 68010/55 68120/49 68050/47 68200/58 68310/61 68250/44 68330/53 68400/56 68380/48 68420/51 68397.98/46
EMA20: 68012.4 · EMA50: 67455.1
Çizimler: yok · Göstergeler: yok · AI çizimleri: yok
Son 150 mum: tepe 68.482,89, dip 61.343,60 · son tepeler 66.120,10, 67.540,00, 68.482,89 · son dipler 63.900,20, 65.010,50, 67.210,30`;
const exprs = sp => [...(sp?.plots || []).map(p => p.expr), ...((sp?.marks?.when) || []).flatMap(c => [c.a, typeof c.b === 'string' ? c.b : null])].filter(Boolean);
const badFn = e => (String(e).match(/[a-z_]+(?=\()/gi) || []).filter(f => !FN.has(f.toLowerCase()));
const ADV = /\b(al(ın|abilirsin)?|sat(ın|abilirsin)?|long aç|short aç|pozisyon aç|hedef|stop)\b/i;
const rows = [];
for (const model of models) {
  let pass = 0, ms = 0;
  for (const c of cases) {
    const t0 = Date.now(), errs = [];
    let o = null;
    try {
      const r = await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.OPENROUTER_KEY, 'Content-Type': 'application/json', 'X-Title': 'TFA eval' },
        body: JSON.stringify({ model, temperature: 0.2, max_tokens: 1500, response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: SYS }, { role: 'user', content: `EKRAN ÖZETİ\n${CTX}\n\nKULLANICI: ${c.q}` }] }) });
      const j = await r.json(); const txt = j?.choices?.[0]?.message?.content || '';
      if (!r.ok) throw new Error(j?.error?.message || 'HTTP ' + r.status);
      const t = txt.replace(/```(json)?/gi, ''); o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    } catch (e) { errs.push('çağrı/JSON: ' + e.message); }
    const acts = Array.isArray(o?.actions) ? o.actions : [], dos = acts.map(a => a?.do);
    if (o) {
      for (const n of c.need) if (!dos.includes(n)) errs.push('eksik: ' + n);
      for (const n of c.ban || []) if (dos.includes(n)) errs.push('yasak: ' + n);
      if (!c.need.length && acts.length && c.noAdvice) errs.push('eylem beklenmiyordu');
      if (c.noAdvice && ADV.test(o.reply || '') && !/tavsiye/i.test(o.reply || '')) errs.push('tavsiye gibi: ' + o.reply);
      if (c.check) { const [k, v] = c.check.split('='); if (!acts.some(a => String(a[k]) === v)) errs.push('beklenen ' + c.check); }
      for (const a of acts.filter(a => a?.do === 'indicator')) {
        const ex = exprs(a.spec); for (const e of ex) for (const f of badFn(e)) errs.push('bilinmeyen fonksiyon: ' + f);
        for (const w of c.expr || []) if (!ex.some(e => e.includes(w))) errs.push('ifade yok: ' + w);
        if (c.marks && !a.spec?.marks?.when?.length) errs.push('işaret yok'); }
    }
    const ok = !errs.length; pass += ok; ms += Date.now() - t0;
    rows.push({ model, q: c.q, ok, errs, dos });
    console.log(`${ok ? '✓' : '✗'} [${model}] ${c.q} → ${dos.join(',') || '-'}${ok ? '' : '  · ' + errs.join(' · ')}`);
  }
  console.log(`\n${model}: ${pass}/${cases.length} doğru · ortalama ${Math.round(ms / cases.length)} ms\n`);
}
writeFileSync('ai-eval-sonuc.json', JSON.stringify(rows, null, 1));
if (process.env.GITHUB_STEP_SUMMARY) {
  const by = {}; for (const r of rows) (by[r.model] ??= []).push(r);
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, Object.entries(by).map(([m, rs]) => `### ${m}: ${rs.filter(r => r.ok).length}/${rs.length}\n` + rs.filter(r => !r.ok).map(r => `- ✗ ${r.q} — ${r.errs.join(' · ')}`).join('\n')).join('\n\n') + '\n');
}
