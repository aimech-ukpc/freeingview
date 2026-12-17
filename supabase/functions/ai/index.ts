// Gogili AI aracısı (Supabase Edge Function, adı: ai)
// - Kullanıcının giriş jetonunu doğrular, AI hakkını düşer, isteği OpenRouter'a Gogili'nin anahtarıyla iletir.
// - OpenRouter anahtarı yalnızca burada (Supabase Secrets) durur; tarayıcıya hiç gitmez.
// Secrets: OPENROUTER_KEY (zorunlu) · AI_MODEL (varsayılan anthropic/claude-haiku-5.5,deepseek/deepseek-v4.1-flash-1017,google/gemini-3.8-flash,openrouter/free; virgülle birden fazla model = sırayla yedek)
//          FREE_AI_LIMIT (5) · PRO_AI_DAILY (200) · TRIAL_AI_DAILY (50, ilk ay hediye Pro) · AI_USER_PER_MIN (6) · AI_GLOBAL_PER_MIN (60) · ALLOWED_ORIGINS
// Hız sınırları (supabase/migrations içindeki v3 gerekir; yoksa atlanır): kullanıcı başına dakikalık ve tüm kullanıcılar için dakikalık. Hak düşülmeden önce kontrol edilir.
// Takip turu (fix:true = düzeltme ya da sonuç yorumu): son normal soru 120 sn içindeyse ve ondan sonra en fazla 1 takip turu yapıldıysa hak düşülmez (soru başına en fazla 2 ücretsiz takip).
import { createClient } from 'npm:@supabase/supabase-js@2';

const FREE = Number(Deno.env.get('FREE_AI_LIMIT') ?? '5');
const PRO_DAY = Number(Deno.env.get('PRO_AI_DAILY') ?? '200');
const TRIAL_DAY = Number(Deno.env.get('TRIAL_AI_DAILY') ?? '50');
const MODELS = (Deno.env.get('AI_MODEL') ?? 'anthropic/claude-haiku-5.5,deepseek/deepseek-v4.1-flash-1017,google/gemini-3.8-flash,openrouter/free').split(',').map(s => s.trim()).filter(Boolean);
const USER_MIN = Number(Deno.env.get('AI_USER_PER_MIN') ?? '6');
const GLOBAL_MIN = Number(Deno.env.get('AI_GLOBAL_PER_MIN') ?? '60');
const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://gogili.app,https://aimech-ukpc.github.io').split(',').map(s => s.trim());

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

  let body: { messages?: { role: string; content: string }[]; fix?: boolean };
  try { body = await req.json(); } catch { return out(400, { error: 'json' }); }
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  const size = msgs.reduce((a, m) => a + String(m?.content ?? '').length, 0);
  if (!msgs.length || msgs.length > 20 || size > 30000 || msgs.some(m => !['system', 'user', 'assistant'].includes(m?.role)))
    return out(400, { error: 'messages', message: 'İstek çok büyük ya da hatalı.' });

  // Takip turu: son normal soru 120 sn içinde ve ondan sonra en fazla 1 takip varsa ücretsiz. (fix kolonu yoksa normal soru gibi işlenir.)
  let fix = false;
  if (body.fix === true) {
    const { data: lg, error: le } = await admin.from('ai_log').select('at,fix').eq('user_id', user.id).order('at', { ascending: false }).limit(3);
    const i = le || !lg ? -1 : lg.findIndex(r => !r.fix);   // i = son normal sorudan sonraki takip sayısı
    fix = i >= 0 && i <= 1 && Date.now() - new Date(lg![i].at).getTime() < 120000;
  }

  let q: { ok?: boolean; plan?: string; trial?: boolean; remaining?: number } | null = null;
  if (!fix) {
    // Hız sınırları: hak düşülmeden önce. ai_rate fonksiyonu yoksa (v3 çalıştırılmadıysa) atlanır.
    const { data: rateOk, error: re } = await admin.rpc('ai_rate', { uid: user.id, per_min: USER_MIN });
    if (!re && rateOk === false) return out(429, { error: 'rate', message: 'Çok hızlı soruyorsun. Bir dakika sonra tekrar dene.' });
    const { count: lastMin } = await admin.from('ai_log').select('id', { count: 'exact', head: true }).gte('at', new Date(Date.now() - 60000).toISOString());
    if ((lastMin ?? 0) >= GLOBAL_MIN) return out(429, { error: 'busy', message: 'Asistan şu an çok yoğun. Biraz sonra tekrar dene.' });

    const { data, error: qe } = await admin.rpc('ai_take', { uid: user.id, free_limit: FREE, pro_daily: PRO_DAY, trial_daily: TRIAL_DAY });
    if (qe) return out(500, { error: 'db', message: qe.message });
    q = data;
    if (!q?.ok) return out(402, { error: 'quota', plan: q?.plan, remaining: 0,
      message: q?.plan === 'pro' ? (q?.trial ? `Hediye Pro'da günde ${TRIAL_DAY} AI sorusu var; bugünkü hakkın doldu, yarın yenilenir.` : 'Bugünkü AI hakkın doldu, yarın yenilenir.') : `Ücretsiz ${FREE} AI sorgun bitti. Diğer tüm özellikler ücretsiz kullanılmaya devam eder.` });
  }

  try {
    // Modeller sırayla denenir: herhangi bir hata (sınır, kredi bitti, model yok, boş cevap) sıradakine geçirir.
    // JSON modu desteklemeyen model 400 dönerse aynı model bir kez JSON modu olmadan denenir.
    let last = '';
    for (const model of MODELS) {
      for (const jsonMode of [true, false]) {
        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + Deno.env.get('OPENROUTER_KEY'), 'Content-Type': 'application/json', 'X-Title': 'Gogili' },
          body: JSON.stringify({ model, messages: msgs.map(m => ({ role: m.role, content: String(m.content) })), temperature: 0.2, max_tokens: 1500,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}) }),
          signal: AbortSignal.timeout(45000),
        }).catch((e) => ({ ok: false, status: 0, json: async () => ({ error: { message: String(e) } }) } as unknown as Response));
        const j = await r.json().catch(() => ({}));
        const content = j?.choices?.[0]?.message?.content;
        if (r.ok && content) {
          const row = { user_id: user.id, model: j.model ?? model, tokens_in: j.usage?.prompt_tokens ?? null, tokens_out: j.usage?.completion_tokens ?? null };
          const { error: ie } = await admin.from('ai_log').insert(fix ? { ...row, fix: true } : row);
          if (ie && fix) await admin.from('ai_log').insert(row);   // fix kolonu henüz yoksa
          return out(200, { content, model: j.model ?? model, plan: q?.plan, remaining: q?.remaining, fix });
        }
        last = `${model}: ` + (j?.error?.message ?? ('OpenRouter ' + r.status));
        if (!(jsonMode && r.status === 400)) break;   // JSON modu reddedildiyse aynı modeli düz dene; değilse sıradaki modele geç
      }
    }
    throw new Error(last);
  } catch (e) {
    if (!fix) await admin.rpc('ai_refund', { uid: user.id });
    return out(502, { error: 'model', message: 'Model cevap vermedi: ' + (e instanceof Error ? e.message : String(e)) });
  }
});
