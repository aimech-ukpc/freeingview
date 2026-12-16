// İşlem bandını indirir ve özetler (iç araştırma). Kullanım:
//   SUPABASE_SERVICE_ROLE_KEY=… deno run --allow-net --allow-env bant-oku.ts            → dosya listesi
//   SUPABASE_SERVICE_ROLE_KEY=… deno run --allow-net --allow-env bant-oku.ts BTCUSDT 2026-12-15 10   → o saatin özeti
// BANT_URL (varsayılan https://gogili-worker.fly.dev)
import { gunzip, parseCsv } from './tape.ts';
export function summary(r: ReturnType<typeof parseCsv>) {
  const n = r.T.length; if (!n) return { n: 0 };
  const dt: number[] = []; for (let i = 1; i < n; i++) dt.push(r.T[i] - r.T[i - 1]); dt.sort((x, y) => x - y);
  let buy = 0, sell = 0; for (let i = 0; i < n; i++) { const usd = r.p[i] * r.q[i]; if (r.m[i]) sell += usd; else buy += usd; }
  let miss = 0; for (let i = 1; i < n; i++) if (r.a[i] > r.a[i - 1] + 1) miss += r.a[i] - r.a[i - 1] - 1;
  const span = (r.T[n - 1] - r.T[0]) / 1000;
  return { n, span_s: Math.round(span), rate_per_s: +(n / Math.max(1, span)).toFixed(2), buy_share: +(buy / (buy + sell)).toFixed(4),
    dt_ms: { p50: dt[dt.length >> 1] ?? 0, p90: dt[Math.floor(dt.length * .9)] ?? 0, max: dt[dt.length - 1] ?? 0 }, missing_ids: miss, bad_lines: r.bad };
}
if (import.meta.main) {
  const K = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), U = Deno.env.get('BANT_URL') ?? 'https://gogili-worker.fly.dev';
  if (!K) { console.error('SUPABASE_SERVICE_ROLE_KEY gerekli'); Deno.exit(1); }
  const H = { authorization: 'Bearer ' + K }, [sym, day, hh] = Deno.args;
  if (!sym) { console.log(JSON.stringify(await (await fetch(U + '/tape', { headers: H })).json(), null, 2)); Deno.exit(0); }
  let r = await fetch(`${U}/tape/${sym}/${day}/${hh}.csv.gz`, { headers: H }), text = '';
  if (r.ok) text = await gunzip(new Uint8Array(await r.arrayBuffer())); else { r = await fetch(`${U}/tape/${sym}/${day}/${hh}.csv`, { headers: H }); if (!r.ok) { console.error('dosya yok'); Deno.exit(1); } text = await r.text(); }
  const q = await (await fetch(`${U}/tape/${sym}/${day}/${hh}.json`, { headers: H })).json().catch(() => null);
  console.log(JSON.stringify({ sym, day, hour: hh, summary: summary(parseCsv(text)), quality: q }, null, 2));
}
