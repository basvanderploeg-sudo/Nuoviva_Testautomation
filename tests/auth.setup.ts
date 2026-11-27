// tests/auth.setup.ts
// Logt één keer in op de studio en bewaart de sessie voor het 'studio'-project.
import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/studio/LoginPage';
import { env } from '../utils/env';

export const STUDIO_AUTH_FILE = 'playwright/.auth/studio.json';

setup('inloggen op studio', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(env.testUser, env.testPassword);

  // TODO: vervangen door een element dat alleen na inloggen zichtbaar is
  await expect(page).not.toHaveURL(/\/account\/?$/);

  await page.context().storageState({ path: STUDIO_AUTH_FILE });
});
