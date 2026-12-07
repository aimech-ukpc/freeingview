// Akış alarmı kural motoru. Saf: olay gelir, tetiklenen kurallar döner. Bekleme süresinin asıl sahibi veritabanı (flow_fire);
// burada yalnızca aynı kuralı saniyeler içinde tekrar tekrar veritabanına sormamak için kısa bir yerel fren var.
import type { Ev, Ex } from './events.ts';

export type Rule = { id: string; user_id: string; ex: Ex; sym: string; kind: 'liq' | 'liq_sum' | 'move' | 'funding' | 'oi' | 'oi_regime'; params: Record<string, any>; cool_min: number; fired_at?: string | null };
export type Hit = { rule: Rule; title: string; body: string; detail: Record<string, unknown> };

const pct = (v: number) => (v >= 0 ? '+' : '−') + '%' + Math.abs(v).toFixed(2).replace('.', ',');
const usd = (v: number) => v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace('.', ',') + ' mn' : '$' + Math.round(v / 1e3) + ' bin';
const fmtP = (p: number) => p >= 1000 ? p.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : p.toPrecision(5).replace('.', ',');
const QUAD: Record<string, string> = { '++': 'long girişi (fiyat ↑, OI ↑)', '-+': 'short girişi (fiyat ↓, OI ↑)', '--': 'long çıkışı (fiyat ↓, OI ↓)', '+-': 'short kapanışı (fiyat ↑, OI ↓)' };

export class Engine {
  private byKey = new Map<string, Rule[]>();
  private px = new Map<string, { ts: number; px: number }[]>();          // son 15 dk fiyat (saniyelik seyreltilmiş)
  private liq = new Map<string, { ts: number; usd: number; side: string }[]>();
  private oi = new Map<string, { ts: number; oi: number; px: number }[]>(); // son 4 saat
  private quad = new Map<string, string>();
  private brake = new Map<string, number>();
  constructor(private now = () => Date.now()) {}

  setRules(rules: Rule[]) { this.byKey.clear(); for (const r of rules) { const k = r.ex + ':' + r.sym; (this.byKey.get(k) ?? this.byKey.set(k, []).get(k)!).push(r); } }
  keys() { return [...this.byKey.keys()]; }
  symsFor(ex: Ex, kinds?: Rule['kind'][]) { const s = new Set<string>(); for (const [k, rs] of this.byKey) if (k.startsWith(ex + ':') && (!kinds || rs.some(r => kinds.includes(r.kind)))) s.add(k.slice(ex.length + 1)); return [...s]; }

  on(ev: Ev): Hit[] {
    const k = ev.ex + ':' + ev.sym, rules = this.byKey.get(k); this.remember(k, ev);
    if (!rules) return [];
    const out: Hit[] = [];
    for (const r of rules) { const h = this.test(r, ev, k); if (h && this.free(r)) out.push(h); }
    return out;
  }

  private remember(k: string, ev: Ev) {
    const cut = (arr: any[], ms: number) => { const t0 = ev.ts - ms; let i = 0; while (i < arr.length && arr[i].ts < t0) i++; if (i) arr.splice(0, i); };
    if (ev.t === 'px') { const a = this.px.get(k) ?? this.px.set(k, []).get(k)!; const l = a[a.length - 1];
      if (!l || ev.ts - l.ts >= 1000) a.push({ ts: ev.ts, px: ev.px }); else l.px = ev.px; cut(a, 15 * 60e3); }
    else if (ev.t === 'liq') { const a = this.liq.get(k) ?? this.liq.set(k, []).get(k)!; a.push({ ts: ev.ts, usd: ev.usd, side: ev.side }); cut(a, 15 * 60e3); }
    else if (ev.t === 'oi') { const a = this.oi.get(k) ?? this.oi.set(k, []).get(k)!; const l = a[a.length - 1];
      if (!l || ev.ts - l.ts >= 60e3) a.push({ ts: ev.ts, oi: ev.oi, px: ev.px }); else { l.oi = ev.oi; l.px = ev.px; } cut(a, 4 * 3600e3); }
  }

  // yerel fren: tetiklenen kural en az 15 sn ya da bekleme süresi boyunca yeniden denenmez (veritabanı yine son sözü söyler)
  private free(r: Rule) { const t = this.now(), last = this.brake.get(r.id) ?? 0; if (t - last < Math.max(15e3, (r.cool_min || 1) * 60e3)) return false; this.brake.set(r.id, t); return true; }

  private test(r: Rule, ev: Ev, k: string): Hit | null {
    const P = r.params ?? {}, S = r.sym;
    switch (r.kind) {
      case 'liq': { if (ev.t !== 'liq') return null; const side = P.side ?? 'any';
        if (ev.usd < +P.min_usd || (side !== 'any' && side !== ev.side)) return null;
        return { rule: r, title: `${S} büyük likidasyon: ${ev.side} ${usd(ev.usd)}`, body: `${ev.side === 'long' ? 'Long pozisyon zorla kapandı (satış)' : 'Short pozisyon zorla kapandı (alış)'} · ${fmtP(ev.px)}`, detail: { usd: Math.round(ev.usd), side: ev.side, px: ev.px } }; }
      case 'liq_sum': { if (ev.t !== 'liq') return null; const win = Math.max(10, Math.min(900, +P.win_sec || 60)) * 1e3, side = P.side ?? 'any';
        const a = (this.liq.get(k) ?? []).filter(x => x.ts >= ev.ts - win && (side === 'any' || x.side === side)); const sum = a.reduce((s, x) => s + x.usd, 0);
        if (sum < +P.min_usd) return null;
        return { rule: r, title: `${S}: ${Math.round(win / 1e3)} sn'de ${usd(sum)} likidasyon`, body: `${a.length} emir${side !== 'any' ? ' · ' + side : ''}`, detail: { usd: Math.round(sum), n: a.length, win_sec: win / 1e3 } }; }
      case 'move': { if (ev.t !== 'px') return null; const win = Math.max(30, Math.min(900, +P.win_sec || 60)) * 1e3, a = this.px.get(k) ?? [];
        const first = a.find(x => x.ts >= ev.ts - win); if (!first || ev.ts - first.ts < win * .5) return null;   // pencerenin en az yarısı dolmalı
        const ch = (ev.px / first.px - 1) * 100; if (Math.abs(ch) < +P.pct) return null;
        return { rule: r, title: `${S} sert hareket: ${pct(ch)} (${Math.round(win / 60e3) || 1} dk)`, body: `${fmtP(first.px)} → ${fmtP(ev.px)}`, detail: { pct: +ch.toFixed(3), from: first.px, to: ev.px } }; }
      case 'funding': { if (ev.t !== 'fund') return null; const v = ev.rate * 100; if (Math.abs(v) < +P.abs_pct) return null;
        return { rule: r, title: `${S} fonlama ${pct(v)}`, body: v > 0 ? 'Long taraf short tarafa ödüyor (8 saatlik oran)' : 'Short taraf long tarafa ödüyor (8 saatlik oran)', detail: { rate: ev.rate } }; }
      case 'oi': { if (ev.t !== 'oi') return null; const win = Math.max(5, Math.min(240, +P.win_min || 60)) * 60e3, a = this.oi.get(k) ?? [];
        const first = a.find(x => x.ts >= ev.ts - win); if (!first || ev.ts - first.ts < win * .5) return null;
        const ch = (ev.oi / first.oi - 1) * 100; if (Math.abs(ch) < +P.pct) return null;
        return { rule: r, title: `${S} açık pozisyon ${pct(ch)}`, body: `${Math.round(win / 60e3)} dk içinde · fiyat ${pct((ev.px / first.px - 1) * 100)}`, detail: { pct: +ch.toFixed(3), px_pct: +((ev.px / first.px - 1) * 100).toFixed(3) } }; }
      case 'oi_regime': { if (ev.t !== 'oi') return null; const a = this.oi.get(k) ?? []; const first = a.find(x => x.ts >= ev.ts - 15 * 60e3);
        if (!first || ev.ts - first.ts < 5 * 60e3) return null;
        const dp = ev.px / first.px - 1, doi = ev.oi / first.oi - 1; if (Math.abs(doi) < .001) return null;   // OI neredeyse sabitse rejim yok
        const q = (dp >= 0 ? '+' : '-') + (doi >= 0 ? '+' : '-'), prev = this.quad.get(r.id); this.quad.set(r.id, q);
        if (!prev || prev === q) return null;
        return { rule: r, title: `${S} pozisyon rejimi: ${QUAD[q]}`, body: `Önceki: ${QUAD[prev]} · son 15 dk fiyat ${pct(dp * 100)}, OI ${pct(doi * 100)}`, detail: { from: prev, to: q } }; }
    }
    return null;
  }
}
