// utils/linkchecker.ts
// Technisch deel van de deadlinktest: links op een pagina verzamelen en hun status opvragen.
// De test zelf (tests/marketing/deadlinks.spec.ts) beslist wat goed of fout is.
import { type APIRequestContext, type Page } from '@playwright/test';

export type Link = {
  /** mailto = e-maillink, anker = #id op dezelfde pagina, intern = zelfde site, extern = andere site */
  soort: 'mailto' | 'anker' | 'intern' | 'extern';
  /** Volledige URL (zonder #anker, behalve bij soort 'anker'). */
  url: string;
  /** Zoals het in de HTML staat, voor leesbare meldingen. */
  href: string;
  tag: string;
  /** Is dit een link naar een pagina (en niet naar een afbeelding, script, …)? */
  isPagina: boolean;
};

/** Verzamelt alle links, afbeeldingen, iframes, scripts en stylesheets op de huidige pagina. */
export async function verzamelLinks(page: Page): Promise<Link[]> {
  const ruw = await page.$$eval('a[href], img[src], iframe[src], link[rel="stylesheet"][href], script[src]', (els) =>
    els.map((el) => ({
      tag: el.tagName.toLowerCase(),
      url: (el as HTMLAnchorElement).href || (el as HTMLImageElement).src,
      href: el.getAttribute('href') ?? el.getAttribute('src') ?? '',
    })),
  );
  const hier = new URL(page.url());

  return ruw
    .filter(({ url }) => url && !url.startsWith('tel:') && !url.startsWith('javascript:'))
    .map(({ tag, url, href }): Link => {
      if (url.startsWith('mailto:')) return { soort: 'mailto', url, href, tag, isPagina: false };
      const doel = new URL(url);
      const zelfdePagina = doel.origin === hier.origin && doel.pathname === hier.pathname;
      if (doel.hash && zelfdePagina) return { soort: 'anker', url, href, tag, isPagina: false };
      doel.hash = '';
      return {
        soort: doel.origin === hier.origin ? 'intern' : 'extern',
        url: doel.href,
        href,
        tag,
        isPagina: tag === 'a' && !/\.(pdf|jpe?g|png|webp|svg|css|js|ico|xml|txt)$/i.test(doel.pathname),
      };
    });
}

/**
 * Vraagt de HTTP-status van links op. Elke URL wordt maar één keer opgevraagd,
 * een paar tegelijk (elk verzoek duurt ±1 s), met een korte pauze om de server te sparen.
 */
export class LinkChecker {
  private readonly statussen = new Map<string, number | string>();

  constructor(
    private readonly request: APIRequestContext,
    private readonly gelijktijdig = 4,
    private readonly pauzeMs = 100,
  ) {}

  /** Haalt de status op van alle links die nog niet gecontroleerd zijn. */
  async controleer(links: Link[]) {
    const wachtrij = [...new Set(
      links.filter((l) => l.soort === 'intern' || l.soort === 'extern').map((l) => l.url),
    )].filter((url) => !this.statussen.has(url));

    const werker = async () => {
      for (let url = wachtrij.shift(); url; url = wachtrij.shift()) {
        await new Promise((r) => setTimeout(r, this.pauzeMs));
        this.statussen.set(url, await this.vraagOp(url));
      }
    };
    await Promise.all(Array.from({ length: this.gelijktijdig }, werker));
  }

  /** Status van een eerder gecontroleerde URL: een getal (200, 404…) of een netwerkfout. */
  status(url: string): number | string {
    return this.statussen.get(url) ?? 'niet gecontroleerd';
  }

  get aantal() {
    return this.statussen.size;
  }

  alsObject() {
    return Object.fromEntries(this.statussen);
  }

  private async vraagOp(url: string): Promise<number | string> {
    try {
      // Eerst HEAD (snel, zonder inhoud); bij een foutstatus nog een keer met GET,
      // want sommige servers weigeren HEAD-verzoeken.
      let res = await this.request.head(url, { timeout: 20_000 });
      if (res.status() >= 400) res = await this.request.get(url, { timeout: 20_000 });
      return res.status();
    } catch (e) {
      return `netwerkfout: ${(e as Error).message.split('\n')[0]}`;
    }
  }
}
