// ═════════════════════════════════════════════════════════════════════════════
// FREQUENTLY ASKED QUESTIONS – homepage
// Draait in elke taal (marketing-it / -en / -de).
// Test het uit- en inklappen van de vragen (met muis en toetsenbord) en of
// elke taal evenveel vragen heeft.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { paden } from '../../utils/paden';

test.describe('Frequently asked questions', () => {
  // Voor elke test in dit blok: open de homepage in de taal van het project.
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Begintoestand
  // Wat:      Bekijk alle vragen direct na het laden.
  // Verwacht: Alle vragen zijn ingeklapt; geen antwoord is zichtbaar.
  // ───────────────────────────────────────────────────────────────────────────
  test('alle vragen zijn standaard ingeklapt', async ({ homePage }) => {
    await expect(homePage.faqItems.first()).toBeVisible();
    for (const item of await homePage.faqItems.all()) {
      await expect(item).not.toHaveAttribute('open');
      await expect(homePage.faqAntwoord(item)).toBeHidden();
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Uit- en inklappen met de muis
  // Wat:      Klik op elke vraag, en daarna nog een keer.
  // Verwacht: 1e klik → antwoord zichtbaar en niet leeg. 2e klik → weer ingeklapt.
  // ───────────────────────────────────────────────────────────────────────────
  test('elke vraag klapt uit en weer in met de muis', async ({ homePage }) => {
    for (const item of await homePage.faqItems.all()) {
      const vraag = homePage.faqVraag(item);
      const antwoord = homePage.faqAntwoord(item);

      await vraag.click();
      await expect(item).toHaveAttribute('open');
      await expect(antwoord).toBeVisible();
      await expect(antwoord).not.toBeEmpty();

      await vraag.click();
      await expect(item).not.toHaveAttribute('open');
      await expect(antwoord).toBeHidden();
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Uit- en inklappen met het toetsenbord (toegankelijkheid)
  // Wat:      Zet de focus op de eerste vraag, druk Enter en daarna Spatie.
  // Verwacht: Enter → uitgeklapt. Spatie → weer ingeklapt.
  // ───────────────────────────────────────────────────────────────────────────
  test('vragen zijn te bedienen met het toetsenbord', async ({ page, homePage }) => {
    const item = homePage.faqItems.first();
    await homePage.faqVraag(item).focus();
    await page.keyboard.press('Enter');
    await expect(item).toHaveAttribute('open');
    await page.keyboard.press('Space');
    await expect(item).not.toHaveAttribute('open');
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Evenveel vragen in elke taal (alleen EN en DE)
  // Wat:      Tel de vragen op deze pagina en op de Italiaanse homepage.
  // Verwacht: Hetzelfde aantal; er is geen vraag vergeten te vertalen.
  // ───────────────────────────────────────────────────────────────────────────
  test('evenveel vragen als de Italiaanse versie', async ({ homePage, request, lang }) => {
    test.skip(lang === 'it', 'Italiaans is de referentie');
    const italiaans = await (await request.get(paden.home('it'))).text();
    const aantalIt = (italiaans.match(/<details[\s>]/g) ?? []).length;
    await expect(homePage.faqItems).toHaveCount(aantalIt);
  });
});
