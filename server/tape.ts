// İşlem bandı (tape): seçili paritelerin Binance Vadeli aggTrade işlemlerinin TEK TEK kaydı. İç araştırma laboratuvarı içindir.
// Tasarım: docs/arastirma-lab.md. Saf kısım (satır biçimi, dosya yolu, kalite sayacı, ayrıştırıcı) test edilir; disk ve ağ main.ts'te.
//
// Dosya: <kök>/<SYM>/<YYYY-MM-DD>/<HH>.csv (UTC saat, içinde bulunulan saat; düz metin, 30 sn'de bir eklenir).
// Saat bitince tek parça gzip'e sıkıştırılır: <HH>.csv.gz, düz dosya silinir. (Art arda eklenen gzip parçaları her okuyucuda
// çalışmıyor — Deno'nun açıcısı dahil — bu yüzden tek parça.) Yanında <HH>.json: o saatin kalite sayaçları.
// Satır: T,a,p,q,m  → T işlem zamanı (ms), a Binance toplu işlem kimliği (sıralı), p fiyat, q miktar, m 1 = alıcı pasif (agresif SATIŞ), 0 = agresif ALIŞ.
// Ham borsa alanları değiştirilmeden yazılır (fiyat ve miktar metin olarak), dönüştürme analizde yapılır.

export type Tick = { sym: string; T: number; a: number; p: string; q: string; m: 0 | 1 };
export function parseAgg(raw: string): Tick | null {
  let x: any; try { x = JSON.parse(raw); } catch { return null; }
  const d = x?.data ?? x; if (d?.e !== 'aggTrade' || typeof d.s !== 'string') return null;
  const T = +d.T, a = +d.a; if (!Number.isFinite(T) || !Number.isFinite(a) || !(+d.p > 0) || !(+d.q > 0)) return null;
  return { sym: d.s, T, a, p: String(d.p), q: String(d.q), m: d.m ? 1 : 0 };
}
export const line = (t: Tick) => `${t.T},${t.a},${t.p},${t.q},${t.m}\n`;
export const HEADER = 'T,a,p,q,m\n';
const pad = (n: number) => String(n).padStart(2, '0');
export function pathOf(sym: string, T: number) { const d = new Date(T); return { dir: `${sym}/${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, file: `${pad(d.getUTCHours())}.csv` }; }

/* Kalite: kimlik sırası (a) ardışık olmalı. Boşluk = kaçırılan işlem (ör. yeniden bağlanma), tekrar = aynı kimlik ikinci kez,
   sıra dışı = önceki kimlikten küçük. Saat bazında sayılır, dosyanın yanına .json olarak yazılır. */
export type Quality = { n: number; first_a: number; last_a: number; first_T: number; last_T: number; gaps: number; missing: number; dups: number; ooo: number; max_gap_ms: number };
export const emptyQ = (): Quality => ({ n: 0, first_a: 0, last_a: 0, first_T: 0, last_T: 0, gaps: 0, missing: 0, dups: 0, ooo: 0, max_gap_ms: 0 });
/* Yeniden başlamada: diskteki saat kaydı (önceki süreç) + bu sürecin sayaçları. Aradaki kimlik farkı kaçırılan sayılır. */
export function mergeQ(base: Quality | null, cur: Quality): Quality {
  if (!base || !base.n) return cur; if (!cur.n) return base;
  const jump = cur.first_a > base.last_a + 1 ? cur.first_a - base.last_a - 1 : 0;
  return { n: base.n + cur.n, first_a: base.first_a, last_a: cur.last_a, first_T: base.first_T, last_T: cur.last_T, gaps: base.gaps + cur.gaps + (jump ? 1 : 0),
    missing: base.missing + cur.missing + jump, dups: base.dups + cur.dups, ooo: base.ooo + cur.ooo, max_gap_ms: Math.max(base.max_gap_ms, cur.max_gap_ms, jump ? cur.first_T - base.last_T : 0) };
}
export function track(q: Quality, prev: { a: number; T: number } | null, t: Tick): 'ok' | 'dup' | 'ooo' {
  if (prev) {
    if (t.a === prev.a) { q.dups++; return 'dup'; }
    if (t.a < prev.a) { q.ooo++; return 'ooo'; }
    if (t.a > prev.a + 1) { q.gaps++; q.missing += t.a - prev.a - 1; }
    q.max_gap_ms = Math.max(q.max_gap_ms, t.T - prev.T);
  }
  if (!q.n) { q.first_a = t.a; q.first_T = t.T; } q.n++; q.last_a = t.a; q.last_T = t.T; return 'ok';
}

/* Okuma (analiz tarafı): gzip'i açılmış CSV metninden diziler. Bozuk satırlar sayılır ve atlanır. */
export function parseCsv(text: string) {
  const L = text.split('\n'), T: number[] = [], a: number[] = [], p: number[] = [], q: number[] = [], m: number[] = []; let bad = 0;
  for (const s of L) { if (!s || s === 'T,a,p,q,m') continue; const f = s.split(','); if (f.length !== 5) { bad++; continue; }
    const v = f.map(Number); if (!v.every(Number.isFinite)) { bad++; continue; } T.push(v[0]); a.push(v[1]); p.push(v[2]); q.push(v[3]); m.push(v[4]); }
  return { T, a, p, q, m, bad };
}
export async function gunzip(bytes: Uint8Array): Promise<string> {
  return await new Response(new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
export async function gzip(text: string): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
}

/* Yazıcı: parite + saat başına tampon; her boşaltmada düz CSV'ye eklenir. Saati geçmiş düz dosyalar gzip'lenir.
   fs soyutlaması test için: gerçekte Deno dosya API'si. Tutma süresi: `days` günden eski gün klasörleri silinir. */
export type FS = { append(path: string, text: string): Promise<void>; write(path: string, text: string): Promise<void>; writeBytes(path: string, data: Uint8Array): Promise<void>;
  read(path: string): Promise<string>; mkdir(path: string): Promise<void>; list(path: string): Promise<string[]>; remove(path: string): Promise<void>; size?(path: string): Promise<number> };
export class TapeWriter {
  private buf = new Map<string, string[]>();                         // anahtar: sym/gün/SS.csv
  private prev = new Map<string, { a: number; T: number }>();
  private q = new Map<string, Quality>();                            // saat dosyası başına kalite (bu süreç)
  private base = new Map<string, Quality | null>();                  // aynı saatin diskteki kaydı (önceki süreç)
  stat = { ticks: 0, written: 0, files: 0, packed: 0, packed_bytes: 0, fails: 0, lastErr: '', dups: 0, ooo: 0, missing: 0 };
  constructor(private fs: FS, private root: string, private days = 30) {}
  add(t: Tick) {
    const { dir, file } = pathOf(t.sym, t.T), key = `${dir}/${file}`;
    let hq = this.q.get(key); if (!hq) { hq = emptyQ(); this.q.set(key, hq); }
    const r = track(hq, this.prev.get(t.sym) ?? null, t); this.stat.ticks++;
    if (r === 'dup') { this.stat.dups++; return; } if (r === 'ooo') { this.stat.ooo++; return; }
    this.prev.set(t.sym, { a: t.a, T: t.T }); let b = this.buf.get(key); if (!b) { b = []; this.buf.set(key, b); } b.push(line(t));
  }
  async flush(now = Date.now()) {
    for (const key of [...this.buf.keys()]) {
      const lines = this.buf.get(key)!; if (!lines.length) { this.buf.delete(key); continue; }
      const [sym, day, file] = key.split('/'), dir = `${this.root}/${sym}/${day}`, path = `${dir}/${file}`;
      try {
        await this.fs.mkdir(dir);
        const isNew = !(await this.fs.list(dir)).includes(file);
        await this.fs.append(path, (isNew ? HEADER : '') + lines.join('')); if (isNew) this.stat.files++;
        this.stat.written += lines.length; this.buf.delete(key);
        const jp = path.replace(/\.csv$/, '.json');
        if (!this.base.has(key)) { let b: Quality | null = null; if (!isNew) { try { b = JSON.parse(await this.fs.read(jp)); } catch { b = null; } } this.base.set(key, b); }
        await this.fs.write(jp, JSON.stringify(mergeQ(this.base.get(key) ?? null, this.q.get(key)!)));
      } catch (e) { this.stat.fails++; this.stat.lastErr = String(e).slice(0, 200); }   // tampon kalır, sonraki turda yeniden denenir
    }
    this.stat.missing = [...this.q.values()].reduce((s, x) => s + x.missing, 0);
    await this.pack(now);
    for (const k of this.q.keys()) if (!this.buf.has(k) && hourOf(k) < now - 2 * 3600e3){ this.q.delete(k); this.base.delete(k); }   // dosyada duruyor
  }
  /* saati bitmiş düz dosyaları (2 dk pay) tek parça gzip'e çevir */
  async pack(now = Date.now()) {
    for (const sym of await this.fs.list(this.root).catch(() => [] as string[]))
      for (const day of await this.fs.list(`${this.root}/${sym}`).catch(() => [] as string[]))
        for (const f of await this.fs.list(`${this.root}/${sym}/${day}`).catch(() => [] as string[])) {
          if (!/^\d{2}\.csv$/.test(f) || this.buf.has(`${sym}/${day}/${f}`)) continue;
          if (hourOf(`${sym}/${day}/${f}`) + 3600e3 + 120e3 > now) continue;
          const p = `${this.root}/${sym}/${day}/${f}`;
          try { const gz = await gzip(await this.fs.read(p)); await this.fs.writeBytes(p + '.gz', gz); await this.fs.remove(p); this.stat.packed++; this.stat.packed_bytes += gz.length; }
          catch (e) { this.stat.fails++; this.stat.lastErr = 'sıkıştırma: ' + String(e).slice(0, 180); }
        }
  }
  async prune(now = Date.now()) {
    const cut = new Date(now - this.days * 864e5).toISOString().slice(0, 10);
    for (const sym of await this.fs.list(this.root).catch(() => [] as string[]))
      for (const day of await this.fs.list(`${this.root}/${sym}`).catch(() => [] as string[]))
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && day < cut) await this.fs.remove(`${this.root}/${sym}/${day}`).catch(() => {});
  }
}
/* İzleme özeti: son `hours` saatin her saat dosyası için kalite sayaçları ve boyut. Ayrıca saatler arası kesinti:
   bir saatin ilk kimliği, önceki saatin son kimliğinden 1'den fazla büyükse aradaki işlemler kaçırılmıştır (ör. sunucu kapalıyken).
   Hiç dosya olmayan saatler `none` olarak döner (kayıt yok). Sonuç küçük: dosya içeriği okunmaz, yalnızca .json. */
export type HourRow = { hour: string; state: 'open' | 'packed' | 'none'; n: number; missing: number; dups: number; ooo: number; max_gap_ms: number; bytes: number; cut: number };
export async function tapeSummary(fs: FS, root: string, syms: string[], now = Date.now(), hours = 48) {
  const out: Record<string, HourRow[]> = {};
  for (const sym of syms) {
    const rows: HourRow[] = []; let prevLast = 0;
    const startH = Math.floor(now / 3600e3) - hours + 1;
    const days = new Set<string>(); for (let h = startH; h <= startH + hours; h++) days.add(new Date(h * 3600e3).toISOString().slice(0, 10));
    const have = new Map<string, string[]>(); for (const d of days) have.set(d, await fs.list(`${root}/${sym}/${d}`).catch(() => [] as string[]));
    for (let h = startH - 1; h < startH + hours; h++) {
      const iso = new Date(h * 3600e3).toISOString(), day = iso.slice(0, 10), hh = iso.slice(11, 13), files = have.get(day) ?? [];
      const packed = files.includes(`${hh}.csv.gz`), open = files.includes(`${hh}.csv`), dir = `${root}/${sym}/${day}`;
      let q: Quality | null = null; if (files.includes(`${hh}.json`)) { try { q = JSON.parse(await fs.read(`${dir}/${hh}.json`)); } catch { q = null; } }
      const bytes = fs.size ? await fs.size(`${dir}/${hh}.csv${packed ? '.gz' : ''}`).catch(() => 0) : 0;
      const cut = q && q.n && prevLast && q.first_a > prevLast + 1 ? q.first_a - prevLast - 1 : 0;
      if (q && q.n) prevLast = q.last_a;
      if (h < startH) continue;   // yalnızca önceki saatin son kimliği için okundu
      rows.push({ hour: `${day}T${hh}`, state: packed ? 'packed' : open ? 'open' : 'none', n: q?.n ?? 0, missing: q?.missing ?? 0, dups: q?.dups ?? 0, ooo: q?.ooo ?? 0, max_gap_ms: q?.max_gap_ms ?? 0, bytes, cut });
    }
    out[sym] = rows;
  }
  return out;
}
const hourOf = (key: string) => { const [, day, file] = key.split('/'); return Date.parse(`${day}T${file.slice(0, 2)}:00:00Z`); };

/* Deno dosya sistemi */
export const denoFS: FS = {
  async append(path, text) { await Deno.writeTextFile(path, text, { append: true, create: true }); },
  async writeBytes(path, data) { await Deno.writeFile(path, data); },
  async read(path) { return await Deno.readTextFile(path); },
  async size(path) { return (await Deno.stat(path)).size; },
  async write(path, text) { await Deno.writeTextFile(path, text); },
  async mkdir(path) { await Deno.mkdir(path, { recursive: true }); },
  async list(path) { const out: string[] = []; for await (const e of Deno.readDir(path)) out.push(e.name); return out.sort(); },
  async remove(path) { await Deno.remove(path, { recursive: true }); },
};
