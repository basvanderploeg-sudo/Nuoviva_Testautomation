// ═════════════════════════════════════════════════════════════════════════════
// MOBIELE WEERGAVE – marketingsite (test.nuoviva.it)
// Draait in elke taal (marketing-it / -en / -de), alleen op telefoonformaat
// (390 × 844, aanraking) om de belasting van de server laag te houden.
// Test of homepage, taalknoppen, registratieformulier en het voorbeeldsitevenster
// op een telefoon bruikbaar zijn.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { SECTIES } from '../../pages/marketing/HomePage';
import { TALEN, paden, STIJLEN } from '../../utils/paden';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.describe('Mobiele weergave', () => {
  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Homepage past op het scherm
  // Wat:      Open de homepage op een telefoon.
  // Verwacht: Geen horizontale scroll en de hoofdtitel (h1) is zichtbaar.
  // ───────────────────────────────────────────────────────────────────────────
  test('homepage heeft geen horizontale scroll en toont de hoofdtitel', async ({ homePage }) => {
    await homePage.goto();
    await expect(homePage.heading).toBeVisible();
    expect(await homePage.heeftHorizontaleScroll(), 'pagina breder dan het scherm').toBe(false);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Menu bereikbaar
  // Wat:      Open het hamburgermenu en klik op "How it works".
  // Verwacht: De menulink is zichtbaar en brengt
  //           je naar de sectie.
  // ───────────────────────────────────────────────────────────────────────────
  test('menulink is bereikbaar en brengt je naar de sectie', async ({ page, homePage }) => {
    const sectie = SECTIES[0];
    await homePage.goto();
    await expect(homePage.hamburger, 'Mobiel menu: geen hamburgerknop; menulinks zijn verborgen').toBeVisible();
    await homePage.hamburger.click();
    await expect(homePage.menuLink(sectie), 'menulink is op een telefoon zichtbaar').toBeVisible();
    await homePage.menuLink(sectie).click();
    await expect(page).toHaveURL(new RegExp(`#${sectie}$`));
    await expect(homePage.sectie(sectie)).toBeInViewport();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST (3×): Taalknoppen IT / EN / DE
  // Wat:      Tik op elke taalknop in de header.
  // Verwacht: De knop is zichtbaar binnen het scherm. Een andere taal opent de volledige
  //           URL van die versie; de eigen taal is al actief (aria-current) en wordt
  //           daarom niet aangetikt.
  // ───────────────────────────────────────────────────────────────────────────
  for (const taal of TALEN) {
    test(`taalknop ${taal.toUpperCase()} is bereikbaar en werkt`, async ({ page, homePage, lang, baseURL }) => {
      await homePage.goto();
      await expect(homePage.taalLink(taal)).toBeInViewport();
      if (taal === lang) {
        await expect(homePage.taalLink(taal)).toHaveAttribute('aria-current', 'true');
        return;
      }
      await homePage.taalLink(taal).tap();
      await expect(page).toHaveURL(new URL(paden.home(taal), baseURL).href);
      await expect(homePage.html).toHaveAttribute('lang', taal);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Registratieformulier
  // Wat:      Open het registratieformulier en scrol naar de verzendknop.
  // Verwacht: Geen horizontale scroll; de knop komt in beeld en wordt niet door
  //           iets anders afgedekt (een testklik op de knop zou slagen).
  // ───────────────────────────────────────────────────────────────────────────
  test('verzendknop van het registratieformulier is bereikbaar en niet afgedekt', async ({ registratiePagina }) => {
    await registratiePagina.goto();
    await expect(registratiePagina.formulier).toBeVisible();
    expect(await registratiePagina.heeftHorizontaleScroll(), 'pagina breder dan het scherm').toBe(false);
    await registratiePagina.verzendKnop.scrollIntoViewIfNeeded();
    await expect(registratiePagina.verzendKnop).toBeInViewport();
    await registratiePagina.verzendKnop.click({ trial: true }); // controleert zichtbaar, stabiel en niet afgedekt
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Voorbeeldsite-venster
  // Wat:      Open de voorbeeldsite "Classic", wacht tot die geladen is en sluit
  //           het venster met ✕.
  // Verwacht: Het venster en het iframe passen binnen het scherm, het iframe heeft
  //           inhoud, ✕ is bereikbaar en sluit het venster.
  // ───────────────────────────────────────────────────────────────────────────
  test('voorbeeldsite-venster past in het scherm, heeft inhoud en sluit met ✕', async ({ page, homePage, demoVenster, lang }) => {
    await homePage.goto();
    await homePage.sjabloonKnoppen.first().tap();
    await expect(demoVenster.dialog).toBeVisible();
    await demoVenster.wachtOpPagina(STIJLEN[0], lang);

    const scherm = page.viewportSize()!;
    for (const [naam, element] of [['venster', demoVenster.dialog], ['iframe', demoVenster.iframe], ['sluitknop', demoVenster.sluitKnop]] as const) {
      const vak = (await element.boundingBox())!;
      expect(vak.x, `${naam} links`).toBeGreaterThanOrEqual(0);
      expect(vak.y, `${naam} boven`).toBeGreaterThanOrEqual(0);
      expect(vak.x + vak.width, `${naam} rechts`).toBeLessThanOrEqual(scherm.width);
      expect(vak.y + vak.height, `${naam} onder`).toBeLessThanOrEqual(scherm.height);
    }
    await expect(demoVenster.inhoud).not.toBeEmpty();
    await expect(demoVenster.kop).toBeVisible();

    await demoVenster.sluitKnop.tap();
    await expect(demoVenster.dialog).toBeHidden();
  });
});
