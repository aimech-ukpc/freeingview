// Uçtan uca testler: npx playwright test  (yerelde statik sunucu kendiliğinden açılır)
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.mjs/,
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off' },
  webServer: { command: 'python3 -m http.server 4173 --bind 127.0.0.1', url: 'http://127.0.0.1:4173/app.html', reuseExistingServer: true },
  projects: [
    { name: 'telefon', use: { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } },
    { name: 'masaüstü', use: { viewport: { width: 1280, height: 800 } } },
  ],
});
