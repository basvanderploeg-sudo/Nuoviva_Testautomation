// fixtures/index.ts
// Fixtures = kant-en-klare hulpmiddelen die een test kan "vragen" in zijn parameters,
// bijv. test('…', async ({ homePage, linkChecker }) => { … }).
// Playwright maakt ze per test aan en ruimt ze daarna op.
import { test as base } from '@playwright/test';
import { HomePage } from '../pages/marketing/HomePage';
import { DemoVenster } from '../pages/marketing/DemoVenster';
import { RegistratiePagina } from '../pages/marketing/RegistratiePagina';
import { LoginPage } from '../pages/studio/LoginPage';
import { LinkChecker } from '../utils/linkchecker';

type Fixtures = {
  /** Taal van het project (it / en / de), ingesteld in playwright.config.ts. */
  lang: string;

  // ── Page objects ──────────────────────────────────────────────────────────
  homePage: HomePage;
  demoVenster: DemoVenster;
  registratiePagina: RegistratiePagina;
  loginPage: LoginPage;

  // ── Hulpmiddelen ──────────────────────────────────────────────────────────
  /** Vraagt de status van links op (voor de deadlinktest). */
  linkChecker: LinkChecker;
  /**
   * Lijst die automatisch gevuld wordt met elk verzoek naar onze eigen site dat
   * een foutstatus (4xx/5xx) gaf: pagina's, afbeeldingen, scripts, …
   */
  serverFouten: string[];
};

export const test = base.extend<Fixtures>({
  lang: ['it', { option: true }],

  homePage: async ({ page, lang }, use) => {
    await use(new HomePage(page, lang));
  },

  demoVenster: async ({ page }, use) => {
    await use(new DemoVenster(page));
  },

  registratiePagina: async ({ page, lang }, use) => {
    await use(new RegistratiePagina(page, lang));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  linkChecker: async ({ request }, use) => {
    await use(new LinkChecker(request));
  },

  serverFouten: async ({ page, baseURL }, use) => {
    const fouten: string[] = [];
    const onzeSite = new URL(baseURL!).origin;
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(onzeSite)) fouten.push(`${r.status()} ${r.url()}`);
    });
    await use(fouten);
  },
});

export { expect } from '@playwright/test';
