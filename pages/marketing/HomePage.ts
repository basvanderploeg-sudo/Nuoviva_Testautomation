// pages/marketing/HomePage.ts
import { type Page, type Locator } from '@playwright/test';
import { BasisPagina } from '../BasisPagina';
import { paden } from '../../utils/paden';
import { ongeldigeVelden } from '../../utils/formulier';

/** Secties op de homepage waar het menu naartoe springt (id's zijn in alle talen gelijk). */
export const SECTIES = ['come-funziona', 'cosa-include', 'formule', 'chi-siamo', 'contatti'] as const;

// Locators zijn bewust taalonafhankelijk (href, name, rol), zodat ze in IT/EN/DE werken.
export class HomePage extends BasisPagina {
  readonly skipLink: Locator;
  readonly logo: Locator;
  /** De drie knoppen Classic / Modern / Creative die een voorbeeldsite openen. */
  readonly sjabloonKnoppen: Locator;
  readonly registratieLinks: Locator;
  readonly studioLinks: Locator;
  // FAQ
  readonly faqItems: Locator;
  // Contact
  readonly whatsappLink: Locator;
  readonly emailLink: Locator;
  readonly privacyLinks: Locator;
  readonly contactFormulier: Locator;
  readonly contactVerzendKnop: Locator;

  constructor(page: Page, lang: string) {
    super(page, lang);
    this.skipLink = page.locator('a[href="#main"]');
    this.logo = page.locator(`header a[href="${paden.home(lang)}"]`).first();
    this.sjabloonKnoppen = page.locator('button[aria-haspopup="dialog"]');
    this.registratieLinks = page.locator(`a[href="${paden.registratie(lang)}"]`);
    this.studioLinks = page.locator('a[href*="/account"]');
    this.faqItems = page.locator('details');
    this.whatsappLink = page.locator('a[href^="https://wa.me/"]');
    this.emailLink = page.locator('a[href^="mailto:"]');
    this.privacyLinks = page.locator('a[href*="privacy"]');
    this.contactFormulier = page.locator('form[action*="contatto"]');
    this.contactVerzendKnop = this.contactFormulier.locator('button[type="submit"]');
  }

  async goto() {
    await this.page.goto(paden.home(this.lang));
  }

  /** Menulink naar een sectie, bijv. 'come-funziona'. */
  menuLink(sectie: string): Locator {
    return this.page.locator(`header a[href$="#${sectie}"]`).first();
  }

  sectie(sectie: string): Locator {
    return this.page.locator(`#${sectie}`);
  }

  /** Taalknop IT / EN / DE in de header. */
  taalLink(taal: string): Locator {
    return this.page.locator(`header a[href="${paden.home(taal)}"]`).filter({ hasText: new RegExp(`^${taal}$`, 'i') });
  }

  /** De vraag (klikbare regel) van een FAQ-item. */
  faqVraag(item: Locator): Locator {
    return item.locator('summary');
  }

  /** Het antwoord van een FAQ-item (alles behalve de vraag). */
  faqAntwoord(item: Locator): Locator {
    return item.locator('> :not(summary)').first();
  }

  /** Namen van de velden in het contactformulier die nu ongeldig zijn. */
  async contactOngeldigeVelden(): Promise<string[]> {
    return ongeldigeVelden(this.contactFormulier);
  }
}
