// ═════════════════════════════════════════════════════════════════════════════
// REGISTRATIEFORMULIER – ECHT VERSTUREN (HANDMATIG)
// Verstuurt een echte registratie; er worden 3 voorbeelden gegenereerd.
// Draait NIET mee in normale runs (tag @submit), alleen via:
//     npm run test:registratie
// Veiligheid: een verzoek naar de productie-studio wordt afgebroken en de test
// faalt, tenzij ALLOW_PROD_SUBMIT=1 in .env.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { env } from '../../utils/env';

// Het formulier weigert inzendingen die sneller dan een mens zijn (bescherming tegen bots).
const MINIMALE_INVULTIJD_MS = 10_000;

/** Alles zonder "test" in de hostnaam (bijv. studio.nuoviva.it) geldt als productie. */
const isProductie = (url: string) => !new URL(url).hostname.includes('test');

// ─────────────────────────────────────────────────────────────────────────────
// TEST: Correct formulier met maximale waarden versturen
// Wat:      Vul ALLE velden op hun maximale lengte, kies een branche, vink alle
//           talen aan, vul openingstijden voor elke dag in en verstuur naar
//           het adres in SIGNUP_EMAIL (in .env).
// Verwacht: De server antwoordt zonder fout (status < 400) en de pagina toont
//           geen foutmelding. De bedrijfsnaam begint met "PW-TEST <tijdstip>",
//           zodat je de aanvraag in de studio en je mailbox terugvindt.
// ─────────────────────────────────────────────────────────────────────────────
test('correct formulier met maximale waarden wordt verstuurd', { tag: '@submit' }, async ({ page, registratiePagina }) => {
  test.setTimeout(120_000);

  // Stap 1 – Veiligheid: een verzoek naar productie wordt altijd afgebroken (vangnet),
  // tenzij ALLOW_PROD_SUBMIT=1. Zo komt er nooit per ongeluk een aanvraag in de live studio.
  await page.route('**/api/signup**', (route) =>
    isProductie(route.request().url()) && !env.allowProdSubmit ? route.abort() : route.continue());
  await registratiePagina.goto();
  const geopend = Date.now();

  // Stap 2 – Alles invullen.
  const bedrijfsnaam = `PW-TEST ${new Date().toISOString().slice(0, 16)}`;
  await registratiePagina.vulAllesMaximaal(bedrijfsnaam);
  await registratiePagina.branche.selectOption('restaurant');
  await registratiePagina.veld('email').fill(env.signupEmail);
  for (const vinkje of await registratiePagina.taalVinkjes.all()) await vinkje.check();
  await registratiePagina.vulOpeningstijdenVoorAlleDagen({ blok1: ['08:00', '14:00'], blok2: ['17:00', '23:30'] });

  // Stap 3 – Controle vóór versturen: elk veld vol, en de browser keurt alles goed.
  for (const { naam, max } of await registratiePagina.veldenMetMaxLengte()) {
    if (naam === 'email' || !(await registratiePagina.veld(naam).isVisible())) continue;
    expect((await registratiePagina.veld(naam).inputValue()).length, `${naam} heeft maximale lengte`).toBe(max);
  }
  expect(await registratiePagina.ongeldigeVelden()).toEqual([]);

  // Stap 4 – Wachten zoals een mens zou doen (botbescherming).
  const nogWachten = MINIMALE_INVULTIJD_MS - (Date.now() - geopend);
  if (nogWachten > 0) await page.waitForTimeout(nogWachten);

  // Stap 5 – Versturen: eerst controleren waar het verzoek heen gaat, dan het antwoord.
  const [verzoek] = await Promise.all([
    page.waitForRequest((r) => r.url().includes('/api/signup') && r.method() === 'POST'),
    registratiePagina.verzendKnop.click(),
  ]);
  expect(
    !isProductie(verzoek.url()) || env.allowProdSubmit,
    `Formulier verstuurt naar ${new URL(verzoek.url()).origin} (productie) en is tegengehouden. Zet ALLOW_PROD_SUBMIT=1 in .env als dat de bedoeling is.`,
  ).toBe(true);
  const antwoord = await verzoek.response();
  expect(antwoord?.status(), `antwoord van ${verzoek.url()}`).toBeLessThan(400);

  // Stap 6 – Resultaatpagina vastleggen in het rapport en controleren op foutmeldingen.
  await page.waitForLoadState('load');
  await test.info().attach('na-verzenden', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  test.info().annotations.push({ type: 'bedrijfsnaam', description: bedrijfsnaam });
  await expect(page.locator('body')).not.toContainText(/error|errore|fehler/i);
});
