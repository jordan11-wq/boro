import { expect, test } from '@playwright/test';

const SITE_URL = process.env.E2E_SITE_URL ?? 'http://127.0.0.1:3004';
const CLIENT_URL = process.env.E2E_CLIENT_URL ?? 'http://127.0.0.1:3001';
const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://127.0.0.1:3003';

test.describe('Bôrô – Tests E2E Smoke (Mobile 360x640 + Back-office)', () => {
  test('Landing page clients + simulateur FCFA + page devenir livreur', async ({ page }) => {
    await page.goto(SITE_URL, { waitUntil: 'networkidle' });
    await expect(page.getByText(/Envoyez vos colis partout à Abidjan/i)).toBeVisible();
    await expect(page.getByText(/Estimer le prix en FCFA/i)).toBeVisible();

    await page.goto(`${SITE_URL}/devenir-livreur`, { waitUntil: 'networkidle' });
    await expect(page.getByText(/Simulateur de gains nets/i)).toBeVisible();
  });

  test('Appli Client – parcours accueil et connexion lisible en 360x640', async ({ page }) => {
    await page.goto(CLIENT_URL, { waitUntil: 'networkidle' });
    const bodyWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 4);

    await page.goto(`${CLIENT_URL}/connexion`, { waitUntil: 'networkidle' });
    await expect(page.getByText(/\+225/i).first()).toBeVisible();
  });

  test('Back-office Admin – page de connexion accessible', async ({ page }) => {
    await page.goto(`${ADMIN_URL}/login`, { waitUntil: 'networkidle' });
    await expect(page.getByText(/Bôrô/i).first()).toBeVisible();
  });
});
