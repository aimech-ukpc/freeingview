// Sosyal kart (tools/sosyal-lib.mjs): kart taşmadan çizilir, tavsiye kelimeleri süzülür, AI cevabı süzgeçten geçmezse kalıp metin.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { cardHtml, guard, fallbackText, texts, writeBody, DISCLAIMER } from '../tools/sosyal-lib.mjs';
import { THEMES, PROMO, PLAN, themeFor, promoDur, fallbackScript, acceptScript, writeScript, promoCaption, promoHtml, tts, adHtml, adTimeline, audioArgs } from '../tools/sosyal-tanitim.mjs';

const data = JSON.parse(readFileSync(new URL('../tools/sosyal-ornek.json', import.meta.url), 'utf8'));
const wordmark = readFileSync(new URL('../img/gogili-wordmark.svg', import.meta.url), 'utf8');

test('kart 1080×1350 içinde kalır, üç parite ve not görünür', async ({ page }) => {
  await page.setViewportSize({ width: 1080, height: 1350 });
  await page.setContent(cardHtml(data, wordmark, { sample: true, fonts: false }));
  await expect(page.locator('.row')).toHaveCount(3);
  await expect(page.locator('footer')).toContainText(DISCLAIMER);
  await expect(page.locator('.sample')).toHaveText('ÖRNEK VERİ');
  const rows = await page.locator('.rows').boundingBox(), foot = await page.locator('footer').boundingBox();
  expect(rows.y + rows.height, 'paritelar alt bilgiyle çakışmaz').toBeLessThanOrEqual(foot.y);
  expect(foot.y + foot.height).toBeLessThanOrEqual(1350);
  expect(await page.evaluate(() => document.body.scrollHeight)).toBeLessThanOrEqual(1350);
});

test('süzgeç: tavsiye kelimesi yakalanır, "alıcı" yakalanmaz', () => {
  expect(guard('BTC için alım fırsatı, hedef 100 bin').ok).toBe(false);
  expect(guard('Alıcı payı %54, 4 saatlik eğilim yükseliş.').ok).toBe(true);
});

test('kalıp metin 240 karakteri aşmaz, X metni 280 içinde ve bağlantısız', () => {
  const b = fallbackText(data.items), t = texts(b);
  expect(b.length).toBeLessThanOrEqual(240);
  expect(t.x.length).toBeLessThanOrEqual(280);
  expect(t.x).not.toContain('gogili.app');
  expect(t.tg).toContain('gogili.app');
});

test('AI tavsiye yazarsa kalıp metne döner', async () => {
  const fake = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'BTC al, hedef 100 bin.' } }] }) });
  expect((await writeBody(data.items, 'k', ['m'], fake)).by).toBe('kalıp');
  const good = async () => ({ ok: true, json: async () => ({ model: 'm', choices: [{ message: { content: 'Üç paritede de alıcı payı yarının altında.' } }] }) });
  expect((await writeBody(data.items, 'k', ['m'], good)).body).toBe('Üç paritede de alıcı payı yarının altında.');
});

test('AI başarısız olunca nedeni kaydedilir', async () => {
  const http = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'No auth credentials found' } }) });
  const r = await writeBody(data.items, 'k', ['m1'], http);
  expect(r.by).toBe('kalıp');
  expect(r.why[0]).toContain('HTTP 401');
  expect((await writeBody(data.items, '', ['m1'])).why[0]).toContain('OPENROUTER_KEY yok');
});

test('tanıtım: kalıp seslendirmeler kurallara uyar, AI aşırı iddiada kalıba döner', async () => {
  for (const th of THEMES) {
    const s = fallbackScript(th, data.items);
    expect(acceptScript(s), th).toBeNull();
    const c = promoCaption(th, s);
    expect(c).toContain('gogili.app'); expect(c).toContain(DISCLAIMER); expect(c).not.toContain('nokta app');
  }
  expect(acceptScript('Gogili ile sınırsız soru sor. gogili nokta app')).toBe('AI sınırsız denmiş');
  expect(acceptScript('Yapay zekâ asistanı sınırsız. gogili nokta app')).toBe('AI sınırsız denmiş');
  expect(acceptScript('Çizim sınırsız, reklam yok. gogili nokta app')).toBeNull();
  expect(acceptScript('Gogili ile para kazan. gogili nokta app')).not.toBeNull();
  expect(acceptScript('Çizim sınırsız.')).toContain('bitmiyor');
  const over = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'Sınırsız yapay zekâ sorusu bedava. gogili nokta app' } }] }) });
  expect((await writeScript('ai', data.items, data.at, 'k', ['m'], over)).by).toBe('kalıp');
  const ok = async () => ({ ok: true, json: async () => ({ model: 'm', choices: [{ message: { content: 'Grafiğe Türkçe sor. İlk beş soru ücretsiz. gogili nokta app' } }] }) });
  expect((await writeScript('ai', data.items, data.at, 'k', ['m'], ok)).by).toBe('m');
});

test('tanıtım: tema sırayla döner, süre sese göre', () => {
  const d0 = Date.UTC(2026, 11, 16, 6), set = new Set([0, 1, 2].map(k => themeFor(new Date(d0 + k * 86400e3).toISOString())));
  expect(set.size).toBe(3);
  expect(themeFor(new Date(d0).toISOString(), 'nabiz')).toBe('nabiz');
  expect(promoDur(0)).toBe(PROMO.minDur);
  expect(promoDur(14.2)).toBe(17);
  expect(promoDur(60)).toBe(PROMO.maxDur);
});

test('seslendirme: hata dönerse ses yok, nedeni var', async () => {
  const err = async () => ({ ok: false, status: 400, headers: new Headers({ 'content-type': 'application/json' }), arrayBuffer: async () => new TextEncoder().encode('{"error":"bad voice"}').buffer });
  const r = await tts('k', 'merhaba', { fetchFn: err });
  expect(r.audio).toBeUndefined(); expect(r.why).toContain('bad voice');
  const mp3 = async () => ({ ok: true, status: 200, headers: new Headers({ 'content-type': 'audio/mpeg' }), arrayBuffer: async () => new Uint8Array(5000).buffer });
  expect((await tts('k', 'merhaba', { fetchFn: mp3 })).audio.length).toBe(5000);
});

for (const th of THEMES) test(`tanıtım videosu (${th}): başta boş, güvenli alanda, sonda marka ve not`, async ({ page }) => {
  const dur = 14, endAt = dur - 3.5;
  await page.setViewportSize({ width: PROMO.w, height: PROMO.h });
  await page.setContent(promoHtml(th, data, wordmark, { fonts: false, dur }));
  const op = s => page.locator(s).first().evaluate(e => +getComputedStyle(e).opacity), first = th === 'nabiz' ? '.row' : '#sc1';
  expect(await op('#end')).toBe(0);
  expect(await op(first)).toBe(0);
  await page.evaluate(t => window.frame(t), endAt - 0.1);
  expect(await op(first)).toBe(1);
  expect(await op('#end')).toBe(0);
  const bottom = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#sc *')].map(e => e.getBoundingClientRect().bottom)));
  expect(bottom, 'TikTok yazı alanına girmez').toBeLessThanOrEqual(PROMO.h - PROMO.safeBottom);
  if (th === 'ai') { await expect(page.locator('#at')).toContainText('%'); expect(await op('#bd')).toBe(1); }
  if (th === 'sinirsiz') { await expect(page.locator('#n')).toHaveText('∞'); expect(await op('#pl span:last-child')).toBe(1); }
  if (th === 'nabiz') await expect(page.locator('.row').nth(2).locator('.ch')).toHaveText(/^[+−]%\d/);
  await page.evaluate(d => window.frame(d), dur);
  expect(await op('#end')).toBe(1);
  await expect(page.locator('#end')).toContainText(DISCLAIMER);
  await expect(page.locator('#end')).toContainText('gogili.app');
});

test('reklam kurgusu: zaman çizelgesi boşluksuz, sesli ve sessiz ses izi argümanları', () => {
  for (const th of THEMES) {
    const tl = adTimeline(th, 18);
    expect(tl.length).toBe(PLAN[th].length);
    for (let i = 1; i < tl.length; i++) expect(tl[i].t0).toBeCloseTo(tl[i - 1].t1, 5);
    expect(tl.at(-1).t1).toBeLessThanOrEqual(18);
  }
  expect(audioArgs(15, 'ses.mp3', 'o.wav').join(' ')).toContain('sidechaincompress');
  expect(audioArgs(15, null, 'o.wav').join(' ')).not.toContain('sidechaincompress');
});

const PX = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1170" height="2532"><rect width="1170" height="2532" fill="#223"/></svg>');
for (const th of THEMES) test(`reklam kurgusu (${th}): kanca, kareler ve alt yazı, sonda marka ve not`, async ({ page }) => {
  const dur = 17, shots = Object.fromEntries(PLAN[th].map(s => [s.id, PX]));
  await page.setViewportSize({ width: PROMO.w, height: PROMO.h });
  await page.setContent(adHtml(th, shots, data, wordmark, { fonts: false, dur }));
  const op = s => page.locator(s).first().evaluate(e => +getComputedStyle(e).opacity);
  await page.evaluate(() => window.frame(1.2));
  expect(await op('#hook')).toBe(1);
  const tl = adTimeline(th, dur);
  for (const s of tl) {
    await page.evaluate(t => window.frame(t), (s.t0 + s.t1) / 2);
    expect(await op('#hook')).toBe(0);
    expect(await op('#im-' + s.id)).toBe(1);
    await expect(page.locator('#cap')).toHaveText(s.cap);
    const cap = await page.locator('#cap').boundingBox();
    expect(cap.y + cap.height, 'alt yazı TikTok alanının üstünde').toBeLessThanOrEqual(PROMO.h - PROMO.safeBottom);
  }
  await page.evaluate(d => window.frame(d), dur);
  expect(await op('#end')).toBe(1);
  await expect(page.locator('#end')).toContainText(DISCLAIMER);
  await expect(page.locator('#end')).toContainText('gogili.app');
});

/* ---------- Hikâye videoları (tools/sosyal-hikaye.mjs) ---------- */
import { drawnHtml, wordTimes, captionChunks, sceneCues, DRAWN, PRODUCT } from '../tools/sosyal-anlatim.mjs';
import { STORIES, ALL, today, storyFor, resolveStory, acceptStory, writeStory, storyCaption, storySplit, storyIntro, storyDur, platformCaptions } from '../tools/sosyal-hikaye.mjs';

test('Gogili ekranı: destek ve direnç çizgileri mumlara dokunur, kesmez', async () => {
  const m = await import('../tools/sosyal-anlatim.mjs');
  const yAt = (d, x) => { const [x0, y0, x1, y1] = d.match(/-?\d+(\.\d+)?/g).map(Number); return y0 + (y1 - y0) * (x - x0) / (x1 - x0); };
  const out = [];
  let v = 420; for (let i = 0; i < 13; i++) { const o = v, c = v + Math.round(Math.sin(i * 1.9) * 38 - 16); out.push([200 + i * 56, Math.min(o, c) - 18 - (i * 7) % 20, Math.max(o, c) + 16 + (i * 11) % 18]); v = c; }
  let touchS = 0, touchR = 0;
  for (const [x, h, l] of out) {
    const s = yAt(m.SUPPORT, x), r = yAt(m.RESIST, x);
    expect(s, `destek ${x}`).toBeGreaterThan(l);           // çizgi fitilin altında (y aşağı büyür)
    expect(r, `direnç ${x}`).toBeLessThan(h);              // çizgi fitilin üstünde
    if (s - l < 9) touchS++; if (h - r < 9) touchR++;
  }
  expect(touchS).toBeGreaterThanOrEqual(2); expect(touchR).toBeGreaterThanOrEqual(2);   // iki mumdan geçer, havada durmaz
});

test('hikâye: aynı içerik kısa sürede iki kez gelmez', () => {
  for (let y = 2026; y <= 2027; y++) for (let i = 0; i < 365; i++) {
    const t = Date.UTC(y, 0, 1) + i * 86400e3, a = storyFor(new Date(t + 6 * 3600e3).toISOString()).id, b = storyFor(new Date(t + 30 * 3600e3).toISOString()).id;
    if (a !== 'bugun') expect(b, new Date(t).toISOString().slice(0, 10)).not.toBe(a);
  }
  // yıldönümü hikâyesi önceki 9 gün içinde sıradan gelmez
  for (const s of STORIES) { const [mm, dd] = s.md.split('-').map(Number);
    for (let k = 1; k <= 9; k++) expect(storyFor(new Date(Date.UTC(2027, mm - 1, dd - k, 6)).toISOString()).id).not.toBe(s.id); }
});

test('hikâye: kalıp metinler kurallara uyar, uydurma yıl ve tavsiye reddedilir', async () => {
  for (const s of [...ALL, { id: 'bugun' }]) {
    const st = resolveStory(s, data.items), f = st.fallback();
    expect(acceptStory(f, st), st.id).toBeNull();
    // Gogili'ye geçiş konuya özel: her içeriğin kendi geçiş cümlesi var ve kalıp metinde o kullanılıyor
    expect(st.link, st.id).toMatch(/Gogili/);
    expect(st.link, st.id).toMatch(/sınırsız ve ücretsiz/);
    expect(guard(st.link).ok, st.id).toBe(true);
    expect(f, st.id).toContain(st.link);
    expect(f, st.id).not.toContain('Kendi grafiğinde sen de çiz');
    expect(st.beats().length).toBeGreaterThanOrEqual(3);
  }
  const st = resolveStory(STORIES[0], data.items);
  expect(acceptStory(st.fallback().replace('2010', '2011'), st)).toContain('yıl');
  expect(acceptStory('Bugün hemen al. ' + st.fallback(), st)).toContain('süzgeç');
  expect(acceptStory(st.fallback().replace('Gogili\'de', 'TradingView yerine Gogili\'de'), st)).toContain('rakip');
  expect(acceptStory('Bu hikâyeyi anlatmadan önce sana uzun bir giriş yapmam gerekiyor, çünkü çok önemli. ' + st.fallback(), st)).toContain('kanca');
  expect(acceptStory(st.fallback().slice(0, st.fallback().indexOf(st.link)) + 'Gogili ile grafiğe bak. gogili nokta app', st)).toContain('koz');
  const ai = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'Bitcoin 2030\'da 1 milyon dolar olacak, şimdi tutmanın tam zamanı ve bunu herkese anlatıyoruz, gerçekten bu sefer farklı, kaçırmayın derim ve bu metni uzatıyorum ki uzunluk sınırına takılmasın, iki yüz karakteri geçsin diye bir cümle daha. gogili nokta app' } }] }) });
  const r = await writeStory(st, 'k', ['m'], ai);
  expect(r.by).toBe('kalıp');
  expect(storyCaption(st, r.script)).toContain(DISCLAIMER);
});

test('hikâye: Instagram ve TikTok açıklamaları kancayla açılır, kurala uyar', () => {
  for (const s of [...ALL, { id: 'bugun' }]) {
    const st = resolveStory(s, data.items), f = st.fallback(), { ig, tt } = platformCaptions(st, f);
    for (const [k, t] of [['ig', ig], ['tt', tt]]) {
      const n = (t.match(/#\S+/g) ?? []).length;
      expect(n, `${st.id} ${k}`).toBeGreaterThanOrEqual(3); expect(n, `${st.id} ${k}`).toBeLessThanOrEqual(5);
      expect(guard(t).ok, `${st.id} ${k} ${guard(t).bad}`).toBe(true);
      expect(t).not.toMatch(/trading\s?view|binance|sınırsız yapay|yapay zekâ sınırsız/i);
      expect(t).toContain(DISCLAIMER); expect(t.toLowerCase()).toContain('link profilde');
      expect(t.split('\n')[0].length, `${st.id} ${k}`).toBeGreaterThan(20);
    }
    expect(ig.length).toBeLessThanOrEqual(2200); expect(tt.length).toBeLessThanOrEqual(2200);
    expect(ig).toContain('sınırsız ve ücretsiz'); expect(ig).toContain('ilk ay Pro hediye'); expect(tt).toContain('ilk ay Pro hediye');
  }
});

test('hikâye: haftalık düzen, yıldönümü önce, elle seçim', () => {
  expect(storyFor('2026-12-16T06:00:00Z').kind, 'Çarşamba grafikle konuş').toBe('konus');
  expect(storyFor('2026-12-18T06:00:00Z').id).toBe('hodl');           // 18 Aralık yıldönümü
  expect(storyFor('2026-12-16T06:00:00Z', 'luna').id).toBe('luna');
  expect(ALL.map(s => s.id).length).toBe(new Set(ALL.map(s => s.id)).size);
  expect(storyFor('2026-12-14T06:00:00Z').kind, 'Pazartesi grafik dersi').toBe('ders');
  expect(storyFor('2026-12-15T06:00:00Z').kind, 'Salı A mı B mi? serisi').toBe('ab');
  expect(storyFor('2026-12-20T06:00:00Z').kind, 'Pazar A mı B mi? serisi').toBe('ab');
  expect(['2026-12-27', '2026-12-29', '2027-01-03', '2027-01-05', '2027-01-10'].map(g => storyFor(g + 'T06:00:00Z', 'ab').id)).toEqual(['ab-kafe', 'ab-dugun', 'ab-ofis', 'ab-gece', 'ab-kafe']);
  expect(storyFor('2026-12-16T06:00:00Z', 'ab-otobus').bolum).toBe('otobus');
  expect(storyFor('2026-12-14T06:00:00Z').id, 'aynı hafta iki ders farklı').not.toBe(storyFor('2026-12-18T06:00:00Z', 'ders').id);
  expect(storyDur(30)).toBeLessThanOrEqual(44);
  expect(storySplit('Bir. İki. Üç. Dört bağ. gogili nokta app', 20, 25)).toBeLessThan(25 - 3.2 - 4);
});

for (const id of ['pizza', 'bugun']) test(`hikâye videosu (${id}): önce hikâye anları, sonra uygulama kareleri, sonda marka ve not`, async ({ page }) => {
  const st = resolveStory(storyFor('2026-12-16T06:00:00Z', id), data.items), dur = 26, until = 14;
  const shots = Object.fromEntries(PLAN[st.shots].map(s => [s.id, PX]));
  await page.setViewportSize({ width: PROMO.w, height: PROMO.h });
  await page.setContent(adHtml(st.shots, shots, data, wordmark, { fonts: false, dur, intro: storyIntro(st, until, { wordmarkSvg: wordmark }) }));
  const op = s => page.locator(s).first().evaluate(e => +getComputedStyle(e).opacity);
  const beats = st.beats(), span = (until - .3) / beats.length;
  for (let i = 0; i < beats.length; i++) {
    await page.evaluate(t => window.frame(t), .3 + i * span + span / 2);
    expect(await op('#intro')).toBe(1);
    expect(await op('#bt' + i), `an ${i}`).toBeGreaterThan(.9);
    const b = await page.locator('#bt' + i).boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(PROMO.w);
    expect(b.y + b.height, 'güvenli alanın üstünde').toBeLessThanOrEqual(PROMO.h - PROMO.safeBottom);
  }
  const tl = adTimeline(st.shots, dur, until);
  await page.evaluate(t => window.frame(t), (tl[0].t0 + tl[0].t1) / 2);
  expect(await op('#intro')).toBe(0);
  expect(await op('#im-' + tl[0].id)).toBe(1);
  await page.evaluate(d => window.frame(d), dur);
  expect(await op('#end')).toBe(1);
  await expect(page.locator('#end')).toContainText(DISCLAIMER);
});

test('çizimli anlatım: sahneler kelimeyle gelir, isteğe bağlı sahne kelimesi yoksa gelmez', () => {
  const script = "Bir gün iki pizza için 430 milyon dolarlık bir hikâye hayal edebilir misin? 2010'da bir yazılımcı, Laszlo Hanyecz, iki pizza karşılığında 10 bin bitcoin ödedi. O gün bu miktar yaklaşık 41 dolardı. Bugün aynı 10 bin bitcoin yaklaşık 430 milyon dolar ediyor. Bitcoin Pizza Günü de işte bu yüzden her 22 Mayıs'ta anılıyor. Gogili'de grafikler, çizimler ve fiyat alarmları ücretsiz ve sınırsız. gogili nokta app";
  const st = resolveStory(storyFor('2026-12-16T06:00:00Z', 'pizza'), data.items), voice = 30, dur = storyDur(voice), until = storySplit(script, voice, dur);
  const words = wordTimes(script, voice), cues = sceneCues(DRAWN.pizza.scenes(st.d), words, until);
  expect(cues.every(c => c !== null), 'metinde 22 Mayıs geçtiği için takvim sahnesi de var').toBe(true);
  for (let i = 1; i < cues.length; i++) expect(cues[i], `sahne ${i} sırada`).toBeGreaterThan(cues[i - 1]);
  expect(sceneCues(DRAWN.pizza.scenes(st.d), wordTimes(script.replace("her 22 Mayıs'ta", 'her yıl'), voice), until)[4], 'kelimesi yoksa takvim gelmez').toBeNull();
  expect(cues[1], 'pizza sahnesi kancadan sonra').toBeGreaterThan(words.find(w => /\?$/.test(w.w)).t);
  expect(captionChunks(words).every(c => c.words.map(w => w.w).join(' ').length <= 30)).toBe(true);
  expect(Object.keys(DRAWN).sort(), 'her hikâye ve günün olayı çizili').toEqual([...ALL.map(s => s.id), 'bugun'].sort());
  for (const p of Object.values(PRODUCT)) expect(p.scenes.map(s => s.big + ' ' + s.small).join(' ')).not.toMatch(/sınırsız soru|limitsiz/i);
  expect(PRODUCT.ai.scenes.map(s => s.small).join(' ')).toContain('ilk ay Pro hediye');
});

for (const id of [...ALL.map(s => s.id), 'bugun']) test(`çizimli anlatım (${id}): tüm ekran çizim, Gogili bölümü, altyazı ve kapanış çerçevede`, async ({ page }) => {
  const st = id === 'bugun' ? today(data.items) : resolveStory(storyFor('2026-12-16T06:00:00Z', id), data.items);
  const script = st.fallback(), voice = script.length / 15, dur = storyDur(voice), until = storySplit(script, voice, dur);
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.setViewportSize({ width: PROMO.w, height: PROMO.h });
  const r = drawnHtml(st, script, voice, dur, until, { wordmarkSvg: wordmark, wordmarkLightSvg: wordmark, no: 3, fonts: false });
  await page.setContent(r.html);
  const at = r.scenes.filter(s => s.at != null).map(s => s.at);
  for (let i = 1; i < at.length; i++) expect(at[i], `sahne ${r.scenes[i].id} sırada`).toBeGreaterThan(at[i - 1]);
  const op = s => page.locator(s).first().evaluate(e => +getComputedStyle(e).opacity), box = s => page.locator(s).first().boundingBox();
  for (const t of [...at.map(a => a + 1.2), until - .3, r.endAt - .3]) {
    await page.evaluate(t => window.frame(t), t);
    const on = page.locator('#cc .ln').filter({ has: page.locator('span.on') });
    expect(await on.count(), `t=${t.toFixed(1)} tek vurgulu satır`).toBeLessThanOrEqual(1);
    const vis = page.locator('#cc .ln').filter({ has: page.locator('span.on,span.past') });
    for (const b of await page.locator('#cc .ln').evaluateAll(es => es.filter(e => getComputedStyle(e).opacity === '1').map(e => { const r = e.getBoundingClientRect(); return { l: e.scrollWidth, w: r.width, b: r.bottom }; })))
      { expect(b.l, 'altyazı taşmaz').toBeLessThanOrEqual(b.w + 1); expect(b.b, 'güvenli alanın üstünde').toBeLessThanOrEqual(PROMO.h - PROMO.safeBottom); }
    const bg = await box('#bigb'); expect(bg.x).toBeGreaterThanOrEqual(0); expect(bg.x + bg.width).toBeLessThanOrEqual(PROMO.w);
    expect(await page.locator('#bigb').textContent(), 'büyük yazı boş değil').not.toBe('');
  }
  await page.evaluate(t => window.frame(t), until - .4); expect(await op('#gs'), 'hikâye çizimi görünür').toBeGreaterThan(.9);
  await page.evaluate(t => window.frame(t), until + 1.2);
  expect(await op('#gs'), 'Gogili bölümünde hikâye çizimi kalkar').toBeLessThan(.05);
  expect(await page.locator('#bigb').textContent()).toBe('Gogili');
  const ill = await box('#ill'); expect(ill.width, 'çizim tüm genişlikte').toBe(PROMO.w);
  await page.evaluate(t => window.frame(t), dur - .2);
  expect(await op('#end')).toBeGreaterThan(.95);
  await expect(page.locator('#end')).toContainText(DISCLAIMER);
  expect(errs, 'sayfa hatası yok').toEqual([]);
});
