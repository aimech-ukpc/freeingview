// TFA iş sunucusu: 7/24 akış alarmları, tarayıcı, günlük brifing. Ayrıntı: docs/sunucu-mimarisi.md
// Ortam: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (zorunlu) · OPENROUTER_KEY, AI_MODEL (brifing) · DRY_RUN=1 (push yok, yalnızca kayıt/log) · PORT (sağlık, 8080)
import { createClient } from 'npm:@supabase/supabase-js@2';
import { makeVapid, sendPush, type Vapid } from '../supabase/functions/_shared/webpush.ts';
import { BINANCE_ALL, BYBIT_LINEAR, parseBinance, parseBybit, parseBinanceOI, type Ev } from './events.ts';
import { Engine, type Hit, type Rule } from './rules.ts';
import { fetchMany, runScans, topSymbols, klines, type Scan } from './scan.ts';
import { metrics, writeBrief } from './brief.ts';

const env = (k: string, d = '') => Deno.env.get(k) ?? d;
const DRY = env('DRY_RUN') === '1', SUBJECT = 'mailto:bildirim@tfa.app', MODELS = env('AI_MODEL', 'anthropic/claude-haiku-5.5,deepseek/deepseek-v4.1-flash-1017').split(',').map(s => s.trim()).filter(Boolean);
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const log = (...a: unknown[]) => console.log(new Date().toISOString(), ...a);
const stat = { started: Date.now(), events: 0, hits: 0, fired: 0, pushed: 0, scans: 0, briefs: 0, ws: {} as Record<string, number>, rules: 0, err: '' };

/* ---------- kurallar (30 sn'de bir veritabanından) ---------- */
const eng = new Engine();
let scans: Scan[] = [], briefs: { user_id: string; hour_tr: number; syms: string[]; ex: string }[] = [];
async function loadRules() {
  const { data, error } = await db.rpc('pro_rules'); if (error) { stat.err = 'pro_rules: ' + error.message; return; }
  eng.setRules(data.flow as Rule[]); scans = data.scans; briefs = data.briefs; stat.rules = data.flow.length; bybitResub();
}

/* ---------- bildirim ---------- */
let vapidMem: Vapid | null = null;
async function vapid(): Promise<Vapid> {
  if (vapidMem) return vapidMem;
  const { data } = await db.from('app_kv').select('v').eq('k', 'vapid').maybeSingle();
  if (data?.v?.publicKey) return vapidMem = { ...data.v, subject: SUBJECT } as Vapid;
  const v = await makeVapid(SUBJECT);   // alerts-run ile aynı anahtar; yoksa ilk üreten yazar
  await db.from('app_kv').upsert({ k: 'vapid', v: { publicKey: v.publicKey, privateJwk: v.privateJwk } }, { onConflict: 'k', ignoreDuplicates: true });
  const { data: d2 } = await db.from('app_kv').select('v').eq('k', 'vapid').single(); return vapidMem = { ...d2!.v, subject: SUBJECT } as Vapid;
}
async function push(uid: string, msg: { title: string; body: string; url: string; tag: string }): Promise<number> {
  if (DRY) { log('[deneme] push', uid, msg.title); return 0; }
  const { data: subs } = await db.from('push_subs').select('endpoint,p256dh,auth').eq('user_id', uid); let n = 0;
  for (const s of subs ?? []) { const st = await sendPush(s, msg, await vapid()); if (st >= 200 && st < 300) n++; else if (st === 404 || st === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint); }
  stat.pushed += n; return n;
}
const appUrl = (sym: string, ex: string) => `https://aimech-ukpc.github.io/freeingview/app.html?sym=${sym}&ex=${ex}`;

async function onHits(hits: Hit[]) {
  for (const h of hits) { stat.hits++;
    const { data: lid, error } = await db.rpc('flow_fire', { p_id: h.rule.id, p_detail: h.detail });   // bekleme süresi veritabanında
    if (error || lid == null) continue; stat.fired++;
    const n = await push(h.rule.user_id, { title: h.title, body: h.body + ' · TFA ölçer, tavsiye vermez', url: appUrl(h.rule.sym, h.rule.ex), tag: 'flow-' + h.rule.id });
    await db.rpc('flow_sent', { p_log: lid, p_sent: n }); }
}
const handle = (evs: Ev[]) => { for (const e of evs) { stat.events++; if ('px' in e && e.px > 0) lastPx.set(e.ex + ':' + e.sym, e.px); const h = eng.on(e); if (h.length) onHits(h).catch(e2 => stat.err = String(e2)); } };
const lastPx = new Map<string, number>();

/* ---------- WebSocket: yeniden bağlanan, 30 sn sessizlikte bağlantıyı yenileyen ---------- */
function stream(name: string, url: string, onMsg: (s: string) => void, onOpen?: (ws: WebSocket) => void) {
  let ws: WebSocket | null = null, last = Date.now(), wait = 1000;
  const open = () => { ws = new WebSocket(url); ws.onopen = () => { wait = 1000; last = Date.now(); log('bağlandı', name); onOpen?.(ws!); };
    ws.onmessage = e => { last = Date.now(); stat.ws[name] = last; onMsg(String(e.data)); };
    ws.onclose = () => { setTimeout(open, wait); wait = Math.min(60000, wait * 2); }; ws.onerror = () => ws?.close(); };
  setInterval(() => { if (Date.now() - last > 30000) { log('sessiz, yeniden', name); last = Date.now(); ws?.close(); } }, 10000);
  open(); return () => ws;
}
stream('binance', BINANCE_ALL, s => handle(parseBinance(s)));
let bybitWs: () => WebSocket | null = () => null, bybitSubs = new Set<string>();
function bybitResub() {   // Bybit'te yalnızca kuralı olan pariteler
  const want = new Set(eng.symsFor('bybitl').flatMap(s => [`allLiquidation.${s}`, `tickers.${s}`])), ws = bybitWs();
  if (!ws || ws.readyState !== 1) return;
  const add = [...want].filter(t => !bybitSubs.has(t)), del = [...bybitSubs].filter(t => !want.has(t));
  for (let i = 0; i < add.length; i += 10) ws.send(JSON.stringify({ op: 'subscribe', args: add.slice(i, i + 10) }));
  if (del.length) ws.send(JSON.stringify({ op: 'unsubscribe', args: del }));
  bybitSubs = want;
}
bybitWs = stream('bybit', BYBIT_LINEAR, s => handle(parseBybit(s)), ws => { bybitSubs = new Set(); bybitResub(); setInterval(() => ws.readyState === 1 && ws.send('{"op":"ping"}'), 20000); });

/* ---------- Binance OI: 5 dk'da bir, yalnızca OI kuralı olan pariteler ---------- */
async function pollOI() {
  for (const sym of eng.symsFor('binancef', ['oi', 'oi_regime'])) {
    try { const r = await fetch(`https://fapi.binance.com/futures/data/openInterestHist?symbol=${sym}&period=5m&limit=2`, { signal: AbortSignal.timeout(8000) });
      if (r.ok) handle(parseBinanceOI(sym, await r.json(), lastPx.get('binancef:' + sym) ?? 0).filter(e => e.t === 'oi' && e.px > 0)); } catch { /* sonraki turda */ }
  }
}

/* ---------- tarayıcı: 5 dk'da bir (mum kapanışlarından 20 sn sonra) ---------- */
async function scanRun() {
  const live = scans.filter(s => s.ex === 'binancef'); if (!live.length) return;   // ilk sürüm: Binance Vadeli
  const top = await topSymbols(150); stat.scans++;
  for (const tf of [...new Set(live.map(s => s.tf))]) {
    const sc = live.filter(s => s.tf === tf), bars = await fetchMany(top, tf);
    for (const h of runScans(sc, bars)) {
      const { error } = await db.from('scan_hits').insert({ scan_id: h.scan.id, user_id: h.scan.user_id, sym: h.sym, bar_time: new Date(h.bar_time * 1000).toISOString(), px: h.px });
      if (!error && h.scan.notify) await push(h.scan.user_id, { title: `Tarama: ${h.scan.title}`, body: `${h.sym} koşulu sağladı · ${h.px}`, url: appUrl(h.sym, 'binancef'), tag: 'scan-' + h.scan.id + h.sym });
    }   // error = aynı mum zaten kayıtlı (unique) → tekrar bildirim yok
  }
}

/* ---------- brifing: saat başı +2 dk, o saate ayarlı Pro kullanıcılar ---------- */
async function briefRun() {
  const hourTR = (new Date().getUTCHours() + 3) % 24, due = briefs.filter(b => b.hour_tr === hourTR && b.syms.length); if (!due.length) return;
  const key = env('OPENROUTER_KEY'); if (!key) { stat.err = 'OPENROUTER_KEY yok: brifing atlandı'; return; }
  const cache = new Map<string, ReturnType<typeof metrics>>();   // aynı parite tek kez hesaplanır
  for (const b of due) {
    try {
      const ms = [];
      for (const s of b.syms.slice(0, 10)) { if (!cache.has(s)) { const [h1, h4] = await Promise.all([klines(s, '1h', 200), klines(s, '4h', 200)]); cache.set(s, metrics(s, h1, h4)); } ms.push(cache.get(s)!); }
      const { text, model } = await writeBrief(ms, key, MODELS);
      await db.from('briefs').insert({ user_id: b.user_id, body: text, data: ms, model }); stat.briefs++;
      await push(b.user_id, { title: 'TFA sabah brifingi', body: text.slice(0, 180), url: 'https://aimech-ukpc.github.io/freeingview/app.html#brifing', tag: 'brief' });
    } catch (e) { stat.err = 'brifing: ' + e; }
  }
}

/* ---------- zamanlayıcılar ---------- */
const every = (ms: number, f: () => Promise<unknown>, offset = 0) => { const run = () => f().catch(e => { stat.err = String(e); log('hata', e); });
  setTimeout(() => { run(); setInterval(run, ms); }, offset ? (ms - Date.now() % ms + offset) % ms : 0); };
await loadRules();
every(30e3, loadRules);
every(5 * 60e3, pollOI, 30e3);
every(5 * 60e3, scanRun, 20e3);
every(60 * 60e3, briefRun, 2 * 60e3);

/* ---------- sağlık: /health (barındırma bunu yoklar) ---------- */
Deno.serve({ port: +env('PORT', '8080') }, req => {
  if (new URL(req.url).pathname !== '/health') return new Response('TFA iş sunucusu', { status: 200 });
  const fresh = Object.values(stat.ws).some(t => Date.now() - t < 60e3);
  return Response.json({ ok: fresh, dry: DRY, up_min: Math.round((Date.now() - stat.started) / 60e3), ...stat }, { status: fresh ? 200 : 503 });
});
log('TFA iş sunucusu başladı', DRY ? '(deneme: push yok)' : '');
