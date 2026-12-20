import { defineConfig, devices } from '@playwright/test';

/**
 * Configuration E2E Playwright Bôrô (Phases 2.6 & 7.4).
 * Vérifie les écrans mobile 360×640 (client, site) et desktop (admin).
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list']],
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile-abidjan',
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 360, height: 640 },
      },
    },
    {
      name: 'desktop-admin',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
});
