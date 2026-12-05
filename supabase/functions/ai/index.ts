// TFA AI aracısı (Supabase Edge Function, adı: ai)
// - Kullanıcının giriş jetonunu doğrular, AI hakkını düşer, isteği OpenRouter'a TFA'nın anahtarıyla iletir.
// - OpenRouter anahtarı yalnızca burada (Supabase Secrets) durur; tarayıcıya hiç gitmez.
// Secrets: OPENROUTER_KEY (zorunlu) · AI_MODEL (varsayılan openrouter/free) · FREE_AI_LIMIT (5) · PRO_AI_DAILY (200) · ALLOWED_ORIGINS
import { createClient } from 'npm:@supabase/supabase-js@2';

const FREE = Number(Deno.env.get('FREE_AI_LIMIT') ?? '5');
const PRO_DAY = Number(Deno.env.get('PRO_AI_DAILY') ?? '200');
const MODEL = Deno.env.get('AI_MODEL') ?? 'openrouter/free';
const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://aimech-ukpc.github.io').split(',').map(s => s.trim());

const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && (ORIGINS.includes(origin) || ORIGINS.includes('*')) ? origin : ORIGINS[0],
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});

Deno.serve(async (req) => {
  const H = cors(req.headers.get('origin'));
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...H, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  if (req.method !== 'POST') return out(405, { error: 'method' });

  // Yeni anahtar sistemi (SUPABASE_SECRET_KEYS) ya da eski service_role — hangisi varsa
  let adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!adminKey) { try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); adminKey = k.default ?? Object.values(k)[0] ?? ''; } catch { /* yok */ } }
  if (!adminKey) return out(500, { error: 'config', message: 'Sunucu anahtarı bulunamadı.' });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, adminKey as string);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return out(401, { error: 'login', message: 'Giriş yapman gerekiyor.' });

  let body: { messages?: { role: string; content: string }[] };
  try { body = await req.json(); } catch { return out(400, { error: 'json' }); }
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  const size = msgs.reduce((a, m) => a + String(m?.content ?? '').length, 0);
  if (!msgs.length || msgs.length > 20 || size > 30000 || msgs.some(m => !['system', 'user', 'assistant'].includes(m?.role)))
    return out(400, { error: 'messages', message: 'İstek çok büyük ya da hatalı.' });

  const { data: q, error: qe } = await admin.rpc('ai_take', { uid: user.id, free_limit: FREE, pro_daily: PRO_DAY });
  if (qe) return out(500, { error: 'db', message: qe.message });
  if (!q?.ok) return out(402, { error: 'quota', plan: q?.plan, remaining: 0,
    message: q?.plan === 'pro' ? 'Bugünkü AI hakkın doldu, yarın yenilenir.' : `Ücretsiz ${FREE} AI sorgun bitti. Diğer tüm özellikler ücretsiz kullanılmaya devam eder.` });

  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + Deno.env.get('OPENROUTER_KEY'), 'Content-Type': 'application/json', 'X-Title': 'TFA' },
      body: JSON.stringify({ model: MODEL, messages: msgs.map(m => ({ role: m.role, content: String(m.content) })), temperature: 0.2, max_tokens: 1200 }),
    });
    const j = await r.json().catch(() => ({}));
    const content = j?.choices?.[0]?.message?.content;
    if (!r.ok || !content) throw new Error(j?.error?.message ?? ('OpenRouter ' + r.status));
    await admin.from('ai_log').insert({ user_id: user.id, model: j.model ?? MODEL, tokens_in: j.usage?.prompt_tokens ?? null, tokens_out: j.usage?.completion_tokens ?? null });
    return out(200, { content, model: j.model ?? MODEL, plan: q.plan, remaining: q.remaining });
  } catch (e) {
    await admin.rpc('ai_refund', { uid: user.id });
    return out(502, { error: 'model', message: 'Model cevap vermedi: ' + (e instanceof Error ? e.message : String(e)) });
  }
});
