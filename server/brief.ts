// Günlük brifing: parite başına ölçüm özeti (saf hesap) + AI'ın bunu 3–5 cümleye çevirmesi.
// SPK dili: yalnızca ölçüm, al/sat yok, geçmiş istatistiği varsa uyarı.
import type { Bar } from './scan.ts';
import '../expr.js';
const TFAExpr = (globalThis as any).TFAExpr;

export type Metric = { sym: string; px: number; ch24: number; trend4h: 'yükseliş' | 'düşüş' | 'yatay'; buy3: number | null; hi: number; lo: number; near_up: number | null; near_dn: number | null; funding?: number; oi24?: number };

/* h1: son 200 saatlik mum, h4: son 200 dört saatlik mum */
export function metrics(sym: string, h1: Bar[], h4: Bar[], extra: { funding?: number; oi24?: number } = {}): Metric {
  const n = h1.length, px = h1[n - 1].close, d0 = h1[Math.max(0, n - 25)].close;
  const X = TFAExpr.create(() => ({ bars: h4 })), c = new Map(), e20 = X.evalSeries('ema(20)', c), e50 = X.evalSeries('ema(50)', c), m = h4.length - 1;
  const trend4h = e20[m] == null || e50[m] == null ? 'yatay' : Math.abs(e20[m] / e50[m] - 1) < .002 ? 'yatay' : e20[m] > e50[m] ? 'yükseliş' : 'düşüş';
  const last3 = h1.slice(-3), vol = last3.reduce((s, b) => s + b.volume, 0), tb = last3.reduce((s, b) => s + (b.tb ?? 0), 0);
  // son 200 saatte dönüş noktaları (sağ/sol 4 mum), fiyata en yakın üst ve alt
  const piv: number[] = [];
  for (let i = 4; i < n - 4; i++) { const w = h1.slice(i - 4, i + 5); if (w.every(b => b.high <= h1[i].high)) piv.push(h1[i].high); if (w.every(b => b.low >= h1[i].low)) piv.push(h1[i].low); }
  const up = piv.filter(p => p > px).sort((a, b) => a - b)[0] ?? null, dn = piv.filter(p => p < px).sort((a, b) => b - a)[0] ?? null;
  return { sym, px, ch24: (px / d0 - 1) * 100, trend4h, buy3: vol && last3.every(b => b.tb != null) ? Math.round(tb / vol * 100) : null, hi: Math.max(...h1.slice(-24).map(b => b.high)), lo: Math.min(...h1.slice(-24).map(b => b.low)), near_up: up, near_dn: dn, ...extra };
}

const f = (v: number) => (v >= 0 ? '+' : '−') + '%' + Math.abs(v).toFixed(2).replace('.', ',');
export function metricLine(m: Metric): string {
  return [`${m.sym}: ${m.px}`, `24s ${f(m.ch24)}`, `4 saatlik eğilim ${m.trend4h}`, m.buy3 != null ? `son 3 saat alıcı payı %${m.buy3}` : '',
    m.near_up ? `en yakın üst dönüş noktası ${m.near_up} (${f((m.near_up / m.px - 1) * 100)})` : '', m.near_dn ? `en yakın alt dönüş noktası ${m.near_dn} (${f((m.near_dn / m.px - 1) * 100)})` : '',
    m.funding != null ? `fonlama ${f(m.funding * 100)}` : '', m.oi24 != null ? `açık pozisyon 24s ${f(m.oi24)}` : ''].filter(Boolean).join(' · ');
}

export const BRIEF_SYS = `Sen Gogili'nin sabah brifingini yazarsın. Türkçe, sade, en fazla 5 kısa cümle.
Yalnızca verilen ölçümleri kullan, rakam uydurma. Al/sat, hedef, stop, "fırsat" gibi tavsiye ya da tahmin YOK.
Her parite için en dikkat çekici 1 ölçümü söyle; pariteler arasında ortak bir durum varsa (ör. hepsi 4 saatlikte düşüşte) onu başa yaz.
Düz metin döndür, JSON değil.`;

export async function writeBrief(ms: Metric[], key: string, models: string[]): Promise<{ text: string; model: string }> {
  const user = 'ÖLÇÜMLER\n' + ms.map(metricLine).join('\n');
  let last = '';
  for (const model of models) {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(45000),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'X-Title': 'Gogili brifing' },
      body: JSON.stringify({ model, temperature: 0.2, max_tokens: 500, messages: [{ role: 'system', content: BRIEF_SYS }, { role: 'user', content: user }] }) }).catch(e => ({ ok: false, status: 0, json: async () => ({ error: { message: String(e) } }) }) as any);
    const j = await r.json().catch(() => ({})); const t = j?.choices?.[0]?.message?.content;
    if (r.ok && t) return { text: String(t).trim().slice(0, 3500) + '\n\nGogili ölçer, yatırım tavsiyesi vermez.', model: j.model ?? model };
    last = `${model}: ${j?.error?.message ?? r.status}`;
  }
  throw new Error(last);
}
