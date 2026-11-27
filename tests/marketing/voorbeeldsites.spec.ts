// ═════════════════════════════════════════════════════════════════════════════
// VOORBEELDSITES – Classic / Modern / Creative (homepage)
// Draait in elke taal (marketing-it / -en / -de).
// De homepage heeft drie knoppen die een voorbeeldsite openen in een venster
// (<dialog>) met een iframe. Voor ELKE stijl testen we hetzelfde rijtje:
// openen, menu, knoppen, menukaartfilters, taalwissel, footerlinks, wisselen
// van stijl, "Get 3 free proposals" en sluiten.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { STIJLEN, DEMO_SUBPAGINAS, TALEN, paden } from '../../utils/paden';

test.describe('Voorbeeldsites op de homepage', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  // Na elke test: is er iets met een foutstatus (4xx/5xx) geladen, zoals een
  // ontbrekende afbeelding of pagina? Dan faalt de test alsnog.
  test.afterEach(({ serverFouten }) => {
    expect(serverFouten, 'geen 4xx/5xx op de site').toEqual([]);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Aantal voorbeeldsites
  // Wat:      Tel de knoppen Classic / Modern / Creative op de homepage.
  // Verwacht: Precies drie.
  // ───────────────────────────────────────────────────────────────────────────
  test('er zijn precies drie voorbeeldsites', async ({ homePage }) => {
    await expect(homePage.sjabloonKnoppen).toHaveCount(STIJLEN.length);
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Onderstaande tests draaien 3× : één keer per stijl (classic, modern, creative).
  // ═══════════════════════════════════════════════════════════════════════════
  STIJLEN.forEach((stijl, i) => {
    test.describe(stijl, () => {
      // Voor elke test in dit blok: klik op de knop van deze stijl, zodat het venster open is.
      test.beforeEach(async ({ homePage, demoVenster }) => {
        await homePage.sjabloonKnoppen.nth(i).click();
        await expect(demoVenster.dialog).toBeVisible();
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Voorbeeldsite openen
      // Wat:      Bekijk het venster direct na het openen.
      // Verwacht: Het iframe toont de voorbeeldsite van deze stijl, in de taal
      //           van de pagina, met inhoud, en de juiste stijlknop staat aan.
      // ─────────────────────────────────────────────────────────────────────
      test('opent in het venster in de juiste taal', async ({ demoVenster, lang }) => {
        await demoVenster.wachtOpPagina(stijl, lang); // wacht ook tot "loading…" weg is
        await expect(demoVenster.iframe).toBeVisible();
        await expect(demoVenster.frameHtml).toHaveAttribute('lang', lang);
        await expect(demoVenster.inhoud).toBeVisible();
        await expect(demoVenster.stijlKnop(stijl)).toHaveAttribute('aria-pressed', 'true');
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Menu-items doorklikken binnen de voorbeeldsite
      // Wat:      Klik in het frame achtereenvolgens op Menu, About us, Gallery,
      //           Contact en terug naar Home (opent zo nodig eerst het hamburgermenu).
      // Verwacht: Elke pagina opent in het frame en toont inhoud met een kop.
      // ─────────────────────────────────────────────────────────────────────
      test('menu-items zijn door te klikken', async ({ demoVenster, lang }) => {
        for (const sub of [...DEMO_SUBPAGINAS.slice(1), DEMO_SUBPAGINAS[0]]) {
          await demoVenster.gaNaar(stijl, lang, sub);
          await expect(demoVenster.inhoud).toBeVisible();
          await expect(demoVenster.kop).toBeVisible();
        }
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Knoppen op de homepage van de voorbeeldsite
      // Wat:      Klik op elke knop in de inhoud (bijv. "See the menu", "Discover",
      //           "Full menu") en ga daarna terug naar de start.
      // Verwacht: Elke knop opent de pagina waar hij naar verwijst.
      // ─────────────────────────────────────────────────────────────────────
      test('knoppen op de homepage van de voorbeeldsite werken', async ({ demoVenster, lang }) => {
        const hrefs = await demoVenster.hrefsVanInhoudKnoppen();
        expect(hrefs.length, 'minstens één knop in de inhoud').toBeGreaterThan(0);

        for (const href of hrefs) {
          await demoVenster.klikLink(href);
          await expect.poll(() => demoVenster.huidigPad(), `knop naar ${href}`).toMatch(new RegExp(`^${href}/?$`));
          await expect(demoVenster.inhoud).toBeVisible();
          await demoVenster.gaNaar(stijl, lang); // terug naar de start
        }
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Dieetfilters op de menukaart
      // Wat:      Ga naar de menukaart en klik op All / Vegan / Vegetarian / Gluten-free.
      // Verwacht: De aangeklikte filter staat aan. "All" toont alle gerechten;
      //           elk ander filter toont alleen (en minstens één) passende gerechten.
      // ─────────────────────────────────────────────────────────────────────
      test('dieetfilters op de menukaart werken', async ({ demoVenster, lang }) => {
        await demoVenster.gaNaar(stijl, lang, 'menu');
        await expect(demoVenster.gerechten.first()).toBeVisible();
        const diëten = await demoVenster.diëten();
        expect(diëten.length, 'filterknoppen aanwezig').toBeGreaterThan(1);
        const totaal = (await demoVenster.diëtenVanZichtbareGerechten()).length;

        for (const dieet of diëten) {
          await demoVenster.dieetFilter(dieet).click();
          await expect(demoVenster.dieetFilter(dieet), `filter "${dieet || 'all'}" actief`).toHaveAttribute('aria-current', 'true');
          const gerechten = await demoVenster.diëtenVanZichtbareGerechten();

          if (dieet === '') {
            expect(gerechten.length, '"All" toont alle gerechten').toBe(totaal);
          } else {
            expect(gerechten.length, `gerechten voor "${dieet}"`).toBeGreaterThan(0);
            expect(gerechten.length, `"${dieet}" filtert iets weg`).toBeLessThan(totaal);
            for (const diëtenVanGerecht of gerechten) {
              expect(diëtenVanGerecht, `gerecht bij filter "${dieet}"`).toContain(dieet);
            }
          }
        }
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Taalwissel binnen de voorbeeldsite
      // Wat:      Klik in het frame op IT, EN en DE.
      // Verwacht: De voorbeeldsite wisselt telkens naar die taal (<html lang>).
      // ─────────────────────────────────────────────────────────────────────
      test('taalwissel binnen de voorbeeldsite werkt', async ({ demoVenster }) => {
        for (const taal of TALEN) {
          await demoVenster.gaNaar(stijl, taal);
          await expect(demoVenster.frameHtml).toHaveAttribute('lang', taal);
        }
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Footer van de voorbeeldsite
      // Wat:      Lees alle links in de footer (Instagram, Facebook, privacy…).
      // Verwacht: Geen lege links, en precies één privacylink.
      // ─────────────────────────────────────────────────────────────────────
      test('social-media- en privacylinks zijn ingevuld', async ({ demoVenster }) => {
        for (const link of await demoVenster.footerLinks.all()) {
          await expect(link).toHaveAttribute('href', /\S/);
        }
        await expect(demoVenster.footerPrivacyLink).toHaveCount(1);
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST (2×): Wisselen van stijl binnen het venster
      // Wat:      Klik in de balk bovenin op een van de twee andere stijlen.
      // Verwacht: Die knop staat aan, de vorige uit, en het frame toont de
      //           voorbeeldsite in de nieuwe stijl.
      // ─────────────────────────────────────────────────────────────────────
      for (const andereStijl of STIJLEN.filter((s) => s !== stijl)) {
        test(`wisselen naar ${andereStijl} in het venster`, async ({ demoVenster, lang }) => {
          await demoVenster.stijlKnop(andereStijl).click();
          await expect(demoVenster.stijlKnop(andereStijl)).toHaveAttribute('aria-pressed', 'true');
          await expect(demoVenster.stijlKnop(stijl)).toHaveAttribute('aria-pressed', 'false');
          await demoVenster.wachtOpPagina(andereStijl, lang);
          await expect(demoVenster.inhoud).toBeVisible();
        });
      }

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Knop "Get 3 free proposals" in het venster
      // Wat:      Klik op de gouden knop rechtsboven in het venster.
      // Verwacht: Het registratieformulier in dezelfde taal opent.
      // ─────────────────────────────────────────────────────────────────────
      test('"Get 3 free proposals" in het venster opent het registratieformulier', async ({ page, demoVenster, registratiePagina, lang }) => {
        await expect(demoVenster.ctaKnop).toBeVisible();
        await demoVenster.ctaKnop.click();
        await expect(page).toHaveURL(new RegExp(`${paden.registratie(lang)}$`));
        await expect(registratiePagina.formulier).toBeVisible();
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Venster sluiten met de ✕-knop
      // Wat:      Klik op de sluitknop rechtsboven.
      // Verwacht: Het venster is weg.
      // ─────────────────────────────────────────────────────────────────────
      test('venster sluit met de sluitknop', async ({ demoVenster }) => {
        await demoVenster.sluitKnop.click();
        await expect(demoVenster.dialog).toBeHidden();
      });

      // ─────────────────────────────────────────────────────────────────────
      // TEST: Venster sluiten met Escape
      // Wat:      Druk op de Escape-toets.
      // Verwacht: Het venster is weg.
      // ─────────────────────────────────────────────────────────────────────
      test('venster sluit met Escape', async ({ page, demoVenster }) => {
        await page.keyboard.press('Escape');
        await expect(demoVenster.dialog).toBeHidden();
      });
    });
  });
});
