// Sosyal kart (tools/sosyal-lib.mjs): kart taşmadan çizilir, tavsiye kelimeleri süzülür, AI cevabı süzgeçten geçmezse kalıp metin.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { cardHtml, guard, fallbackText, texts, writeBody, videoHtml, videoCaption, VIDEO, DISCLAIMER } from '../tools/sosyal-lib.mjs';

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

test('video: başta boş, pariteler güvenli alanda, sonda marka ve not', async ({ page }) => {
  await page.setViewportSize({ width: VIDEO.w, height: VIDEO.h });
  await page.setContent(videoHtml(data, wordmark, { fonts: false }));
  const op = s => page.locator(s).first().evaluate(e => +getComputedStyle(e).opacity);
  expect(await op('.row')).toBe(0);
  expect(await op('#end')).toBe(0);
  await page.evaluate(() => window.frame(7.5));
  expect(await op('.row:nth-child(3)')).toBe(1);
  await expect(page.locator('.row').nth(2).locator('.ch')).toHaveText(/^[+−]%\d/);
  const r = await page.locator('.rows').boundingBox();
  expect(r.y + r.height, 'TikTok yazı alanına girmez').toBeLessThanOrEqual(VIDEO.h - VIDEO.safeBottom);
  await page.evaluate(d => window.frame(d), VIDEO.dur);
  expect(await op('#end')).toBe(1);
  await expect(page.locator('#end')).toContainText(DISCLAIMER);
  await expect(page.locator('#end')).toContainText('gogili.app');
  expect(videoCaption('x')).toContain(DISCLAIMER);
});
