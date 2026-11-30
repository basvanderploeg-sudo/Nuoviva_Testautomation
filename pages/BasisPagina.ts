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

  /** Is de pagina breder dan het scherm (dus horizontaal scrollbaar)? */
  async heeftHorizontaleScroll(): Promise<boolean> {
    return this.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  }

  /** Naam (name-attribuut, anders tagnaam) van het element dat nu de toetsenbordfocus heeft. */
  async focusNaam(): Promise<string> {
    return this.page.evaluate(() => {
      const el = document.activeElement;
      return el?.getAttribute('name') || el?.tagName.toLowerCase() || '';
    });
  }
}
