// utils/formulier.ts
// Hulpfuncties voor HTML-formulieren.
import { type Locator, type Page } from '@playwright/test';

/** Namen van alle velden in een formulier die de browser nu als ongeldig ziet. */
export async function ongeldigeVelden(formulier: Locator): Promise<string[]> {
  return formulier.evaluate((form: HTMLFormElement) =>
    [...form.querySelectorAll<HTMLInputElement>('input, select, textarea')]
      .filter((el) => el.name && !el.checkValidity())
      .map((el) => el.name),
  );
}

/** Antwoord dat een gemockt formulierverzoek krijgt: een HTTP-antwoord of een netwerkfout. */
export type MockAntwoord = { status: number; body?: unknown } | 'netwerkfout';

/**
 * Onderschept alle POST-verzoeken die bij `patroon` passen en beantwoordt ze zelf; er gaat dus
 * NOOIT iets naar de echte server (geen route.continue). Geeft de lijst met onderschepte URL's
 * terug, zodat een test kan tellen hoeveel verzoeken er zijn gedaan.
 *
 * - `wacht`: het antwoord komt pas als deze belofte is ingelost (om een traag antwoord na te bootsen).
 * - CORS-headers staan erbij omdat het registratieformulier cross-origin naar de studio post;
 *   een eventuele preflight (OPTIONS) wordt ook beantwoord.
 */
export async function mockFormulierVerzoek(
  page: Page,
  patroon: string,
  antwoord: MockAntwoord,
  wacht?: Promise<unknown>,
): Promise<string[]> {
  const verzoeken: string[] = [];
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': '*',
  };
  await page.route(patroon, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    verzoeken.push(route.request().url());
    await wacht;
    if (antwoord === 'netwerkfout') return route.abort('failed');
    const body = antwoord.body === undefined ? undefined : JSON.stringify(antwoord.body);
    return route.fulfill({ status: antwoord.status, headers: cors, contentType: 'application/json', body });
  });
  return verzoeken;
}
