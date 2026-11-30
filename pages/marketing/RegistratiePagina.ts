// pages/marketing/RegistratiePagina.ts
// Het formulier "Get 3 free proposals" (/registrati/, /en/sign-up/, /de/anmelden/).
import { type Page, type Locator, expect } from '@playwright/test';
import { BasisPagina } from '../BasisPagina';
import { paden } from '../../utils/paden';
import { ongeldigeVelden } from '../../utils/formulier';
import { tekstVanLengte, cijfersVanLengte } from '../../utils/testdata';

export const DAGEN = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Verborgen veld dat alleen bots invullen; mensen zien het niet. */
export const SPAMVAL = 'website';

/** Openingstijden per dag: twee blokken (bijv. lunch en diner), elk [open, dicht]. */
export type Openingstijden = { blok1: [string, string]; blok2: [string, string] };

export class RegistratiePagina extends BasisPagina {
  readonly formulier: Locator;
  readonly verzendKnop: Locator;
  readonly kopieerMaandagKnop: Locator;
  readonly branche: Locator;
  readonly brancheAnders: Locator;
  readonly brancheOpties: Locator;
  readonly taalVinkjes: Locator;
  /** Alle zichtbare invulvelden (input, select, textarea) van het formulier, zonder de spamval. */
  readonly velden: Locator;
  /** De verborgen spamval ("website"). */
  readonly spamval: Locator;
  /**
   * Statusmelding: de foutmelding boven de knop, of na gelukt versturen het bevestigingsblok
   * (dat het formulier vervangt).
   */
  readonly melding: Locator;

  constructor(page: Page, lang: string) {
    super(page, lang);
    this.formulier = page.locator('form[action*="/api/signup"]');
    this.verzendKnop = this.formulier.locator('button[type="submit"]');
    this.kopieerMaandagKnop = this.formulier.locator('button[type="button"]');
    this.branche = this.veld('industry');
    this.brancheAnders = this.veld('industry_other');
    this.brancheOpties = this.branche.locator('option');
    this.taalVinkjes = this.formulier.locator('input[type="checkbox"][name="languages"]');
    // De spamval valt buiten beeld en is bewust verborgen voor hulptechnologie (aria-hidden), dus telt niet mee.
    this.velden = this.formulier
      .locator(`input:not([type="hidden"]):not([name="${SPAMVAL}"]), select, textarea`)
      .filter({ visible: true });
    this.spamval = this.veld(SPAMVAL);
    this.melding = page.getByRole('status');
  }

  /** Opent het formulier en wacht tot React het "overgenomen" heeft (hydratie). */
  async goto() {
    await this.page.goto(paden.registratie(this.lang));
    // Het verborgen veld `started` krijgt pas na hydratie een waarde (useEffect, samen met de
    // action van het formulier). Eerder klikken geeft een gewone browser-POST in plaats van fetch.
    await expect(this.veld('started')).not.toHaveValue('');
  }

  /** Veld op basis van het name-attribuut, bijv. 'business' of 'email'. */
  veld(name: string): Locator {
    return this.formulier.locator(`[name="${name}"]`);
  }

  openingstijd(dag: string, blok: 1 | 2, soort: 'opens' | 'closes'): Locator {
    return this.veld(`h_${dag}_${blok}_${soort}`);
  }

  /** Vult velden in: `industry` wordt geselecteerd, de rest getypt. */
  async vulIn(waarden: Record<string, string>) {
    for (const [naam, waarde] of Object.entries(waarden)) {
      if (naam === 'industry') await this.branche.selectOption(waarde);
      else await this.veld(naam).fill(waarde);
    }
  }

  /**
   * Drukt vanaf de bovenkant van de pagina steeds op Tab tot de verzendknop focus heeft
   * en geeft de namen van alle velden terug waar de focus onderweg op landde.
   */
  async tabNaarVerzendKnop(max = 300): Promise<string[]> {
    const bezocht: string[] = [];
    for (let i = 0; i < max; i++) {
      await this.page.keyboard.press('Tab');
      bezocht.push(await this.focusNaam());
      if (await this.verzendKnop.evaluate((el) => el === document.activeElement)) return bezocht;
    }
    throw new Error(`Verzendknop niet bereikt met Tab na ${max} keer; bezocht: ${bezocht.join(', ')}`);
  }

  /** Vult maandag in en kopieert die tijden met de knop naar alle andere dagen. */
  async vulOpeningstijdenVoorAlleDagen({ blok1, blok2 }: Openingstijden) {
    await this.openingstijd('mon', 1, 'opens').fill(blok1[0]);
    await this.openingstijd('mon', 1, 'closes').fill(blok1[1]);
    await this.openingstijd('mon', 2, 'opens').fill(blok2[0]);
    await this.openingstijd('mon', 2, 'closes').fill(blok2[1]);
    await this.kopieerMaandagKnop.click();
  }

  /**
   * Vult elk zichtbaar tekstveld met precies het maximale aantal tekens,
   * met realistische inhoud per soort veld. Overgeslagen: e-mail (moet echt zijn) en
   * 'website' (verborgen spamval: ingevuld = bot).
   */
  async vulAllesMaximaal(bedrijfsnaamBegin: string) {
    for (const { naam, max } of await this.veldenMetMaxLengte()) {
      if (naam === 'email' || naam === SPAMVAL || !(await this.veld(naam).isVisible())) continue;
      let waarde: string;
      if (naam === 'phone') waarde = '+39 ' + cijfersVanLengte(max - 4);
      else if (naam === 'postal_code') waarde = cijfersVanLengte(max);
      else if (['site', 'instagram', 'facebook'].includes(naam)) waarde = 'https://example.com/' + 'a'.repeat(max - 20);
      else if (naam === 'business') waarde = `${bedrijfsnaamBegin} ` + tekstVanLengte(max - bedrijfsnaamBegin.length - 1);
      else waarde = tekstVanLengte(max);
      await this.veld(naam).fill(waarde);
    }
  }

  /** Alle waarden uit de branchelijst, zonder "Choose…". */
  async brancheWaarden(): Promise<string[]> {
    return this.brancheOpties.evaluateAll((o) => (o as HTMLOptionElement[]).map((x) => x.value).filter(Boolean));
  }

  /** Namen van alle velden die de browser nu als ongeldig ziet. */
  async ongeldigeVelden(): Promise<string[]> {
    return ongeldigeVelden(this.formulier);
  }

  /** Doel van het formulier (waar de gegevens naartoe gestuurd worden). */
  async actionUrl(): Promise<string> {
    return this.formulier.evaluate((form: HTMLFormElement) => form.action);
  }

  /** Alle invulbare tekstvelden met hun maxlength (zonder de spamval). */
  async veldenMetMaxLengte(): Promise<{ naam: string; max: number }[]> {
    const velden = await this.formulier.evaluate((form: HTMLFormElement) =>
      [...form.querySelectorAll<HTMLInputElement>('input, textarea')]
        .filter((el) => el.maxLength > 0 && el.name && el.type !== 'hidden')
        .map((el) => ({ naam: el.name, max: el.maxLength })),
    );
    return velden.filter((v) => v.naam !== SPAMVAL);
  }

  /** Maxlength van één veld (Infinity als er geen is). */
  async maxLengte(naam: string): Promise<number> {
    return this.veld(naam).evaluate((e: HTMLInputElement) => (e.maxLength > 0 ? e.maxLength : Infinity));
  }
}
