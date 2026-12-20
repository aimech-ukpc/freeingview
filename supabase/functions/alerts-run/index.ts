// Gogili alarm çalıştırıcısı (Supabase Edge Function, adı: alerts-run)
// - POST {cron:true} + x-cron-key başlığı: pg_cron her dakika çağırır. Etkin fiyat alarmlarını borsaların toplu fiyat listesiyle
//   karşılaştırır, kesişen alarmlar için Web Push (yoksa e-posta) gönderir. 45 sn'den sık çalışmaz (kilit).
//   Anahtar app_kv 'cron_key' (migration 20261220120000_guvenlik_3); anahtarsız ya da yanlış anahtarlı çağrı 401.
// - GET ?vapid=1: tarayıcının abone olması için VAPID açık anahtarı (ilk çağrıda üretilir, app_kv'de saklanır).
// - POST {test:true} + kullanıcı jetonu: o kullanıcının cihazlarına deneme bildirimi.
// Secrets (isteğe bağlı): APP_URL (bildirime dokununca açılacak adres), ALERT_FROM + RESEND_KEY (e-posta yedeği), VAPID_SUBJECT
import { createClient } from 'npm:@supabase/supabase-js@2';
import { makeVapid, sendPush, type Vapid } from '../_shared/webpush.ts';

const APP_URL = Deno.env.get('APP_URL') ?? 'https://gogili.app/app.html';
const SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'https://gogili.app/';
const RESEND_KEY = Deno.env.get('RESEND_KEY') ?? '', ALERT_FROM = Deno.env.get('ALERT_FROM') ?? '';
const EXN: Record<string, string> = { binance: 'Binance Spot', binancef: 'Binance Futures', bybit: 'Bybit Spot', bybitl: 'Bybit Perp' };

const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...H, 'Content-Type': 'application/json' } });

let adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
if (!adminKey) { try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); adminKey = k.default ?? Object.values(k)[0] ?? ''; } catch { /* yok */ } }
const admin = createClient(Deno.env.get('SUPABASE_URL')!, adminKey as string, { auth: { persistSession: false } });

/* ---------- zamanlayıcı anahtarı: yalnızca pg_cron alarm turunu başlatabilir ---------- */
let cronKey = '';
const sameStr = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
async function cronOk(given: string): Promise<boolean> {
  if (!given) return false;
  if (!cronKey){ const { data } = await admin.from('app_kv').select('v').eq('k', 'cron_key').maybeSingle(); cronKey = String(data?.v?.key ?? ''); }
  return cronKey.length >= 32 && sameStr(given, cronKey);
}

/* ---------- VAPID anahtarı: ilk ihtiyaçta üretilir, sonra hep aynısı ---------- */
let vapidMem: Vapid | null = null;
async function vapid(): Promise<Vapid> {
  if (vapidMem) return vapidMem;
  const { data } = await admin.from('app_kv').select('v').eq('k', 'vapid').maybeSingle();
  if (data?.v?.publicKey) return vapidMem = { ...data.v, subject: SUBJECT } as Vapid;
  const v = await makeVapid(SUBJECT);
  await admin.from('app_kv').upsert({ k: 'vapid', v: { publicKey: v.publicKey, privateJwk: v.privateJwk } }, { onConflict: 'k', ignoreDuplicates: true });
  const { data: d2 } = await admin.from('app_kv').select('v').eq('k', 'vapid').single();   // yarış olursa kazanan anahtar
  return vapidMem = { ...d2!.v, subject: SUBJECT } as Vapid;
}

/* ---------- Borsalardan tek istekle tüm fiyatlar ---------- */
const getJ = async (urls: string[]) => { let err = '';
  for (const u of urls) { try { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); if (r.ok) return await r.json(); err = u + ' ' + r.status; } catch (e) { err = u + ' ' + e; } }
  throw new Error(err); };
const FETCH: Record<string, () => Promise<Map<string, number>>> = {
  binancef: async () => new Map((await getJ(['https://fapi.binance.com/fapi/v1/ticker/price'])).map((x: { symbol: string; price: string }) => [x.symbol, +x.price])),
  binance: async () => new Map((await getJ(['https://api.binance.com/api/v3/ticker/price', 'https://data-api.binance.vision/api/v3/ticker/price'])).map((x: { symbol: string; price: string }) => [x.symbol, +x.price])),
  bybit: async () => new Map((await getJ(['https://api.bybit.com/v5/market/tickers?category=spot'])).result.list.map((x: { symbol: string; lastPrice: string }) => [x.symbol, +x.lastPrice])),
  bybitl: async () => new Map((await getJ(['https://api.bybit.com/v5/market/tickers?category=linear'])).result.list.map((x: { symbol: string; lastPrice: string }) => [x.symbol, +x.lastPrice])),
};

const dec = (p: number) => { const s = String(p); const i = s.indexOf('.'); return i < 0 ? 0 : Math.min(8, s.length - i - 1); };
const fmt = (v: number, d: number) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

type Alert = { id: string; user_id: string; ex: string; sym: string; cond: 'above' | 'below'; price: number; rep: boolean; cool_min: number; note: string | null; last_px: number | null; fired_at: string | null };
type Msg = { title: string; body: string; url: string; tag: string };

async function deliver(uid: string, msgs: Msg[]) {
  const { data: subs } = await admin.from('push_subs').select('endpoint,p256dh,auth').eq('user_id', uid);
  let sent = 0; const v = subs?.length ? await vapid() : null;
  for (const s of subs ?? []) for (const m of msgs) {
    const st = await sendPush(s, m, v!);
    if (st >= 200 && st < 300) sent++;
    else if (st === 404 || st === 410) { await admin.from('push_subs').delete().eq('endpoint', s.endpoint); break; }
  }
  let mail = false;
  if (!sent && RESEND_KEY && ALERT_FROM) {   // push yoksa ya da ulaşmadıysa e-posta
    const { data: u } = await admin.auth.admin.getUserById(uid);
    const to = u?.user?.email;
    if (to) {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + RESEND_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: ALERT_FROM, to, subject: msgs.length > 1 ? `Gogili: ${msgs.length} alarm` : 'Gogili: ' + msgs[0].title,
          text: msgs.map(m => `${m.title}\n${m.body}\n${m.url}`).join('\n\n') + '\n\nGogili ölçer ve haber verir; yatırım tavsiyesi değildir.' }) }).catch(() => null);
      mail = !!r?.ok;
    }
  }
  return { sent, mail };
}

async function run() {
  if (!(await admin.rpc('alerts_lock', { gap_sec: 45 })).data) return { skip: true };
  const { data: al, error } = await admin.from('alerts').select('id,user_id,ex,sym,cond,price,rep,cool_min,note,last_px,fired_at').eq('active', true).limit(50000);
  if (error) throw error;
  const list = (al ?? []) as Alert[]; if (!list.length) return { alerts: 0 };
  const px: Record<string, Map<string, number>> = {}, errors: string[] = [];
  await Promise.all([...new Set(list.map(a => a.ex))].map(async ex => { try { px[ex] = await FETCH[ex](); } catch (e) { errors.push(ex + ': ' + e); } }));
  const now = Date.now(), upd: { id: string; px: number; hit: boolean }[] = [], byUser = new Map<string, { a: Alert; p: number }[]>();
  for (const a of list) {
    const p = px[a.ex]?.get(a.sym); if (!p || !isFinite(p)) continue;
    const prev = a.last_px == null ? null : Number(a.last_px), L = Number(a.price);
    let hit = prev != null && (a.cond === 'above' ? prev < L && p >= L : prev > L && p <= L);
    if (hit && a.rep && a.fired_at && now - Date.parse(a.fired_at) < a.cool_min * 60000) hit = false;   // tekrarlıda bekleme süresi
    upd.push({ id: a.id, px: p, hit });
    if (hit) { const g = byUser.get(a.user_id) ?? []; g.push({ a, p }); byUser.set(a.user_id, g); }
  }
  if (upd.length) await admin.rpc('alerts_apply', { rows: upd });
  let sent = 0, mails = 0; const logs: Record<string, unknown>[] = [];
  await Promise.all([...byUser].map(async ([uid, hs]) => {
    const msgs = hs.map(({ a, p }) => { const d = dec(Number(a.price));
      return { title: `${a.sym} ${fmt(Number(a.price), d)} ${a.cond === 'above' ? 'üstüne çıktı' : 'altına indi'}`,
        body: `Son fiyat ${fmt(p, Math.max(d, dec(p) > 4 ? 4 : dec(p)))} · ${EXN[a.ex]}${a.note ? ' · ' + a.note : ''}${a.rep ? '' : ' · alarm kapandı'}`,
        url: `${APP_URL}?sym=${a.sym}&ex=${a.ex}`, tag: 'tfa-' + a.id }; });
    const r = await deliver(uid, msgs); sent += r.sent; if (r.mail) mails++;
    for (const { a, p } of hs) logs.push({ alert_id: a.id, user_id: uid, sym: a.sym, price: a.price, px: p, sent: r.sent, mail: r.mail });
  }));
  if (logs.length) await admin.from('alert_log').insert(logs);
  return { alerts: list.length, checked: upd.length, hits: logs.length, sent, mails, errors };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  try {
    const url = new URL(req.url);
    if (req.method === 'GET' && url.searchParams.has('vapid')) return out(200, { publicKey: (await vapid()).publicKey });
    if (req.method !== 'POST') return out(405, { error: 'method' });
    const body = await req.json().catch(() => ({}));
    if (body?.test) {
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      const { data: { user } } = await admin.auth.getUser(token);
      if (!user) return out(401, { error: 'login', message: 'Giriş yapman gerekiyor.' });
      const r = await deliver(user.id, [{ title: 'Gogili bildirimi çalışıyor', body: 'Alarm kurduğunda bildirimler böyle gelecek.', url: APP_URL, tag: 'tfa-test' }]);
      return out(200, r);
    }
    if (!(await cronOk(req.headers.get('x-cron-key') ?? ''))) return out(401, { error: 'yetkisiz' });
    return out(200, await run());
  } catch (e) {
    console.error('alerts-run', e);   // ayrıntı yalnızca fonksiyon günlüğünde; dışarıya genel cevap
    return out(500, { error: 'sunucu hatası' });
  }
});
