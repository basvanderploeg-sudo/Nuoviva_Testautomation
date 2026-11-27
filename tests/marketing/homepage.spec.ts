// ═════════════════════════════════════════════════════════════════════════════
// HOMEPAGE – marketingsite (test.nuoviva.it)
// Draait in elke taal (marketing-it / -en / -de).
// Test de algemene werking van de homepage: laden, menu, taalknoppen, knoppen
// naar registratie en studio, en de verplichte velden van het contactformulier.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { SECTIES } from '../../pages/marketing/HomePage';
import { TALEN, paden } from '../../utils/paden';
import { env } from '../../utils/env';

test.describe('Homepage', () => {
  // Voor elke test in dit blok: open de homepage in de taal van het project.
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Homepage laadt in de juiste taal
  // Wat:      Open de homepage.
  // Verwacht: Precies één zichtbare hoofdtitel (h1), <html lang> is de taal van
  //           het project en de paginatitel bevat "Nuoviva".
  // ───────────────────────────────────────────────────────────────────────────
  test('laadt in de juiste taal', { tag: '@smoke' }, async ({ page, homePage, lang }) => {
    await expect(homePage.heading).toHaveCount(1);
    await expect(homePage.heading).toBeVisible();
    await expect(homePage.html).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(/Nuoviva/);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Geen JavaScript-fouten
  // Wat:      Laad de homepage en luister naar fouten in de browserconsole.
  // Verwacht: Geen enkele JavaScript-fout of console-error.
  // ───────────────────────────────────────────────────────────────────────────
  test('geeft geen JavaScript-fouten', async ({ page, homePage }) => {
    const fouten: string[] = [];
    page.on('pageerror', (e) => fouten.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
    await homePage.goto();
    await page.waitForLoadState('networkidle');
    expect(fouten).toEqual([]);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: "Skip to content"-link (toegankelijkheid)
  // Wat:      Druk één keer op Tab, zoals een toetsenbordgebruiker.
  // Verwacht: De eerste focus ligt op "Skip to content" en het doel (#main) bestaat.
  // ───────────────────────────────────────────────────────────────────────────
  test('"Skip to content" springt naar de hoofdinhoud', async ({ page, homePage }) => {
    await page.keyboard.press('Tab');
    await expect(homePage.skipLink).toBeFocused();
    await expect(page.locator('#main')).toHaveCount(1);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST (5×): Menulinks in de header
  // Wat:      Klik op How it works / What's included / Plans / About us / Contact us.
  // Verwacht: De URL krijgt het juiste #anker en die sectie staat in beeld.
  // ───────────────────────────────────────────────────────────────────────────
  for (const sectie of SECTIES) {
    test(`menulink #${sectie} scrolt naar de sectie`, async ({ page, homePage }) => {
      await homePage.menuLink(sectie).click();
      await expect(page).toHaveURL(new RegExp(`#${sectie}$`));
      await expect(homePage.sectie(sectie)).toBeInViewport();
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // TEST (3×): Taalknoppen IT / EN / DE in de header
  // Wat:      Klik op elke taalknop.
  // Verwacht: Je komt op de homepage van die taal en <html lang> klopt.
  // ───────────────────────────────────────────────────────────────────────────
  for (const andereTaal of TALEN) {
    test(`taalknop ${andereTaal.toUpperCase()} opent de ${andereTaal}-versie`, async ({ page, homePage }) => {
      await homePage.taalLink(andereTaal).click();
      await expect(page).toHaveURL(new RegExp(`${paden.home(andereTaal)}$`));
      await expect(homePage.html).toHaveAttribute('lang', andereTaal);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Logo
  // Wat:      Scroll via het menu naar Contact en klik daarna op het logo.
  // Verwacht: Je bent terug op de homepage (zonder #anker).
  // ───────────────────────────────────────────────────────────────────────────
  test('logo gaat terug naar de homepage', async ({ page, homePage, lang }) => {
    await homePage.menuLink('contatti').click();
    await homePage.logo.click();
    await expect(page).toHaveURL(new RegExp(`${paden.home(lang)}$`));
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Knop "Get 3 free proposals" op de homepage
  // Wat:      Klik op de eerste "Get 3 free proposals"-knop.
  // Verwacht: Het registratieformulier in dezelfde taal opent.
  // ───────────────────────────────────────────────────────────────────────────
  test('"Get 3 free proposals" opent het registratieformulier', async ({ page, homePage, registratiePagina, lang }) => {
    await expect(homePage.registratieLinks.first()).toBeVisible();
    await homePage.registratieLinks.first().click();
    await expect(page).toHaveURL(new RegExp(`${paden.registratie(lang)}$`));
    await expect(registratiePagina.formulier).toBeVisible();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Links "Login" en "Customer area"
  // Wat:      Lees de href van alle links naar de studio.
  // Verwacht: Ze wijzen naar de studio van dezelfde omgeving (studio-test),
  //           pagina /account, met ?lang= gelijk aan de taal van de pagina.
  // ───────────────────────────────────────────────────────────────────────────
  test('Login / Customer area wijzen naar de studio in dezelfde taal', async ({ homePage, lang }) => {
    const links = await homePage.studioLinks.all();
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      const href = new URL((await link.getAttribute('href'))!);
      expect(href.origin, 'studio-omgeving').toBe(new URL(env.studioUrl).origin);
      expect(href.pathname).toBe('/account');
      expect(href.searchParams.get('lang')).toBe(lang);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Contactformulier "Or leave us a message" – verplichte velden
  // Wat:      Klik op "Send" zonder iets in te vullen (versturen wordt geblokkeerd).
  // Verwacht: Precies naam, e-mail en bericht zijn ongeldig (verplicht).
  // ───────────────────────────────────────────────────────────────────────────
  test('contactformulier: verplichte velden zijn verplicht', async ({ page, homePage }) => {
    // Veiligheidsnet: nooit echt versturen.
    await page.route('**/contatto.php', (r) => r.abort());
    await homePage.contactVerzendKnop.click();
    expect((await homePage.contactOngeldigeVelden()).sort()).toEqual(['email', 'message', 'name']);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AUTOMATISCHE TAALKEUZE
// Draait alleen in marketing-it (één keer is genoeg).
// ═════════════════════════════════════════════════════════════════════════════
test.describe('Automatische taalkeuze op /', () => {
  test.skip(({ lang }) => lang !== 'it', 'draait alleen in marketing-it');

  // ───────────────────────────────────────────────────────────────────────────
  // TEST (5×): Doorsturen op basis van de browsertaal
  // Wat:      Open / met een browser die is ingesteld op IT, EN, DE, NL of FR.
  // Verwacht: IT blijft op /, DE gaat naar /de/, alle andere talen naar /en/.
  // ───────────────────────────────────────────────────────────────────────────
  for (const [locale, verwacht] of [['it-IT', '/'], ['en-GB', '/en/'], ['de-DE', '/de/'], ['nl-NL', '/en/'], ['fr-FR', '/en/']]) {
    test(`browser in ${locale} komt op ${verwacht}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ locale, baseURL });
      const page = await context.newPage();
      await page.goto('/');
      expect(new URL(page.url()).pathname).toBe(verwacht);
      await context.close();
    });
  }
});
