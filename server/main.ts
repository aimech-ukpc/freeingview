// Gogili iş sunucusu: 7/24 akış alarmları, tarayıcı, günlük brifing. Ayrıntı: docs/sunucu-mimarisi.md
// Ortam: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (zorunlu) · OPENROUTER_KEY, AI_MODEL (brifing) · DRY_RUN=1 (bildirim gönderilmez; kayıtlar yine yazılır) · PORT (sağlık, 8080)
//        RECORD=1 (alış/satış + likidasyon + büyük işlem kaydı, docs/veri-kaydi.md) · REC_TOP (1 dk akış parite sayısı, 50) · REC_BIG (büyük işlem parite sayısı, 20)
//        LIQ_BYBIT (RECORD=1 iken Bybit likidasyonu kaydedilen parite sayısı, hacme göre, 200; 0 kapalı. Binance'te tüm pariteler)
//        NEWS=1 (haber/paylaşım takibi, docs/haber-modulu.md) · X_BEARER (X API jetonu; yoksa X kaynakları atlanır)
//        FLOW1S=1 (saniyelik akış kaydı, akış süzgeci doğrulaması, docs/akis-suzgeci.md) · FLOW1S_SYMS (virgüllü, varsayılan 5 parite)
//        TAPE=1 (tek tek işlem bandı, docs/arastirma-lab.md) · TAPE_SYMS (BTCUSDT,ETHUSDT) · TAPE_DIR (/data/tape) · TAPE_DAYS (30)
//        SOCIAL_SYMS (/kart sosyal kartı pariteleri, virgüllü, en çok 5; varsayılan BTCUSDT,ETHUSDT,SOLUSDT)
import { createClient } from 'npm:@supabase/supabase-js@2';
import { makeVapid, sendPush, type Vapid } from '../supabase/functions/_shared/webpush.ts';
import { BINANCE_ALL, BYBIT_LINEAR, parseBinance, parseBybit, parseBinanceOI, type Ev } from './events.ts';
import { Engine, type Hit, type Rule } from './rules.ts';
import { fetchMany, runScans, topSymbols, bybitTop, klines, binanceGet, openInterest, src, type Scan } from './scan.ts';
import { metrics, writeBrief } from './brief.ts';
import { Recorder, parseKline, parseAggTrade, liqRow, restKline, klineUrls, aggUrl, SecFlow, parseTrade } from './recorder.ts';
import { Sicak, ekListe } from './sicak.ts';
import { TapeWriter, parseAgg, denoFS, tapeSummary } from './tape.ts';
import { daySeries, quality, welchDay, slopeFit, entropyFlatness, fano, rhythms, leadLag, flowIC, DAY } from './lab.ts';
import type { SecRow } from './recorder.ts';
import { feedReq, parse, extractSyms, pollEvery, Seen, type Src } from './news.ts';

const env = (k: string, d = '') => Deno.env.get(k) ?? d;
const DRY = env('DRY_RUN') === '1', SUBJECT = 'mailto:bildirim@tfa.app', MODELS = env('AI_MODEL', 'anthropic/claude-haiku-5.5,deepseek/deepseek-v4.1-flash-1017').split(',').map(s => s.trim()).filter(Boolean);
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const log = (...a: unknown[]) => console.log(new Date().toISOString(), ...a);
/* yakalanmamış hata sunucuyu düşürmesin: kayda geçir, say, devam et */
const crash = { n: 0, last: '' };
addEventListener('unhandledrejection', e => { e.preventDefault(); crash.n++; crash.last = 'söz: ' + String((e as PromiseRejectionEvent).reason).slice(0, 300); log('yakalanmamış', crash.last); });
addEventListener('error', e => { e.preventDefault(); crash.n++; crash.last = 'hata: ' + String((e as ErrorEvent).message).slice(0, 300); log('yakalanmamış', crash.last); });
const mem = () => { const m = Deno.memoryUsage(); return { rss_mb: Math.round(m.rss / 1048576), heap_mb: Math.round(m.heapUsed / 1048576) }; };
setInterval(() => log('bellek', JSON.stringify(mem())), 60e3);
const stat: Record<string, any> = { started: Date.now(), events: 0, hits: 0, fired: 0, pushed: 0, scans: 0, briefs: 0, ws: {} as Record<string, number>, rules: 0, err: '' };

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
const appUrl = (sym: string, ex: string) => `https://gogili.app/app.html?sym=${sym}&ex=${ex}`;

async function onHits(hits: Hit[]) {
  for (const h of hits) { stat.hits++;
    const { data: lid, error } = await db.rpc('flow_fire', { p_id: h.rule.id, p_detail: h.detail });   // bekleme süresi veritabanında
    if (error || lid == null) continue; stat.fired++;
    const n = await push(h.rule.user_id, { title: h.title, body: h.body + ' · Gogili ölçer, tavsiye vermez', url: appUrl(h.rule.sym, h.rule.ex), tag: 'flow-' + h.rule.id });
    await db.rpc('flow_sent', { p_log: lid, p_sent: n }); }
}
const handle = (evs: Ev[]) => { for (const e of evs) { stat.events++; if (REC && e.t === 'liq') REC.addLiq(liqRow(e)); if ('px' in e && e.px > 0) lastPx.set(e.ex + ':' + e.sym, e.px); const h = eng.on(e); if (h.length) onHits(h).catch(e2 => stat.err = String(e2)); } };
const lastPx = new Map<string, number>();

/* ---------- WebSocket: yeniden bağlanan, 30 sn sessizlikte bağlantıyı yenileyen ----------
   Sessizlikte eski soket bırakılır ve yenisi doğrudan açılır: kapanması beklenmez. (16 Ara: bağlanırken takılan soket
   kapanış olayı vermedi, akış saatlerce "sessiz, yeniden" döngüsünde kaldı.) Eski soketin olayları yok sayılır. */
function stream(name: string, url: string, onMsg: (s: string) => void, onOpen?: (ws: WebSocket) => void) {
  let ws: WebSocket | null = null, last = Date.now(), wait = 1000, gen = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const drop = (s: WebSocket | null) => { if (!s) return; s.onopen = s.onmessage = s.onclose = s.onerror = null; try { s.close(); } catch { /* zaten kapalı */ } };
  const later = () => { if (timer !== undefined) return; timer = setTimeout(() => { timer = undefined; open(); }, wait); wait = Math.min(60000, wait * 2); };
  const open = () => {
    clearTimeout(timer); timer = undefined; const my = ++gen; drop(ws); ws = null; last = Date.now();
    let s: WebSocket; try { s = new WebSocket(url); } catch (e) { log('bağlanamadı', name, String(e)); later(); return; }
    ws = s;
    s.onopen = () => { if (my !== gen) return; wait = 1000; last = Date.now(); log('bağlandı', name); onOpen?.(s); };
    s.onmessage = e => { if (my !== gen) return; last = Date.now(); stat.ws[name] = last; onMsg(String(e.data)); };
    s.onclose = e => { if (my !== gen) return; log('kapandı', name, e.code, e.reason || ''); later(); };
    s.onerror = e => { if (my !== gen) return; log('soket hatası', name, (e as ErrorEvent).message ?? ''); later(); };
  };
  setInterval(() => { if (Date.now() - last > 30000) { log('sessiz, yeniden', name, ws?.readyState ?? '-'); open(); } }, 10000);
  open(); return () => ws;
}
stream('binance', BINANCE_ALL, s => handle(parseBinance(s)));
let bybitWs: () => WebSocket | null = () => null, bybitSubs = new Set<string>(), bybitLiq: string[] = [];
function bybitResub() {   // kuralı olan pariteler (likidasyon + fiyat) ve likidasyon kaydı için hacimce ilk LIQ_BYBIT parite (yalnızca likidasyon)
  const want = new Set([...eng.symsFor('bybitl').flatMap(s => [`allLiquidation.${s}`, `tickers.${s}`]), ...bybitLiq.map(s => `allLiquidation.${s}`)]), ws = bybitWs();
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
    try { handle(parseBinanceOI(sym, await openInterest(sym), lastPx.get('binancef:' + sym) ?? 0).filter(e => e.t === 'oi' && e.px > 0)); } catch { /* sonraki turda */ }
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
      await push(b.user_id, { title: 'Gogili sabah brifingi', body: text.slice(0, 180), url: 'https://gogili.app/app.html#brifing', tag: 'brief' });
    } catch (e) { stat.err = 'brifing: ' + e; }
  }
}

/* ---------- zamanlayıcılar ---------- */
const every = (ms: number, f: () => Promise<unknown>, offset = 0) => { const run = () => f().catch(e => { stat.err = String(e); log('hata', e); });
  setTimeout(() => { run(); setInterval(run, ms); }, offset ? (ms - Date.now() % ms + offset) % ms : 0); };
await loadRules();
every(30e3, loadRules);

/* ---------- veri kaydı (RECORD=1): 1 dk alış/satış, likidasyon (yukarıdaki akıştan), büyük işlem ---------- */
var REC: Recorder | null = null;
if (env('RECORD') === '1') {
  REC = new Recorder(async p => { const { data, error } = await db.rpc('rec_write', { p }); if (error) throw new Error(error.message); stat.rec = data; });
  const nTop = +env('REC_TOP', '50'), nBig = +env('REC_BIG', '20'); let socks: WebSocket[] = [], recSyms: string[] = [];
  const startRec = async () => {
    const top = await topSymbols(nTop); if (top.join() === recSyms.join()) return; recSyms = top;
    for (const w of socks) w.close(); socks = [];
    klineUrls(top).forEach((u, i) => { const get = stream('rec-kline-' + i, u, m => { const r = parseKline(m); if (r) REC!.addFlow(r); }); setTimeout(() => { const w = get(); if (w) socks.push(w); }, 1000); });
    const getB = stream('rec-big', aggUrl(top.slice(0, nBig)), m => { const r = parseAggTrade(m); if (r) REC!.addBig(r); }); setTimeout(() => { const w = getB(); if (w) socks.push(w); }, 1000);
    /* boşluk doldurma: son 60 dk kapanmış mumlar (yeniden başlatmada kaçanlar; tekrar yazılırsa tek satır kalır) */
    /* Binance REST engelliyse atlanır: alıcı hacmi yalnızca Binance mumunda var, akış canlıdan dolmaya devam eder */
    for (const sym of top){ try { const r = await binanceGet(`/fapi/v1/klines?symbol=${sym}&interval=1m&limit=61`, 8000); if (!r) break;
      if (r.ok) (await r.json()).slice(0, -1).forEach((k: any[]) => REC!.addFlow(restKline(sym, k))); else await r.body?.cancel(); } catch { /* sonraki günlük yenilemede */ } }
    log('kayıt başladı', top.length, 'parite');
  };
  startRec().catch(e => { stat.err = 'kayıt: ' + e; });
  /* Bybit likidasyonları: Bybit'te toplu akış yok, parite başına abonelik. Liste 6 saatte bir yenilenir. */
  const nLiq = +env('LIQ_BYBIT', '200'), liqList = async () => { if (nLiq <= 0) return; const l = await bybitTop(nLiq); if (l.length) { bybitLiq = l; stat.bybit_liq = l.length; bybitResub(); } };
  liqList().catch(e => { stat.err = 'bybit liste: ' + e; }); setInterval(() => liqList().catch(e => { stat.err = 'bybit liste: ' + e; }), 6 * 3600e3);
  setInterval(() => startRec().catch(e => { stat.err = 'kayıt: ' + e; }), 24 * 3600e3);   // parite listesi günde bir
  setInterval(() => REC!.flush(), 5000);
}
/* ---------- haber / paylaşım takibi (NEWS=1): kaynaklar news_sources tablosunda, sonuçlar news_items ---------- */
const NEWS = env('NEWS') === '1', news = { polled: 0, saved: 0, err: '' as string, last: {} as Record<string, number> };
if (NEWS) {
  const seen = new Seen(); let known = new Set<string>(), srcs: Src[] = [];
  const refresh = async () => {
    try { known = new Set(await topSymbols(400)); } catch (e) { news.err = 'pariteler: ' + e; }
    const { data, error } = await db.from('news_sources').select('id,kind,handle,name,lang').eq('active', true); if (error) news.err = 'kaynaklar: ' + error.message; else srcs = data as Src[];
  };
  const tick = async () => {
    for (const s of srcs) {
      if (Date.now() - (news.last[s.id] ?? 0) < pollEvery(s.kind)) continue;
      const q = feedReq(s, env('X_BEARER')); if (!q) continue; news.last[s.id] = Date.now();
      try {
        const r = await fetch(q.url, { headers: q.headers, signal: AbortSignal.timeout(10000) }); news.polled++;
        if (!r.ok) { news.err = `${s.id}: HTTP ${r.status}`; continue; }
        const items = seen.fresh(parse(s, await r.text())).map(i => {
          const syms = extractSyms(i.title, known), recent = Date.now() - Date.parse(i.published_at) < 10 * 60e3;
          const px = recent ? Object.fromEntries(syms.map(y => [y, lastPx.get('binancef:' + y)]).filter(([, v]) => v)) : {};   // yalnızca yeni paylaşımda o anki fiyat
          return { ...i, syms, px: Object.keys(px).length ? px : null };
        });
        if (!items.length) continue;
        const { error } = await db.from('news_items').upsert(items, { onConflict: 'src,ext_id', ignoreDuplicates: true });
        if (error) news.err = 'yazma: ' + error.message; else news.saved += items.length;
      } catch (e) { news.err = `${s.id}: ${e}`; }
    }
  };
  refresh().then(tick); setInterval(refresh, 30 * 60e3); setInterval(() => tick().catch(e => news.err = String(e)), 30e3);
}
/* ---------- saniyelik akış (FLOW1S=1): seçili paritelerin her işlemi saniye kutusuna, dakikada bir satır ---------- */
const SEC = env('FLOW1S') === '1' ? new SecFlow() : null, sec = { rows: 0, fails: 0, err: '', syms: [] as string[] };
if (SEC) {
  sec.syms = env('FLOW1S_SYMS', 'BTCUSDT,ETHUSDT,SOLUSDT,XRPUSDT,DOGEUSDT').split(',').map(x => x.trim().toUpperCase()).filter(Boolean);
  stream('flow1s', aggUrl(sec.syms), m => { const t = parseTrade(m); if (t) SEC.add(t); })();
  setInterval(() => SEC.tick(Date.now()), 1000);
  setInterval(async () => { const rows = SEC.take(); if (!rows.length) return;
    const { error } = await db.rpc('flow1s_write', { p: rows }); if (error) { sec.fails++; sec.err = error.message; SEC.out.unshift(...rows.slice(-2000)); } else sec.rows += rows.length; }, 10000);
}
/* ---------- işlem bandı (TAPE=1): seçili paritelerin her işlemi diske (Fly volume), saatlik gzip dosyaları ---------- */
const TAPE_DIR = env('TAPE_DIR', '/data/tape'), TAPE = env('TAPE') === '1' ? new TapeWriter(denoFS, TAPE_DIR, +env('TAPE_DAYS', '30')) : null;
const tapeSyms = env('TAPE_SYMS', 'BTCUSDT,ETHUSDT').split(',').map(x => x.trim().toUpperCase()).filter(Boolean);
if (TAPE) {
  stream('tape', aggUrl(tapeSyms), m => { const t = parseAgg(m); if (t) TAPE.add(t); })();
  setInterval(() => TAPE.flush().catch(e => { TAPE.stat.lastErr = String(e); }), 30e3);
  setTimeout(() => TAPE.prune().catch(() => {}), 60e3); setInterval(() => TAPE.prune().catch(() => {}), 6 * 3600e3);
  addEventListener('unload', () => { TAPE.flush(); });
}
/* bant dosyaları: yalnızca sunucu anahtarıyla (Bearer SUPABASE_SERVICE_ROLE_KEY). /tape → liste, /tape/SYM/GÜN/SS.csv(.gz)|json → dosya (.csv: içinde bulunulan saat) */
async function tapeHttp(req: Request, path: string): Promise<Response> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY'); if (!key || req.headers.get('authorization') !== 'Bearer ' + key) return new Response('yetkisiz', { status: 401 });
  if (path === '/tape' || path === '/tape/') {
    const out: Record<string, Record<string, { file: string; bytes: number }[]>> = {};
    for (const sym of await denoFS.list(TAPE_DIR).catch(() => [] as string[])) { out[sym] = {};
      for (const day of await denoFS.list(`${TAPE_DIR}/${sym}`).catch(() => [] as string[])) {
        const files: { file: string; bytes: number }[] = []; for (const f of await denoFS.list(`${TAPE_DIR}/${sym}/${day}`).catch(() => [] as string[])) files.push({ file: f, bytes: (await Deno.stat(`${TAPE_DIR}/${sym}/${day}/${f}`)).size });
        out[sym][day] = files; } }
    return Response.json({ dir: TAPE_DIR, syms: tapeSyms, files: out });
  }
  const m = path.match(/^\/tape\/([A-Z0-9]{2,20})\/(\d{4}-\d{2}-\d{2})\/(\d{2})\.(csv|csv\.gz|json)$/); if (!m) return new Response('bulunamadı', { status: 404 });
  try { const data = await Deno.readFile(`${TAPE_DIR}/${m[1]}/${m[2]}/${m[3]}.${m[4]}`);
    return new Response(data, { headers: { 'content-type': m[4] === 'json' ? 'application/json' : m[4] === 'csv' ? 'text/csv; charset=utf-8' : 'application/gzip' } }); }
  catch { return new Response('bulunamadı', { status: 404 }); }
}
/* ---------- laboratuvar (LAB, FLOW1S açıkken; 21 Ara'dan beri FLOW1S=0, frekans askıda: hesap çalışmaz, kod kalır): biten her UTC günü için günlük hesaplar → lab_daily. Saatte bir bakılır. ---------- */
const LAB_V = 1, lab = { runs: 0, days: [] as string[], err: '', last: 0 };
async function flowRows(sym: string, from: number, to: number): Promise<SecRow[]> {
  const out: SecRow[] = [];
  for (let off = 0; ; off += 1000) {
    const { data, error } = await db.from('flow_1s').select('sym,t,b,s,n,c').eq('sym', sym).gte('t', new Date(from * 1000).toISOString()).lt('t', new Date(to * 1000).toISOString()).order('t').range(off, off + 999);
    if (error) throw new Error('flow_1s: ' + error.message); for (const r of data ?? []) out.push({ ...r, t: Date.parse(r.t) } as SecRow); if (!data || data.length < 1000) break;
  }
  return out;
}
async function labDay(day: string) {
  const from = Date.parse(day + 'T00:00:00Z') / 1000, to = from + DAY, ext = to + 1200, rows: Record<string, unknown>[] = [], S: Record<string, ReturnType<typeof daySeries>> = {};
  for (const sym of sec.syms) {
    const d = daySeries(await flowRows(sym, from - 600, ext), from - 600, ext); S[sym] = d;   // 10 dk önce (pencere) + 20 dk sonra (ileri getiri)
    const core = { has: d.has.subarray(600, 600 + DAY), cnt: d.cnt.subarray(600, 600 + DAY) };
    const q = quality(core.has, core.cnt); let tq = null;
    if (TAPE && tapeSyms.includes(sym)) { const hrs = ((await tapeSummary(denoFS, TAPE_DIR, [sym], (to - 1) * 1000, 24).catch(() => null)) ?? {})[sym] ?? [];
      tq = { hours: hrs.filter(h => h.state !== 'none').length, trades: hrs.reduce((a, h) => a + h.n, 0), missing: hrs.reduce((a, h) => a + h.missing + h.cut, 0), bytes: hrs.reduce((a, h) => a + h.bytes, 0) }; }
    rows.push({ day, sym, kind: 'quality', data: { ...q, tape: tq }, version: LAB_V });
    if (q.coverage < .05) continue;
    const w = welchDay(core.cnt as Float64Array, core.has as Uint8Array), fit = w.K ? slopeFit(w.P, w.L) : null, ef = w.K ? entropyFlatness(w.P, w.L) : null;
    rows.push({ day, sym, kind: 'spectral', data: { segments: w.K, beta: fit?.beta ?? null, beta_se: fit?.se ?? null, r2: fit?.r2 ?? null, entropy: ef?.entropy ?? null, flatness: ef?.flatness ?? null,
      fano: fano(core.cnt as Float64Array, core.has as Uint8Array), rhythm: rhythms(core.cnt as Float64Array, core.has as Uint8Array) }, version: LAB_V });
    rows.push({ day, sym, kind: 'flow_ic', data: flowIC(d.net, d.px, d.has, from - 600, 600, 600 + DAY), version: LAB_V });
  }
  const A = S.BTCUSDT, B = S.ETHUSDT; if (A && B) { const L = leadLag(A.cnt.subarray(600, 600 + DAY), B.cnt.subarray(600, 600 + DAY), A.has.subarray(600, 600 + DAY), B.has.subarray(600, 600 + DAY)); if (L) rows.push({ day, sym: 'BTCUSDT-ETHUSDT', kind: 'lag', data: L, version: LAB_V }); }
  const { error } = await db.from('lab_daily').upsert(rows, { onConflict: 'day,sym,kind' }); if (error) throw new Error('lab_daily: ' + error.message);
  return rows.length;
}
async function labRun() {
  if (!SEC) return; const now = Date.now() / 1000, days: string[] = [];
  for (let k = 1; k <= 3; k++) { const d0 = Math.floor(now / DAY) * DAY - k * DAY; if (now >= d0 + DAY + 1260) days.push(new Date(d0 * 1000).toISOString().slice(0, 10)); }
  const { data } = await db.from('lab_daily').select('day,version').in('day', days).eq('kind', 'quality');
  const done = new Set((data ?? []).filter(r => r.version >= LAB_V).map(r => r.day));
  for (const day of days) if (!done.has(day)) { try { const n = await labDay(day); lab.days.push(`${day}:${n}`); log('lab', day, n, 'satır'); } catch (e) { lab.err = String(e).slice(0, 200); log('lab hata', day, e); } }
  lab.runs++; lab.last = Date.now();
}
setTimeout(() => labRun().catch(e => lab.err = String(e)), 90e3); setInterval(() => labRun().catch(e => lab.err = String(e)), 3600e3);
every(5 * 60e3, pollOI, 30e3);
every(5 * 60e3, scanRun, 20e3);
every(60 * 60e3, briefRun, 2 * 60e3);

/* ---------- sosyal kart verisi: /kart (herkese açık piyasa ölçümü, 10 dk önbellek). Okuyan: tools/sosyal.mjs ---------- */
const KART_SYMS = env('SOCIAL_SYMS', 'BTCUSDT,ETHUSDT,SOLUSDT').split(',').map(s => s.trim().toUpperCase()).filter(Boolean).slice(0, 5);
let kart: { at: number; p: Promise<string> } | null = null;
function kartData(): Promise<string> {
  if (kart && Date.now() - kart.at < 10 * 60e3) return kart.p;
  const p = (async () => {
    const items = [];
    for (const s of KART_SYMS) { const [h1, h4] = await Promise.all([klines(s, '1h', 200), klines(s, '4h', 200)]); items.push({ ...metrics(s, h1, h4), closes: h1.slice(-48).map(b => b.close) }); }
    return JSON.stringify({ at: new Date().toISOString(), items });
  })();
  kart = { at: Date.now(), p }; p.catch(() => { kart = null; });   // hata önbelleğe kalmasın
  return p;
}

/* ---------- hareketli paritelerin saatlik verisi: /sicak?ek=AUSDT,BUSDT; dakikalık mum: /dakika?s=AUSDT,BUSDT (herkese açık piyasa ölçümü). Yalnız istek gelince çalışır. ---------- */
const sicak = new Sicak(binanceGet);

/* ---------- sağlık: /health (barındırma bunu yoklar) ---------- */
/* İzleme özeti (herkese açık, veri içermez): sunucu, kayıtlar ve işlem bandının saat saat kalitesi. 15 sn önbellek. */
let ozetMem: { t: number; body: unknown } | null = null;
async function ozet(): Promise<Response> {
  const H = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
  if (!ozetMem || Date.now() - ozetMem.t > 15e3) {
    const now = Date.now(), ws: Record<string, number> = {}; for (const [k, v] of Object.entries(stat.ws as Record<string, number>)) ws[k] = Math.round((now - v) / 1000);
    ozetMem = { t: now, body: { now, started: stat.started, up_min: Math.round((now - stat.started) / 60e3), mem: mem(), crash, dry: DRY, ws_age_s: ws, data: src, err: stat.err,
      rec: REC ? { buffered: REC.size, ...REC.stat } : null, flow1s: SEC ? { ...sec, pending: SEC.out.length } : null,
      lab, tape: TAPE ? { syms: tapeSyms, ...TAPE.stat, hours: await tapeSummary(denoFS, TAPE_DIR, tapeSyms, now, 48).catch(() => null) } : null } };
  }
  return Response.json(ozetMem.body, { headers: H });
}
Deno.serve({ port: +env('PORT', '8080') }, req => {
  const path = new URL(req.url).pathname; if (path.startsWith('/tape')) return tapeHttp(req, path);
  if (path === '/ozet') return ozet();
  if (path === '/kart') return kartData().then(b => new Response(b, { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=300', 'access-control-allow-origin': '*' } }),
    e => Response.json({ error: String(e).slice(0, 200) }, { status: 502 }));
  if (path === '/dakika') return sicak.dakika(ekListe(new URL(req.url).searchParams.get('s'))).then(b => Response.json(b, { headers: { 'cache-control': 'no-store' } }));
  if (path === '/sicak') return sicak.oku(ekListe(new URL(req.url).searchParams.get('ek'))).then(b => Response.json(b, { headers: { 'cache-control': 'no-store' } }),
    e => Response.json({ error: String(e).slice(0, 200) }, { status: 503 }));
  if (path !== '/health') return new Response('Gogili iş sunucusu', { status: 200 });
  const fresh = Object.values(stat.ws as Record<string, number>).some(t => Date.now() - t < 60e3);
  return Response.json({ ok: fresh, dry: DRY, mem: mem(), crash, up_min: Math.round((Date.now() - stat.started) / 60e3), ...stat, data: src, rec: REC ? { buffered: REC.size, ...REC.stat } : null, news: NEWS ? news : null, flow1s: SEC ? { ...sec, pending: SEC.out.length } : null, sicak: sicak.stat, tape: TAPE ? { syms: tapeSyms, ...TAPE.stat } : null }, { status: fresh ? 200 : 503 });
});
log('Gogili iş sunucusu başladı', DRY ? '(deneme: push yok)' : '');
