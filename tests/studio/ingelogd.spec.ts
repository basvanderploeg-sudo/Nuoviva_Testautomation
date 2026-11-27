import { test, expect } from '../../fixtures';

test('studio opent ingelogd', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/');
  // Met de opgeslagen sessie mogen we niet terug naar de inlogpagina gestuurd worden
  await expect(page).not.toHaveURL(/\/account\/?$/);
});
