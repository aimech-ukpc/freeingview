// OpenRouter'daki güncel modellerden JSON modu destekleyen ucuzları listeler (en yeni önce).
// Kullanım: node tools/or-models.mjs [azami $/1M girdi, varsayılan 1]
const max = Number(process.argv[2] ?? 1);
const j = await (await fetch('https://openrouter.ai/api/v1/models')).json();
const rows = j.data
  .filter(m => (m.supported_parameters || []).includes('response_format') && +m.pricing?.prompt > 0 && +m.pricing.prompt * 1e6 <= max)
  .map(m => ({ id: m.id, inp: +m.pricing.prompt * 1e6, out: +m.pricing.completion * 1e6, created: new Date(m.created * 1000).toISOString().slice(0, 10) }))
  .sort((a, b) => b.created.localeCompare(a.created));
for (const r of rows.slice(0, 60)) console.log(`MODEL ${r.id.padEnd(48)} girdi ${r.inp.toFixed(3)} · çıktı ${r.out.toFixed(3)} USD/1M · ${r.created}`);
for (const p of ['google/', 'openai/', 'anthropic/', 'deepseek/', 'qwen/', 'mistralai/', 'x-ai/']) {
  const m = rows.filter(r => r.id.startsWith(p)).slice(0, 3).map(r => r.id);
  if (m.length) console.log(`EN YENİ ${p} ${m.join(', ')}`);
}
