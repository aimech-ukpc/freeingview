// Akış süzgeci doğrulaması: kayıtlı saniyelik akıştan (flow_1s) "kalıcı bant, sonraki fiyatı ham akıştan daha iyi açıklıyor mu?" sorusu.
// Kullanım: SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… deno run --allow-net --allow-env akis-dogrula.ts [gün=7] [parite,parite]
// Ölçüt ve eşikler: docs/akis-suzgeci.md
import { toSeries, type SecRow } from './recorder.ts';
import { samples, icReport, coherence, BANDS } from './spectral.ts';

export const H = [300, 900];
export function verdict(rep: Record<string, Record<string, ReturnType<typeof icReport>>>): { pass: boolean; why: string } {
  /* geçer: 15 dk ufkunda "lo" IC'si en az 0,03, ham IC'den en az 0,02 yüksek, t ≥ 2 ve günlerin ≥ %65'inde pozitif — paritelerin çoğunda */
  const syms = Object.keys(rep), ok = syms.filter(s => { const lo = rep[s]['lo@900'], raw = rep[s]['raw@900'];
    return lo && raw && lo.ic >= .03 && lo.ic - raw.ic >= .02 && lo.t >= 2 && lo.pos >= .65; });
  return { pass: syms.length > 0 && ok.length >= Math.ceil(syms.length * .6), why: `${ok.length}/${syms.length} paritede ölçüt sağlandı (${ok.join(', ') || 'hiçbiri'})` };
}
export function analyse(rows: SecRow[]) {
  const { t0, net, px } = toSeries(rows), S = samples(net, px, t0, 512, 60, H), out: Record<string, ReturnType<typeof icReport>> = {};
  for (const f of ['raw', 'hi', 'mid', 'lo'] as const) for (const h of H) out[`${f}@${h}`] = icReport(S, f, h);
  /* koherans: net akış ile 1 sn log getiri arasında, bant bant */
  const ret = new Float64Array(px.length); for (let i = 1; i < px.length; i++) ret[i] = px[i] > 0 && px[i - 1] > 0 ? Math.log(px[i] / px[i - 1]) : 0;
  return { n: S.length, ic: out, coh: coherence(net, ret, 512) };
}

if (import.meta.main) {
  const U = Deno.env.get('SUPABASE_URL'), K = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); if (!U || !K) { console.error('SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli'); Deno.exit(1); }
  const days = +(Deno.args[0] ?? 7), since = new Date(Date.now() - days * 864e5).toISOString();
  const syms = (Deno.args[1] ?? 'BTCUSDT,ETHUSDT,SOLUSDT,XRPUSDT,DOGEUSDT').split(','), rep: Record<string, Record<string, ReturnType<typeof icReport>>> = {};
  const f2 = (v: number) => isFinite(v) ? v.toFixed(3) : '—';
  for (const sym of syms) {
    const rows: SecRow[] = []; for (let off = 0; ; off += 1000) {
      const r = await fetch(`${U}/rest/v1/flow_1s?sym=eq.${sym}&t=gte.${since}&order=t&select=sym,t,b,s,n,c&limit=1000&offset=${off}`, { headers: { apikey: K, Authorization: 'Bearer ' + K } });
      if (!r.ok) throw new Error(sym + ' HTTP ' + r.status); const j = await r.json(); for (const x of j) rows.push({ ...x, t: Date.parse(x.t) }); if (j.length < 1000) break; }
    const a = analyse(rows); rep[sym] = a.ic;
    console.log(`\n${sym}: ${rows.length} dakika, ${a.n} örnek`);
    console.log('  özellik   ufuk   IC      t     pozitif gün');
    for (const k of Object.keys(a.ic)) { const v = a.ic[k]; console.log(`  ${k.padEnd(10)} ${f2(v.ic).padStart(6)}  ${f2(v.t).padStart(6)}  ${isFinite(v.pos) ? Math.round(v.pos * 100) + '%' : '—'} (${v.days} gün)`); }
    console.log('  koherans (akış ↔ fiyat): ' + BANDS.map(b => `${b.name} ${f2(a.coh[b.id])}`).join(' · '));
  }
  const v = verdict(rep); console.log(`\nSONUÇ: ${v.pass ? 'GEÇTİ' : 'GEÇMEDİ'} — ${v.why}`);
}
