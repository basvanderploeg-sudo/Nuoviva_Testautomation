// pages/marketing/DemoVenster.ts
// Het pop-upvenster (<dialog>) met een voorbeeldsite in een iframe.
import { type Page, type Locator, type FrameLocator, expect } from '@playwright/test';
import { STIJLEN, paden, type Stijl } from '../../utils/paden';

/** Maximale tijd om een voorbeeldsite in het venster te laden. */
const LAADTIJD = 15_000;

export class DemoVenster {
  // ── Het venster zelf ──────────────────────────────────────────────────────
  readonly dialog: Locator;
  readonly iframe: Locator;
  readonly stijlKnoppen: Locator;
  readonly ctaKnop: Locator;
  readonly sluitKnop: Locator;

  // ── De voorbeeldsite ín het iframe ────────────────────────────────────────
  readonly frame: FrameLocator;
  readonly frameHtml: Locator;
  readonly inhoud: Locator;
  readonly kop: Locator;
  /** Knoppen/links in de inhoud die naar een andere voorbeeldpagina gaan ("See the menu", …). */
  readonly inhoudKnoppen: Locator;
  readonly footerLinks: Locator;
  readonly footerPrivacyLink: Locator;
  /** Hamburgerknop ("Menu") van stijlen die de navigatie inklappen, zoals Creative. */
  readonly hamburger: Locator;
  /** Dieetfilters op de menukaart (All / Vegan / Vegetarian / Gluten-free). */
  readonly dieetFilters: Locator;
  readonly gerechten: Locator;

  constructor(private readonly page: Page) {
    this.dialog = page.locator('dialog.demo');
    this.iframe = this.dialog.locator('iframe');
    this.stijlKnoppen = this.dialog.locator('.demo-styles button');
    this.ctaKnop = this.dialog.locator('a.demo-cta');
    this.sluitKnop = this.dialog.locator('button.demo-close');

    this.frame = this.iframe.contentFrame();
    this.frameHtml = this.frame.locator('html');
    this.inhoud = this.frame.locator('main');
    this.kop = this.frame.locator('h1, h2').first();
    this.inhoudKnoppen = this.frame.locator('main a[href^="/demo/"]').filter({ visible: true });
    this.footerLinks = this.frame.locator('footer a[href]');
    this.footerPrivacyLink = this.frame.locator('footer a[href*="privacy"]');
    this.hamburger = this.frame.locator('header [role="button"][aria-haspopup], header button[aria-expanded]').first();
    this.dieetFilters = this.frame.locator('a[data-diet]');
    this.gerechten = this.frame.locator('li[data-diets]');
  }

  /** Knop in de balk bovenin het venster om van stijl te wisselen. */
  stijlKnop(stijl: Stijl): Locator {
    return this.stijlKnoppen.nth(STIJLEN.indexOf(stijl));
  }

  /** Dieetfilter op de menukaart; '' = "All". */
  dieetFilter(dieet: string): Locator {
    return this.frame.locator(`a[data-diet="${dieet}"]`);
  }

  /** Eerste zichtbare link in de voorbeeldsite met precies deze href. */
  link(href: string): Locator {
    return this.frame.locator(`a[href="${href}"]`).filter({ visible: true }).first();
  }

  /** Klikt een link in de voorbeeldsite; opent eerst het hamburgermenu als de link verborgen is. */
  async klikLink(href: string) {
    const link = this.link(href);
    if (!(await link.isVisible()) && (await this.hamburger.isVisible())) {
      await this.hamburger.click();
    }
    await link.click();
  }

  /** Gaat naar een pagina van de voorbeeldsite en wacht tot die geladen is. */
  async gaNaar(stijl: Stijl, lang: string, subpagina = '') {
    await this.klikLink(paden.demo(stijl, lang, subpagina));
    await this.wachtOpPagina(stijl, lang, subpagina);
  }

  /**
   * Wacht tot het iframe de verwachte voorbeeldpagina toont én die zichtbaar is.
   * Tijdens het laden staat er "Sample website loading…" over het frame; op de
   * testomgeving duurt dat soms langer dan de standaard 5 s, vandaar LAADTIJD.
   */
  async wachtOpPagina(stijl: Stijl, lang: string, subpagina = '') {
    const pagina = paden.demo(stijl, lang, subpagina);
    await expect
      .poll(() => this.huidigPad(), { message: `voorbeeldpagina ${pagina} geladen`, timeout: LAADTIJD })
      .toMatch(paden.demoRegex(stijl, lang, subpagina));
    await expect(this.inhoud, `voorbeeldpagina ${pagina} zichtbaar`).toBeVisible({ timeout: LAADTIJD });
  }

  /** Het pad dat nu in het iframe geladen is (werkt omdat het iframe op dezelfde site staat). */
  async huidigPad(): Promise<string> {
    return this.iframe.evaluate((el: HTMLIFrameElement) => el.contentWindow?.location.pathname ?? '');
  }

  /** De href's van alle zichtbare knoppen in de inhoud. */
  async hrefsVanInhoudKnoppen(): Promise<string[]> {
    return this.inhoudKnoppen.evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
  }

  /** Alle dieetfilters, als waarde: '' (All), 'vegan', 'vegetarian', 'glutenFree'. */
  async diëten(): Promise<string[]> {
    return this.dieetFilters.evaluateAll((els) => els.map((e) => e.getAttribute('data-diet')!));
  }

  /** Voor elk zichtbaar gerecht: de lijst met diëten waar het bij hoort. */
  async diëtenVanZichtbareGerechten(): Promise<string[][]> {
    return this.gerechten
      .filter({ visible: true })
      .evaluateAll((els) => els.map((e) => (e.getAttribute('data-diets') ?? '').split(/[\s,]+/).filter(Boolean)));
  }
}
