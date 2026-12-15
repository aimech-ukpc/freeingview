import { assertEquals, assert } from 'jsr:@std/assert@1';
import { parseAgg, pathOf, TapeWriter, gunzip, parseCsv, type FS } from './tape.ts';

/* bellek içi dosya sistemi */
function memFS() {
  const files = new Map<string, string | Uint8Array>();
  const fs: FS = {
    async append(p, t) { files.set(p, ((files.get(p) as string) ?? '') + t); },
    async write(p, t) { files.set(p, t); }, async writeBytes(p, d) { files.set(p, d); }, async read(p) { const v = files.get(p); if (typeof v !== 'string') throw new Error('yok ' + p); return v; },
    async mkdir() {},
    async list(p) { const pre = p.replace(/\/$/, '') + '/', st = new Set<string>(); for (const k of files.keys()) if (k.startsWith(pre)) st.add(k.slice(pre.length).split('/')[0]); return [...st].sort(); },
    async remove(p) { for (const k of [...files.keys()]) if (k === p || k.startsWith(p + '/')) files.delete(k); },
  };
  return { fs, files };
}
const msg = (s: string, T: number, a: number, p = '68000.1', q = '0.012', m = false) => JSON.stringify({ stream: 'x', data: { e: 'aggTrade', s, T, a, p, q, m } });
const H0 = Date.parse('2026-12-15T10:59:59.000Z');

Deno.test('ayrıştırma: ham alanlar korunur, bozuk ileti atlanır', () => {
  assertEquals(parseAgg(msg('BTCUSDT', H0, 7, '68000.10', '0.0120', true)), { sym: 'BTCUSDT', T: H0, a: 7, p: '68000.10', q: '0.0120', m: 1 });
  assertEquals(parseAgg('{bozuk'), null); assertEquals(parseAgg(JSON.stringify({ data: { e: 'kline' } })), null);
  assertEquals(parseAgg(msg('BTCUSDT', H0, 1, '0')), null);
  assertEquals(pathOf('BTCUSDT', H0), { dir: 'BTCUSDT/2026-12-15', file: '10.csv' });
});

Deno.test('yazma: saatlere bölünür, başlık bir kez; saat bitince tek parça gzip, düz dosya silinir', async () => {
  const M = memFS(), w = new TapeWriter(M.fs, '/data/tape');
  w.add(parseAgg(msg('BTCUSDT', H0 - 1000, 100))!); w.add(parseAgg(msg('BTCUSDT', H0, 101, '68001', '0.5', true))!); await w.flush(H0 + 10);
  w.add(parseAgg(msg('BTCUSDT', H0 + 1500, 102))!); w.add(parseAgg(msg('ETHUSDT', H0 + 1600, 9))!); await w.flush(H0 + 2000);   // 11. saat ve ETH
  w.add(parseAgg(msg('BTCUSDT', H0 + 1900, 103))!); await w.flush(H0 + 3000);
  assertEquals(M.files.get('/data/tape/BTCUSDT/2026-12-15/11.csv'), 'T,a,p,q,m\n' + `${H0 + 1500},102,68000.1,0.012,0\n${H0 + 1900},103,68000.1,0.012,0\n`);
  assert(M.files.has('/data/tape/BTCUSDT/2026-12-15/10.csv'));   // saat 10 bitti ama 2 dk pay dolmadı
  await w.flush(H0 + 1000 + 130e3);   // 11:02:10 → 10'u paketle (11 hâlâ açık)
  assert(!M.files.has('/data/tape/BTCUSDT/2026-12-15/10.csv'));
  const r = parseCsv(await gunzip(M.files.get('/data/tape/BTCUSDT/2026-12-15/10.csv.gz') as Uint8Array));
  assertEquals([r.a, r.m, r.bad], [[100, 101], [0, 1], 0]);
  assert(M.files.has('/data/tape/BTCUSDT/2026-12-15/11.csv') && M.files.has('/data/tape/ETHUSDT/2026-12-15/11.csv'));
  assertEquals([w.stat.written, w.stat.files, w.stat.packed], [5, 3, 1]);
});

Deno.test('kalite: kaçırılan, tekrar eden ve sırası bozuk işlemler sayılır; tekrar ve sıra dışı yazılmaz', async () => {
  const M = memFS(), w = new TapeWriter(M.fs, '/r');
  for (const a of [10, 11, 11, 15, 14, 16]) w.add(parseAgg(msg('BTCUSDT', H0 + a, a))!);
  await w.flush(H0 + 10);
  const q = JSON.parse(M.files.get('/r/BTCUSDT/2026-12-15/10.json') as string);
  assertEquals([q.n, q.dups, q.ooo, q.gaps, q.missing, q.first_a, q.last_a], [4, 1, 1, 1, 3, 10, 16]);
  assertEquals(parseCsv(M.files.get('/r/BTCUSDT/2026-12-15/10.csv') as string).a, [10, 11, 15, 16]);
  assertEquals([w.stat.dups, w.stat.ooo, w.stat.missing], [1, 1, 3]);
});

Deno.test('yazma hatası: tampon korunur, sonraki turda yazılır', async () => {
  const M = memFS(); let fail = true; const fs: FS = { ...M.fs, async append(p, d) { if (fail) throw new Error('disk dolu'); await M.fs.append(p, d); } };
  const w = new TapeWriter(fs, '/r'); w.add(parseAgg(msg('BTCUSDT', H0, 1))!); await w.flush(H0 + 10);
  assertEquals([w.stat.fails, w.stat.written], [1, 0]); assert(w.stat.lastErr.includes('disk dolu'));
  fail = false; await w.flush(H0 + 20); assertEquals(w.stat.written, 1);
});

Deno.test('saklama: 30 günden eski gün klasörleri silinir', async () => {
  const M = memFS(), w = new TapeWriter(M.fs, '/r', 30);
  for (const d of ['2026-11-10', '2026-11-16', '2026-12-15']) await M.fs.write(`/r/BTCUSDT/${d}/00.json`, '{}');
  await w.prune(Date.parse('2026-12-15T12:00:00Z'));
  assertEquals(await M.fs.list('/r/BTCUSDT'), ['2026-11-16', '2026-12-15']);
});

import { summary } from './bant-oku.ts';
Deno.test('özet: işlem hızı, alış payı, aralık dağılımı, eksik kimlik', () => {
  const r = parseCsv('T,a,p,q,m\n1000,1,100,1,0\n1500,2,100,1,1\n2000,5,100,2,0\nbozuk\n');
  const s = summary(r) as any;
  assertEquals([s.n, s.span_s, s.buy_share, s.missing_ids, s.bad_lines, s.dt_ms.p50], [3, 1, 0.75, 2, 1, 500]);
});

import { tapeSummary } from './tape.ts';
Deno.test('izleme özeti: saat saat durum, saatler arası kesinti, kayıt olmayan saatler', async () => {
  const M = memFS(), now = Date.parse('2026-12-15T12:30:00Z'), q = (n: number, a0: number, a1: number, missing = 0) => JSON.stringify({ n, first_a: a0, last_a: a1, missing, dups: 0, ooo: 0, gaps: missing ? 1 : 0, max_gap_ms: 900, first_T: 0, last_T: 0 });
  await M.fs.write('/r/BTCUSDT/2026-12-15/09.json', q(100, 1, 100)); await M.fs.writeBytes('/r/BTCUSDT/2026-12-15/09.csv.gz', new Uint8Array(10));
  await M.fs.write('/r/BTCUSDT/2026-12-15/10.json', q(50, 101, 150, 2)); await M.fs.writeBytes('/r/BTCUSDT/2026-12-15/10.csv.gz', new Uint8Array(10));
  await M.fs.write('/r/BTCUSDT/2026-12-15/12.json', q(30, 400, 429)); await M.fs.write('/r/BTCUSDT/2026-12-15/12.csv', 'x');   // 11 yok: sunucu kapalı
  const s = await tapeSummary(M.fs, '/r', ['BTCUSDT'], now, 3);
  assertEquals(s.BTCUSDT.map(r => [r.hour, r.state, r.n, r.missing, r.cut]), [
    ['2026-12-15T10', 'packed', 50, 2, 0], ['2026-12-15T11', 'none', 0, 0, 0], ['2026-12-15T12', 'open', 30, 0, 249]]);
});

Deno.test('yeniden başlama: saatin önceki kaydı korunur, aradaki işlemler kaçırılan sayılır', async () => {
  const M = memFS(), w1 = new TapeWriter(M.fs, '/r');
  for (const a of [1, 2, 3]) w1.add(parseAgg(msg('BTCUSDT', H0 - 5000 + a, a))!); await w1.flush(H0 - 4000);
  const w2 = new TapeWriter(M.fs, '/r');   // yeni süreç, aynı saat
  for (const a of [10, 11]) w2.add(parseAgg(msg('BTCUSDT', H0 - 1000 + a, a))!); await w2.flush(H0 - 900);
  w2.add(parseAgg(msg('BTCUSDT', H0 - 500, 12))!); await w2.flush(H0 - 400);   // ikinci boşaltma: taban yeniden eklenmez
  const q = JSON.parse(M.files.get('/r/BTCUSDT/2026-12-15/10.json') as string);
  assertEquals([q.n, q.first_a, q.last_a, q.missing, q.gaps], [6, 1, 12, 6, 1]);
  assertEquals(parseCsv(M.files.get('/r/BTCUSDT/2026-12-15/10.csv') as string).a, [1, 2, 3, 10, 11, 12]);   // başlık bir kez
});
