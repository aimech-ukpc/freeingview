// Gogili haber toplayıcı (Supabase Edge Function, adı: news-run). Tasarım: docs/haber-modulu.md
// POST {cron:true}: pg_cron 3 dakikada bir çağırır. Sırası gelen kaynakları okur (RSS 5 dk, Bluesky 2 dk, Binance 3 dk, X 15 dk),
// paylaşımları pariteyle eşleştirir, news_items'a yazar, kaynak durumunu (son okuma, hata, adet) news_sources'a işler.
// 120 sn'den sık çalışmaz (kilit); dışarıdan çağrılması zararsızdır. Secrets (isteğe bağlı): X_BEARER
import { createClient } from 'npm:@supabase/supabase-js@2';
import { feedReq, parse, extractSyms, due, type Src } from '../_shared/news.ts';

let adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
if (!adminKey) { try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); adminKey = k.default ?? Object.values(k)[0] ?? ''; } catch { /* yok */ } }
const admin = createClient(Deno.env.get('SUPABASE_URL')!, adminKey as string, { auth: { persistSession: false } });
const X_BEARER = Deno.env.get('X_BEARER') ?? '';
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/* Binance Vadeli fiyatları: parite listesi (eşleştirme) ve paylaşım anındaki fiyat için tek istek */
async function prices(): Promise<Map<string, number>> {
  try { const r = await fetch('https://fapi.binance.com/fapi/v1/ticker/price', { signal: AbortSignal.timeout(8000) });
    if (r.ok) return new Map((await r.json()).map((x: { symbol: string; price: string }) => [x.symbol, +x.price])); } catch { /* aşağıda */ }
  return new Map();
}

Deno.serve(async req => {
  if (req.method !== 'POST') return out(405, { error: 'method' });
  const { data: ok } = await admin.rpc('news_lock', { gap_sec: 120 }); if (!ok) return out(200, { skipped: true });
  const { data: srcs, error } = await admin.from('news_sources').select('id,kind,handle,name,lang,last_at').eq('active', true);
  if (error) return out(500, { error: error.message });
  const todo = due(srcs as (Src & { last_at: string | null })[]).filter(s => feedReq(s, X_BEARER));
  if (!todo.length) return out(200, { due: 0 });
  const px = await prices(), known = new Set([...px.keys()].filter(k => k.endsWith('USDT')));
  if (!known.size) { const { data } = await admin.from('app_kv').select('v').eq('k', 'news_syms').maybeSingle(); for (const k of (data?.v ?? []) as string[]) known.add(k); }
  else admin.from('app_kv').upsert({ k: 'news_syms', v: [...known] }).then(() => {});   // Binance erişilemezse son liste kullanılır

  const res = await Promise.all(todo.map(async s => {
    const q = feedReq(s, X_BEARER)!, st: Record<string, unknown> = { id: s.id, last_at: new Date().toISOString() };
    try {
      const r = await fetch(q.url, { headers: q.headers, signal: AbortSignal.timeout(12000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const items = parse(s, await r.text()).slice(0, 50).map(i => {
        const syms = extractSyms(i.title, known), fresh = Date.now() - Date.parse(i.published_at) < 10 * 60e3;
        const p = fresh ? Object.fromEntries(syms.filter(y => px.has(y)).map(y => [y, px.get(y)])) : {};
        return { ...i, syms, px: Object.keys(p).length ? p : null };
      });
      if (items.length) { const { error: e } = await admin.from('news_items').upsert(items, { onConflict: 'src,ext_id', ignoreDuplicates: true }); if (e) throw new Error('yazma: ' + e.message); }
      Object.assign(st, { last_ok: st.last_at, last_err: null, last_n: items.length });
    } catch (e) { st.last_err = String((e as Error).message ?? e).slice(0, 200); }
    await admin.from('news_sources').update(st).eq('id', s.id);
    return st;
  }));
  return out(200, { due: todo.length, res });
});
