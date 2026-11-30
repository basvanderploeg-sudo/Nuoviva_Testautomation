// ═════════════════════════════════════════════════════════════════════════════
// REGISTRATIEFORMULIER – VALIDATIE ("Get 3 free proposals")
// Draait in elke taal (marketing-it / -en / -de).
// Test of het formulier foute invoer tegenhoudt: verplichte velden, branches,
// ongeldige waarden, maximale lengte, diakrieten, code als invoer, openingstijden.
//
// Deze tests versturen NOOIT echt: elk verzoek naar /api/signup wordt
// onderschept, afgebroken en bijgehouden in `verzonden` (de URL's).
// (Echt versturen gebeurt alleen in registratie-verzenden.spec.ts.)
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import {
  VERPLICHT_REGISTRATIE, GELDIG_MINIMAAL, ONGELDIGE_EMAILS, CODE_INVOER, DIAKRIETEN, tekstVanLengte,
} from '../../utils/testdata';
import { DAGEN, SPAMVAL } from '../../pages/marketing/RegistratiePagina';
import { env } from '../../utils/env';
import { type Taal } from '../../utils/paden';
import { REGISTRATIE_MELDINGEN } from '../../utils/meldingen';
import { mockFormulierVerzoek, type MockAntwoord } from '../../utils/formulier';

test.describe('Registratieformulier: validatie', () => {
  let verzonden: string[] = [];

  // Voor elke test: blokkeer versturen en open het formulier in de taal van het project.
  test.beforeEach(async ({ page, registratiePagina }) => {
    verzonden = [];
    await page.route('**/api/signup**', (route) => {
      verzonden.push(route.request().url());
      return route.abort();
    });
    await registratiePagina.goto();
    await expect(registratiePagina.formulier).toBeVisible();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // VERPLICHTE VELDEN
  // ═══════════════════════════════════════════════════════════════════════════

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Leeg formulier versturen
  // Wat:      Klik op "Get my proposals" zonder iets in te vullen.
  // Verwacht: Precies de 7 verplichte velden zijn ongeldig en er gaat niets
  //           naar de server.
  // ───────────────────────────────────────────────────────────────────────────
  test('leeg formulier wordt niet verstuurd en alle verplichte velden zijn ongeldig', async ({ registratiePagina }) => {
    await registratiePagina.verzendKnop.click();
    expect((await registratiePagina.ongeldigeVelden()).sort()).toEqual([...VERPLICHT_REGISTRATIE].sort());
    expect(verzonden).toEqual([]);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Verplichte velden zijn als verplicht gemarkeerd
  // Wat:      Controleer het "required"-kenmerk van de 7 verplichte velden.
  // Verwacht: Alle 7 zijn required.
  // ───────────────────────────────────────────────────────────────────────────
  test('verplichte velden zijn gemarkeerd als verplicht', async ({ registratiePagina }) => {
    for (const naam of VERPLICHT_REGISTRATIE) {
      await expect(registratiePagina.veld(naam), naam).toHaveAttribute('required');
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST (7×): Eén verplicht veld leeg laten
  // Wat:      Vul alles correct in, behalve één verplicht veld, en verstuur.
  // Verwacht: Alleen dat ene veld is ongeldig en er gaat niets naar de server.
  // ───────────────────────────────────────────────────────────────────────────
  for (const ontbrekend of VERPLICHT_REGISTRATIE) {
    test(`zonder "${ontbrekend}" wordt het formulier niet verstuurd`, async ({ registratiePagina }) => {
      const { [ontbrekend]: _, ...rest } = GELDIG_MINIMAAL;
      await registratiePagina.vulIn(rest);
      await registratiePagina.verzendKnop.click();
      expect(await registratiePagina.ongeldigeVelden()).toEqual([ontbrekend]);
      expect(verzonden).toEqual([]);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Minimaal geldig formulier (controle van de testdata zelf)
  // Wat:      Vul alleen de verplichte velden correct in.
  // Verwacht: De browser vindt geen enkel veld ongeldig.
  // ───────────────────────────────────────────────────────────────────────────
  test('geldig minimaal formulier is volgens de browser in orde', async ({ registratiePagina }) => {
    await registratiePagina.vulIn(GELDIG_MINIMAAL);
    expect(await registratiePagina.ongeldigeVelden()).toEqual([]);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Formulier verstuurt naar de test-studio (niet naar productie)
  // Wat:      Vul een geldig formulier in en klik op versturen (het verzoek
  //           wordt onderschept en afgebroken, er komt dus niets aan).
  // Verwacht: Het verzoek gaat naar de studio van deze omgeving (STUDIO_URL,
  //           standaard studio-test.nuoviva.it). Ook het terugvaladres in de
  //           pagina (voor als JavaScript uit staat) wijst daarheen.
  // ───────────────────────────────────────────────────────────────────────────
  test('formulier verstuurt naar de test-studio', async ({ registratiePagina }) => {
    const studio = new URL(env.studioUrl).origin;
    await registratiePagina.vulIn(GELDIG_MINIMAAL);
    await registratiePagina.verzendKnop.click();
    await expect.poll(() => verzonden.length, 'er is een verzoek verstuurd').toBe(1);
    expect(new URL(verzonden[0]).origin, 'verzoek gaat naar').toBe(studio);
    expect(new URL(await registratiePagina.actionUrl()).origin, 'terugvaladres (zonder JavaScript)').toBe(studio);
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // BRANCHE (INDUSTRY)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('branche (industry)', () => {
    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Standaardkeuze "Choose…"
    // Wat:      Bekijk de branchekeuze zonder iets te selecteren.
    // Verwacht: "Choose…" is geselecteerd en telt als ongeldig.
    // ─────────────────────────────────────────────────────────────────────────
    test('"Choose…" is geen geldige keuze', async ({ registratiePagina }) => {
      await expect(registratiePagina.branche).toHaveValue('');
      expect(await registratiePagina.ongeldigeVelden()).toContain('industry');
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Alle branches selecteerbaar
    // Wat:      Selecteer één voor één elke branche uit de lijst.
    // Verwacht: Minstens 8 branches; elke keuze wordt overgenomen en is geldig.
    // ─────────────────────────────────────────────────────────────────────────
    test('alle branches zijn te selecteren', async ({ registratiePagina }) => {
      const waarden = await registratiePagina.brancheWaarden();
      expect(waarden.length).toBeGreaterThanOrEqual(8);
      for (const waarde of waarden) {
        await registratiePagina.branche.selectOption(waarde);
        await expect(registratiePagina.branche).toHaveValue(waarde);
        expect(await registratiePagina.ongeldigeVelden(), waarde).not.toContain('industry');
      }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Branche "Other"
    // Wat:      Selecteer "Other".
    // Verwacht: Het extra veld "Which industry? *" verschijnt en is verplicht.
    // ─────────────────────────────────────────────────────────────────────────
    test('"Other" toont het veld "Which industry?" en maakt het verplicht', async ({ registratiePagina }) => {
      await registratiePagina.branche.selectOption('other');
      await expect(registratiePagina.brancheAnders).toBeVisible();
      await expect(registratiePagina.brancheAnders, 'label heeft een * maar veld is niet required').toHaveAttribute('required');
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Andere branche dan "Other"
    // Wat:      Selecteer "Restaurant".
    // Verwacht: Het veld "Which industry?" blijft verborgen.
    // ─────────────────────────────────────────────────────────────────────────
    test('bij een andere branche is "Which industry?" verborgen', async ({ registratiePagina }) => {
      await registratiePagina.branche.selectOption('restaurant');
      await expect(registratiePagina.brancheAnders).toBeHidden();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // ONGELDIGE WAARDEN
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('ongeldige waarden', () => {
    // ─────────────────────────────────────────────────────────────────────────
    // TEST (6×): Ongeldig e-mailadres
    // Wat:      Vul een correct formulier in met een fout e-mailadres
    //           (zonder @, zonder domein, dubbele @, spatie, ..) en verstuur.
    // Verwacht: E-mail is ongeldig en er gaat niets naar de server.
    // ─────────────────────────────────────────────────────────────────────────
    for (const email of ONGELDIGE_EMAILS) {
      test(`e-mail "${email}" wordt geweigerd`, async ({ registratiePagina }) => {
        await registratiePagina.vulIn({ ...GELDIG_MINIMAAL, email });
        await registratiePagina.verzendKnop.click();
        expect(await registratiePagina.ongeldigeVelden()).toContain('email');
        expect(verzonden).toEqual([]);
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TEST (3×): Ongeldige Italiaanse postcode (CAP = 5 cijfers)
    // Wat:      Vul als postcode letters, te weinig cijfers of een O i.p.v. 0 in.
    // Verwacht: Postcode is ongeldig.
    // Let op:   Bedrijfsregel die (nog) niet in de site zit; falen = bevinding.
    // ─────────────────────────────────────────────────────────────────────────
    for (const postcode of ['ABCDE', '123', '5510O']) {
      test(`postcode (CAP) "${postcode}" wordt geweigerd`, async ({ registratiePagina }) => {
        await registratiePagina.vulIn({ ...GELDIG_MINIMAAL, postal_code: postcode });
        expect(await registratiePagina.ongeldigeVelden()).toContain('postal_code');
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Telefoonnummer met letters
    // Wat:      Vul "bel me maar" in als telefoonnummer.
    // Verwacht: Telefoonnummer is ongeldig.
    // Let op:   Bedrijfsregel die (nog) niet in de site zit; falen = bevinding.
    // ─────────────────────────────────────────────────────────────────────────
    test('telefoonnummer met letters wordt geweigerd', async ({ registratiePagina }) => {
      await registratiePagina.vulIn({ ...GELDIG_MINIMAAL, phone: 'bel me maar' });
      expect(await registratiePagina.ongeldigeVelden()).toContain('phone');
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Alleen spaties in verplichte velden
    // Wat:      Vul bedrijfsnaam, plaats en naam met alleen spaties en verstuur.
    // Verwacht: Het formulier wordt niet verstuurd.
    // ─────────────────────────────────────────────────────────────────────────
    test('alleen spaties in verplichte velden wordt geweigerd', async ({ registratiePagina }) => {
      await registratiePagina.vulIn({ ...GELDIG_MINIMAAL, business: '   ', city: '   ', name: '   ' });
      await registratiePagina.verzendKnop.click();
      expect(verzonden, 'formulier met alleen spaties is verstuurd').toEqual([]);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // LENGTE, TEKENS EN CODE
  // ═══════════════════════════════════════════════════════════════════════════

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Maximale lengte
  // Wat:      Vul elk zichtbaar tekstveld met 20 tekens méér dan toegestaan.
  // Verwacht: Geen enkel veld bevat meer tekens dan zijn maxlength.
  // ───────────────────────────────────────────────────────────────────────────
  test('maximale lengte: velden accepteren niet meer dan maxlength', async ({ registratiePagina }) => {
    const velden = await registratiePagina.veldenMetMaxLengte();
    expect(velden.length).toBeGreaterThan(10);
    for (const { naam, max } of velden) {
      const veld = registratiePagina.veld(naam);
      if (!(await veld.isVisible())) continue; // "Which industry?" is alleen zichtbaar bij "Other"
      await veld.fill(tekstVanLengte(max + 20));
      const lengte = (await veld.inputValue()).length;
      expect(lengte, `${naam} (maxlength ${max})`).toBeLessThanOrEqual(max);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Diakrieten en bijzondere tekens
  // Wat:      Vul tekstvelden met o.a. è à ü ß ñ ç ø « » „ “.
  // Verwacht: De tekens blijven exact behouden (hooguit afgekapt op maxlength)
  //           en het formulier is daarmee geldig.
  // ───────────────────────────────────────────────────────────────────────────
  test('diakrieten en bijzondere tekens blijven ongewijzigd', async ({ registratiePagina }) => {
    const tekstvelden = ['business', 'street', 'city', 'province', 'legal_name', 'name', 'description'];
    for (const naam of tekstvelden) {
      const veld = registratiePagina.veld(naam);
      await veld.fill(DIAKRIETEN);
      // Afkappen op maxlength is prima; de tekens zelf moeten ongewijzigd blijven.
      await expect(veld, naam).toHaveValue(DIAKRIETEN.slice(0, await registratiePagina.maxLengte(naam)));
    }
    await registratiePagina.vulIn({ industry: 'restaurant', postal_code: '55100', email: 'test@example.com' });
    expect(await registratiePagina.ongeldigeVelden()).toEqual([]);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Code als invoer (XSS / SQL-injectie)
  // Wat:      Vul velden met o.a. <script>, <img onerror>, '; DROP TABLE.
  // Verwacht: Niets wordt uitgevoerd: geen pop-up, geen uitgevoerde code,
  //           geen ingevoegde HTML; de tekst blijft letterlijk staan.
  // Let op:   Dit test alleen de pagina zelf. Of de studio de tekst veilig
  //           opslaat en toont, kan alleen na echt versturen.
  // ───────────────────────────────────────────────────────────────────────────
  test('code als invoer wordt niet uitgevoerd', async ({ page, registratiePagina }) => {
    let dialoog = false;
    page.on('dialog', async (d) => { dialoog = true; await d.dismiss(); });

    for (const code of CODE_INVOER) {
      for (const naam of ['business', 'description', 'city', 'name']) {
        await registratiePagina.veld(naam).fill(code);
        await expect(registratiePagina.veld(naam)).toHaveValue(code);
      }
      await registratiePagina.veld('name').blur();
    }
    expect(dialoog, 'er verscheen een JavaScript-dialoog').toBe(false);
    expect(await page.evaluate(() => (window as any).__xss), 'ingevoerde code is uitgevoerd').toBeUndefined();
    await expect(page.locator('form img[src="x"], form svg[onload]')).toHaveCount(0);
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // OVERIGE ONDERDELEN VAN HET FORMULIER
  // ═══════════════════════════════════════════════════════════════════════════

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Knop "Copy Monday to the other days"
  // Wat:      Vul de openingstijden van maandag in (2 blokken) en klik op de knop.
  // Verwacht: Dinsdag t/m zondag hebben exact dezelfde tijden.
  // ───────────────────────────────────────────────────────────────────────────
  test('"Copy Monday to the other days" kopieert de openingstijden', async ({ registratiePagina }) => {
    await registratiePagina.vulOpeningstijdenVoorAlleDagen({ blok1: ['12:00', '15:00'], blok2: ['19:00', '23:00'] });
    for (const dag of DAGEN.slice(1)) {
      await expect(registratiePagina.openingstijd(dag, 1, 'opens'), dag).toHaveValue('12:00');
      await expect(registratiePagina.openingstijd(dag, 1, 'closes'), dag).toHaveValue('15:00');
      await expect(registratiePagina.openingstijd(dag, 2, 'opens'), dag).toHaveValue('19:00');
      await expect(registratiePagina.openingstijd(dag, 2, 'closes'), dag).toHaveValue('23:00');
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Talen voor de website
  // Wat:      Vink alle taalkeuzes aan (IT, EN, DE, FR, NL, ES).
  // Verwacht: Er zijn er 6 en ze zijn allemaal aan te vinken.
  // ───────────────────────────────────────────────────────────────────────────
  test('alle websitetalen zijn aan te vinken', async ({ registratiePagina }) => {
    await expect(registratiePagina.taalVinkjes).toHaveCount(6);
    for (const vinkje of await registratiePagina.taalVinkjes.all()) {
      await vinkje.check();
      await expect(vinkje).toBeChecked();
    }
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // NA VERZENDEN: REACTIE OP SERVERANTWOORDEN (gemockt)
  // De site stuurt het formulier met fetch naar de studio. Hier bepaalt de test zelf
  // het antwoord; er gaat niets echt naar de studio. Een wachttijd na het openen
  // (botbescherming) is niet nodig: die controle doet alleen de server.
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('na verzenden', () => {
    const STUDIO_SIGNUP = '**/api/signup**';

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Gelukt (200)
    // Wat:      Vul het formulier correct in en verstuur; de server antwoordt 200 {ok: true}.
    // Verwacht: Het bevestigingsblok in de paginataal ("Check your e-mail…"), geen
    //           ruwe JSON op de pagina.
    // ─────────────────────────────────────────────────────────────────────────
    test('antwoord 200 toont een bevestiging in de paginataal', async ({ page, registratiePagina, lang }) => {
      const teksten = REGISTRATIE_MELDINGEN[lang as Taal];
      const verzoeken = await mockFormulierVerzoek(page, STUDIO_SIGNUP, { status: 200, body: { ok: true } });
      await registratiePagina.vulIn(GELDIG_MINIMAAL);
      await registratiePagina.verzendKnop.click();

      await expect(registratiePagina.melding).toContainText(teksten.verzondenTitel);
      await expect(registratiePagina.melding).toContainText(teksten.verzonden);
      await expect(page.locator('body')).not.toContainText(/"ok"\s*:/);
      expect(verzoeken).toHaveLength(1);
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST (5×): Foutantwoorden en netwerkfout
    // Wat:      Verstuur een correct formulier; de server antwoordt 400, 422, 429 of
    //           500, of de verbinding valt weg (abort).
    // Verwacht: Een begrijpelijke foutmelding in de paginataal, de ingevulde velden
    //           staan er nog en de verzendknop is weer bruikbaar.
    // ─────────────────────────────────────────────────────────────────────────
    const FOUTEN: { naam: string; antwoord: MockAntwoord; melding: 'failed' | 'invalid' | 'limited' }[] = [
      { naam: '400', antwoord: { status: 400, body: { ok: false } }, melding: 'failed' },
      { naam: '422', antwoord: { status: 422, body: { ok: false, fields: ['email'] } }, melding: 'invalid' },
      { naam: '429', antwoord: { status: 429, body: { ok: false } }, melding: 'limited' },
      { naam: '500', antwoord: { status: 500, body: { ok: false } }, melding: 'failed' },
      { naam: 'netwerkfout', antwoord: 'netwerkfout', melding: 'failed' },
    ];
    for (const { naam, antwoord, melding } of FOUTEN) {
      test(`${naam} geeft een foutmelding en behoudt de ingevulde velden`, async ({ page, registratiePagina, lang }) => {
        await mockFormulierVerzoek(page, STUDIO_SIGNUP, antwoord);
        await registratiePagina.vulIn(GELDIG_MINIMAAL);
        await registratiePagina.verzendKnop.click();

        await expect(registratiePagina.melding).toHaveText(REGISTRATIE_MELDINGEN[lang as Taal][melding]);
        for (const [veld, waarde] of Object.entries(GELDIG_MINIMAAL)) {
          await expect(registratiePagina.veld(veld), `${veld} is behouden`).toHaveValue(waarde);
        }
        await expect(registratiePagina.verzendKnop).toBeEnabled();
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Dubbelklik op verzenden
    // Wat:      Dubbelklik op de verzendknop terwijl het antwoord nog niet binnen is.
    // Verwacht: Precies 1 verzoek, en de knop is uitgeschakeld (toont "Sending…")
    //           zolang er op een antwoord wordt gewacht.
    // ─────────────────────────────────────────────────────────────────────────
    test('dubbelklik op verzenden stuurt precies één verzoek', async ({ page, registratiePagina }) => {
      let antwoordNu!: () => void;
      const traag = new Promise<void>((klaar) => { antwoordNu = klaar; });
      const verzoeken = await mockFormulierVerzoek(page, STUDIO_SIGNUP, { status: 200, body: { ok: true } }, traag);
      await registratiePagina.vulIn(GELDIG_MINIMAAL);

      try {
        await registratiePagina.verzendKnop.dblclick();
        await expect(registratiePagina.verzendKnop).toBeDisabled();
      } finally {
        antwoordNu(); // altijd loslaten, ook als een controle hierboven faalt
      }

      await expect(registratiePagina.melding).toBeVisible();
      expect(verzoeken).toHaveLength(1);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TOEGANKELIJKHEID EN SPAMVAL
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('toegankelijkheid en spamval', () => {
    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Elk veld heeft een naam
    // Wat:      Loop langs alle zichtbare input-, select- en textarea-velden.
    // Verwacht: Elk veld heeft een niet-lege toegankelijke naam (label of aria-label).
    // ─────────────────────────────────────────────────────────────────────────
    test('elk zichtbaar veld heeft een toegankelijke naam', async ({ registratiePagina }) => {
      const velden = await registratiePagina.velden.all();
      expect(velden.length).toBeGreaterThan(40);
      for (const [i, veld] of velden.entries()) {
        await expect(veld, `veld ${i + 1}: ${await veld.getAttribute('name')}`).toHaveAccessibleName(/\S/);
      }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Spamval "website"
    // Wat:      Bekijk het verborgen veld "website" na het laden en tab met het
    //           toetsenbord van de bovenkant van de pagina tot aan de verzendknop.
    // Verwacht: Het veld staat buiten beeld, is leeg, en de focus landt er nooit op
    //           (wel op de echte velden eromheen).
    // ─────────────────────────────────────────────────────────────────────────
    test('spamval "website" is onzichtbaar, leeg en niet met Tab te bereiken', async ({ registratiePagina }) => {
      await expect(registratiePagina.spamval).not.toBeInViewport();
      await expect(registratiePagina.spamval).toHaveValue('');

      const bezocht = await registratiePagina.tabNaarVerzendKnop();
      expect(bezocht, 'Tab bereikt de echte velden').toEqual(expect.arrayContaining(['business', 'industry', 'name', 'email']));
      expect(bezocht, 'Tab landt op de spamval').not.toContain(SPAMVAL);
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST: Enter in een onvolledig formulier
    // Wat:      Vul alleen "business" in en druk op Enter in dat veld.
    // Verwacht: Enter probeert te versturen (de browser valideert en zet de focus op het
    //           eerstvolgende ongeldige veld, "industry"), maar er gaat niets naar de server.
    // ─────────────────────────────────────────────────────────────────────────
    test('Enter in een onvolledig formulier verstuurt niets', async ({ registratiePagina }) => {
      await registratiePagina.vulIn({ business: GELDIG_MINIMAAL.business });
      await registratiePagina.veld('business').press('Enter');
      await expect(registratiePagina.veld('industry')).toBeFocused();
      expect(verzonden).toEqual([]);
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TEST (2×): Focus na mislukte validatie
    // Wat:      Verstuur een leeg formulier, en een formulier waarin alleen "city" ontbreekt.
    // Verwacht: De focus staat op het eerste ongeldige veld ("business" resp. "city").
    // ─────────────────────────────────────────────────────────────────────────
    for (const [omschrijving, ingevuld, eersteOngeldig] of [
      ['leeg formulier', {}, 'business'],
      ['zonder "city"', (({ city, ...rest }) => rest)(GELDIG_MINIMAAL), 'city'],
    ] as const) {
      test(`na mislukte validatie (${omschrijving}) staat de focus op "${eersteOngeldig}"`, async ({ registratiePagina }) => {
        await registratiePagina.vulIn(ingevuld);
        await registratiePagina.verzendKnop.click();
        await expect(registratiePagina.veld(eersteOngeldig)).toBeFocused();
        await expect(registratiePagina.veld(eersteOngeldig)).toHaveAttribute('aria-invalid', 'true');
        expect(verzonden).toEqual([]);
      });
    }
  });
});
