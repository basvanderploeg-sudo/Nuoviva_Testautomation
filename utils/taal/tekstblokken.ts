// utils/taal/tekstblokken.ts
// Haalt de zichtbare teksten van een pagina op, zoals een bezoeker of screenreader ze leest.
import { type Page } from '@playwright/test';

const TEKST_ELEMENTEN = 'h1, h2, h3, h4, h5, h6, p, li, summary, label, button, a, figcaption, td, th, blockquote, dd, dt';

/**
 * Zichtbare tekstblokken van een pagina:
 * - zonder decoratie die voor screenreaders verborgen is (aria-hidden)
 * - zonder de opties van keuzelijsten
 * - tekst in verschillende blokelementen als losse blokken
 * - elk blok maar één keer
 * - optioneel zonder de delen van de pagina die bij `overslaan` (CSS-selector) horen
 */
export async function tekstBlokken(page: Page, { overslaan }: { overslaan?: string } = {}): Promise<string[]> {
  const perElement = await page.$$eval(TEKST_ELEMENTEN, (els, overslaan) =>
    els
      .filter((el) => (el as HTMLElement).offsetParent !== null || el.closest('details'))
      .filter((el) => !overslaan || !el.closest(overslaan))
      // Alleen "eigen" tekst: blokken die geen ander blok bevatten, om dubbelingen te voorkomen.
      .filter((el) => !el.querySelector('p, li, h1, h2, h3, h4, h5, h6'))
      .map((el) => {
        const delen: string[] = [];
        let huidig = '';
        let vorigBlok: Element | null = null;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const ouder = n.parentElement!;
          if (ouder.closest('[aria-hidden="true"], select, option, script, style, svg')) continue;
          let blok: Element = ouder;
          while (blok !== el && ['inline', 'contents'].includes(getComputedStyle(blok).display)) blok = blok.parentElement!;
          if (vorigBlok && blok !== vorigBlok) { delen.push(huidig); huidig = ''; }
          vorigBlok = blok;
          huidig += n.textContent;
        }
        delen.push(huidig);
        return delen.map((d) => d.replace(/\s+/g, ' ').trim()).filter((d) => /[\p{L}\p{N}]/u.test(d));
      }),
    overslaan,
  );
  return [...new Set(perElement.flat().filter((t) => t.length > 1))];
}
