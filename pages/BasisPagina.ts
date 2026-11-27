// pages/BasisPagina.ts
// Wat elke pagina van de site gemeen heeft. Andere page objects bouwen hierop voort (extends).
import { type Page, type Locator } from '@playwright/test';

export class BasisPagina {
  /** Het <html>-element; hierop staat de taal van de pagina (lang="it"). */
  readonly html: Locator;
  /** De hoofdtitel (h1) van de pagina. */
  readonly heading: Locator;

  constructor(
    protected readonly page: Page,
    protected readonly lang: string,
  ) {
    this.html = page.locator('html');
    this.heading = page.getByRole('heading', { level: 1 });
  }
}
