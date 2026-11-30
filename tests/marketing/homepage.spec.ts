// ═════════════════════════════════════════════════════════════════════════════
// HOMEPAGE – marketingsite (test.nuoviva.it)
// Draait in elke taal (marketing-it / -en / -de).
// Test de algemene werking van de homepage: laden, menu, taalknoppen, knoppen
// naar registratie en studio, en de verplichte velden van het contactformulier.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { SECTIES } from '../../pages/marketing/HomePage';
import { TALEN, paden, type Taal } from '../../utils/paden';
import { env } from '../../utils/env';
import { ONGELDIGE_EMAILS, CODE_INVOER, CONTACT_GELDIG, tekstVanLengte } from '../../utils/testdata';
import { CONTACT_MELDINGEN } from '../../utils/meldingen';
import { mockFormulierVerzoek, type MockAntwoord } from '../../utils/formulier';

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

  // ═══════════════════════════════════════════════════════════════════════════
  // CONTACTFORMULIER "Or leave us a message": VALIDATIE EN SERVERANTWOORDEN
  // Elk verzoek naar /contatto.php wordt gemockt (route.fulfill / route.abort,
  // nooit route.continue): er wordt nooit echt een bericht verstuurd.
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('contactformulier', () => {
    const CONTACT_POST = '**/contatto.php';

    // Vangnet: zonder eigen mock wordt een verzoek altijd afgebroken. Een mock die een test zelf
    // later registreert (mockFormulierVerzoek) heeft voorrang: Playwright gebruikt de laatst
    // geregistreerde route het eerst.
    test.beforeEach(async ({ page }) => {
      await page.route(CONTACT_POST, (route) => route.abort());
    });

    // ───────────────────────────────────────────────────────────────────────────
    // TEST: Elk veld heeft een naam
    // Wat:      Loop langs alle zichtbare velden van het contactformulier.
    // Verwacht: Elk veld heeft een niet-lege toegankelijke naam.
    // ───────────────────────────────────────────────────────────────────────────
    test('elk veld heeft een toegankelijke naam', async ({ homePage }) => {
      const velden = await homePage.contactVelden.all();
      expect(velden).toHaveLength(5);
      for (const [i, veld] of velden.entries()) {
        await expect(veld, `veld ${i + 1}: ${await veld.getAttribute('name')}`).toHaveAccessibleName(/\S/);
      }
    });

    // ───────────────────────────────────────────────────────────────────────────
    // TEST: Ongeldige e-mailadressen
    // Wat:      Vul een geldig formulier in met een ongeldig e-mailadres (3 van de
    //           ONGELDIGE_EMAILS) en klik op "Send".
    // Verwacht: E-mail is ongeldig en er wordt geen verzoek gedaan.
    // ───────────────────────────────────────────────────────────────────────────
    test('ongeldige e-mailadressen worden geweigerd', async ({ page, homePage }) => {
      const verzoeken = await mockFormulierVerzoek(page, CONTACT_POST, { status: 200, body: { ok: true } });
      await homePage.contactVulIn(CONTACT_GELDIG);
      for (const email of ONGELDIGE_EMAILS.filter((_, i) => i % 2 === 0)) {
        await homePage.contactVeld('email').fill(email);
        await homePage.contactVerzendKnop.click();
        expect(await homePage.contactOngeldigeVelden(), email).toEqual(['email']);
      }
      expect(verzoeken).toEqual([]);
    });

    // ───────────────────────────────────────────────────────────────────────────
    // TEST (2×): Alleen spaties in naam of bericht
    // Wat:      Vul een geldig formulier in, maar met alleen spaties in "name" resp.
    //           "message", en klik op "Send".
    // Verwacht: Het formulier wordt niet verstuurd (een veld met alleen spaties
    //           telt niet als ingevuld).
    // ───────────────────────────────────────────────────────────────────────────
    for (const veld of ['name', 'message']) {
      test(`alleen spaties in "${veld}" wordt geweigerd`, async ({ page, homePage }) => {
        const verzoeken = await mockFormulierVerzoek(page, CONTACT_POST, { status: 200, body: { ok: true } });
        await homePage.contactVulIn({ ...CONTACT_GELDIG, [veld]: '     ' });
        // Eerst de toestand van het formulier (deterministisch, nog vóór het versturen: na een
        // gelukt verzoek maakt de site het formulier leeg), daarna de melding en de verzoeken.
        expect(await homePage.contactOngeldigeVelden(), `"${veld}" met alleen spaties telt als ingevuld`).toContain(veld);
        await homePage.contactVerzendKnop.click();
        await expect(homePage.contactMelding, 'er mag geen melding verschijnen').toBeHidden();
        expect(verzoeken, `verzoeken met alleen spaties in ${veld}`).toEqual([]);
      });
    }

    // ───────────────────────────────────────────────────────────────────────────
    // TEST: Maximale lengte
    // Wat:      Vul elk veld met 20 tekens méér dan toegestaan.
    // Verwacht: Elk veld heeft een maxlength en bevat er niet meer tekens dan dat.
    // ───────────────────────────────────────────────────────────────────────────
    test('maximale lengte wordt gerespecteerd', async ({ homePage }) => {
      for (const naam of ['name', 'business', 'email', 'phone', 'message']) {
        const veld = homePage.contactVeld(naam);
        const max = await veld.evaluate((e: HTMLInputElement) => e.maxLength);
        expect(max, `${naam} heeft een maxlength`).toBeGreaterThan(0);
        await veld.fill(tekstVanLengte(max + 20));
        expect((await veld.inputValue()).length, `${naam} (maxlength ${max})`).toBeLessThanOrEqual(max);
      }
    });

    // ───────────────────────────────────────────────────────────────────────────
    // TEST: Code als invoer
    // Wat:      Typ scripts, HTML en SQL (CODE_INVOER) in naam, bedrijf en bericht
    //           en verstuur (gemockt gelukt).
    // Verwacht: De tekst blijft letterlijk staan, er verschijnt geen dialoog,
    //           niets wordt uitgevoerd en er komt geen extra HTML in het formulier.
    // ───────────────────────────────────────────────────────────────────────────
    test('code als invoer wordt niet uitgevoerd', async ({ page, homePage }) => {
      await mockFormulierVerzoek(page, CONTACT_POST, { status: 200, body: { ok: true } });
      let dialoog = false;
      page.on('dialog', async (d) => { dialoog = true; await d.dismiss(); });

      for (const code of CODE_INVOER) {
        for (const naam of ['name', 'business', 'message']) {
          await homePage.contactVeld(naam).fill(code);
          await expect(homePage.contactVeld(naam)).toHaveValue(code);
        }
      }
      await homePage.contactVeld('email').fill(CONTACT_GELDIG.email);
      await homePage.contactVerzendKnop.click();
      await expect(homePage.contactMelding).toBeVisible();

      expect(dialoog, 'er verscheen een JavaScript-dialoog').toBe(false);
      expect(await page.evaluate(() => (window as any).__xss), 'ingevoerde code is uitgevoerd').toBeUndefined();
      await expect(homePage.contactFormulier.locator('img[src="x"], svg[onload]')).toHaveCount(0);
    });

    // ───────────────────────────────────────────────────────────────────────────
    // TEST: Gelukt (200)
    // Wat:      Vul het formulier correct in en verstuur; de server antwoordt 200 {ok: true}.
    // Verwacht: Een succesmelding in de paginataal; er is precies 1 verzoek gedaan.
    // ───────────────────────────────────────────────────────────────────────────
    test('antwoord 200 toont een succesmelding in de paginataal', async ({ page, homePage, lang }) => {
      const verzoeken = await mockFormulierVerzoek(page, CONTACT_POST, { status: 200, body: { ok: true } });
      await homePage.contactVulIn(CONTACT_GELDIG);
      await homePage.contactVerzendKnop.click();
      await expect(homePage.contactMelding).toHaveText(CONTACT_MELDINGEN[lang as Taal].verzonden);
      await expect(homePage.contactVerzendKnop).toBeEnabled();
      expect(verzoeken).toHaveLength(1);
    });

    // ───────────────────────────────────────────────────────────────────────────
    // TEST (2×): Serverfout en netwerkfout
    // Wat:      Verstuur een correct formulier; de server antwoordt 500, of de
    //           verbinding valt weg (abort).
    // Verwacht: Een foutmelding in de paginataal, de ingevulde velden blijven staan
    //           en de knop is weer bruikbaar.
    // ───────────────────────────────────────────────────────────────────────────
    const FOUTEN: [string, MockAntwoord][] = [
      ['antwoord 500', { status: 500, body: { ok: false } }],
      ['netwerkfout', 'netwerkfout'],
    ];
    for (const [naam, antwoord] of FOUTEN) {
      test(`${naam} geeft een foutmelding en behoudt de velden`, async ({ page, homePage, lang }) => {
        await mockFormulierVerzoek(page, CONTACT_POST, antwoord);
        await homePage.contactVulIn(CONTACT_GELDIG);
        await homePage.contactVerzendKnop.click();
        await expect(homePage.contactMelding).toHaveText(CONTACT_MELDINGEN[lang as Taal].fout);
        for (const [veld, waarde] of Object.entries(CONTACT_GELDIG)) {
          await expect(homePage.contactVeld(veld), `${veld} is behouden`).toHaveValue(waarde);
        }
        await expect(homePage.contactVerzendKnop).toBeEnabled();
      });
    }

    // ───────────────────────────────────────────────────────────────────────────
    // TEST: Dubbelklik op "Send"
    // Wat:      Dubbelklik op de knop terwijl het antwoord nog niet binnen is.
    // Verwacht: Precies 1 verzoek; de knop is uitgeschakeld en toont "Sending…".
    // ───────────────────────────────────────────────────────────────────────────
    test('dubbelklik op "Send" stuurt precies één verzoek', async ({ page, homePage, lang }) => {
      let antwoordNu!: () => void;
      const traag = new Promise<void>((klaar) => { antwoordNu = klaar; });
      const verzoeken = await mockFormulierVerzoek(page, CONTACT_POST, { status: 200, body: { ok: true } }, traag);
      await homePage.contactVulIn(CONTACT_GELDIG);

      try {
        await homePage.contactVerzendKnop.dblclick();
        await expect(homePage.contactVerzendKnop).toBeDisabled();
        await expect(homePage.contactVerzendKnop).toHaveText(CONTACT_MELDINGEN[lang as Taal].bezig);
      } finally {
        antwoordNu(); // altijd loslaten, ook als een controle hierboven faalt
      }

      await expect(homePage.contactMelding).toBeVisible();
      expect(verzoeken).toHaveLength(1);
    });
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
