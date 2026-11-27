// tests/smoke.spec.ts
import { test, expect } from '@playwright/test';

test('testomgeving is bereikbaar', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/test\.nuoviva\.it/);


  
});