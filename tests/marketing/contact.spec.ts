// ═════════════════════════════════════════════════════════════════════════════
// CONTACT – WhatsApp, e-mail en privacy (homepage)
// Draait in elke taal (marketing-it / -en / -de).
// WhatsApp en e-mail openen een externe app die Playwright niet kan bedienen.
// Daarom controleren we of die links precies goed zijn opgebouwd.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { paden } from '../../utils/paden';

test.describe('Contact', () => {
  // Voor elke test in dit blok: open de homepage in de taal van het project.
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: "Message us on WhatsApp"
  // Wat:      Lees de href van alle WhatsApp-links en roep wa.me aan.
  // Verwacht: Link gaat naar wa.me met een Italiaans nummer (+39…), heeft een
  //           voorgevulde tekst met "Nuoviva", en wa.me is bereikbaar.
  // ───────────────────────────────────────────────────────────────────────────
  test('"Message us on WhatsApp" opent een chat met het juiste nummer en tekst', async ({ homePage, request }) => {
    await expect(homePage.whatsappLink.first()).toBeVisible();
    for (const link of await homePage.whatsappLink.all()) {
      const url = new URL((await link.getAttribute('href'))!);
      expect(url.hostname).toBe('wa.me');
      expect(url.pathname, 'Italiaans nummer in internationaal formaat').toMatch(/^\/39\d{9,10}$/);
      expect(url.searchParams.get('text')).toContain('Nuoviva');
    }
    const href = (await homePage.whatsappLink.first().getAttribute('href'))!;
    const res = await request.get(href, { maxRedirects: 0 });
    expect(res.status(), 'wa.me bereikbaar').toBeLessThan(400);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: "Send us an e-mail"
  // Wat:      Lees de href van alle e-maillinks.
  // Verwacht: Een geldige mailto:-link naar een @nuoviva.it-adres.
  // ───────────────────────────────────────────────────────────────────────────
  test('"Send us an e-mail" heeft een geldig e-mailadres', async ({ homePage }) => {
    await expect(homePage.emailLink.first()).toBeVisible();
    for (const link of await homePage.emailLink.all()) {
      const href = (await link.getAttribute('href'))!;
      expect(href).toMatch(/^mailto:[^@\s]+@nuoviva\.it(\?.*)?$/);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: "Privacy and cookies" (footer)
  // Wat:      Klik op de privacylink onderaan de pagina.
  // Verwacht: De privacypagina laadt zonder fout, heeft een titel en noemt cookies.
  // ───────────────────────────────────────────────────────────────────────────
  test('"Privacy and cookies" opent de privacyverklaring', async ({ page, homePage }) => {
    const link = homePage.privacyLinks.last();
    await expect(link).toBeVisible();
    const [response] = await Promise.all([page.waitForResponse((r) => r.url().includes('privacy')), link.click()]);
    expect(response.status()).toBeLessThan(400);
    await expect(page).toHaveURL(new RegExp(`${paden.privacy}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main')).toContainText(/cookie/i);
  });
});
