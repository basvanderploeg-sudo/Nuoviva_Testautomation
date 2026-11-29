// ═════════════════════════════════════════════════════════════════════════════
// TEKSTEN – taalcontrole marketingsite + voorbeeldsites
// Draait in elke taal (marketing-it / -en / -de) en controleert per taal:
//   - de homepage
//   - het registratieformulier
//   - alle pagina's van de 3 voorbeeldsites (de "gegenereerde" teksten)
// Het technische werk zit in utils/taal/ (tekst ophalen, taal herkennen, LanguageTool).
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { LANGUAGETOOL_CODE, tekstPaginas, type Taal } from '../../utils/paden';
import { tekstBlokken } from '../../utils/taal/tekstblokken';
import { afwijkendeTaal } from '../../utils/taal/taaldetectie';
import { controleerTekst, zonderItaliaanseWoorden, type TaalFout } from '../../utils/taal/languagetool';
import {
  NEGEER_CONTEXT, NEGEER_REGELS, NEGEER_WOORDEN, ONVERTAALD_OVERSLAAN, ONVERTAALD_TEKSTEN,
} from '../../utils/taal/uitzonderingen';

test.describe('Teksten', () => {
  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Geen onvertaalde tekst (draait bij elke run mee, lokaal, geen API)
  // Wat:      Lees alle tekstblokken van elke pagina en herken de taal ervan.
  // Verwacht: <html lang> klopt, en er staat geen blok van 8+ woorden in een
  //           andere taal (bijv. Italiaanse zin op de Engelse pagina).
  //           Bewust Italiaans (menugerechten) wordt overgeslagen, zie
  //           ONVERTAALD_* in utils/taal/uitzonderingen.ts.
  // ───────────────────────────────────────────────────────────────────────────
  test('pagina\'s zijn in de juiste taal (geen onvertaalde blokken)', async ({ page, lang }) => {
    test.setTimeout(3 * 60_000);
    const afwijkend: string[] = [];
    for (const pad of tekstPaginas(lang)) {
      await page.goto(pad);
      await expect(page.locator('html'), pad).toHaveAttribute('lang', lang);
      for (const blok of await tekstBlokken(page, { overslaan: ONVERTAALD_OVERSLAAN })) {
        if (ONVERTAALD_TEKSTEN.some((t) => blok.startsWith(t))) continue;
        const andere = afwijkendeTaal(blok, lang as Taal);
        if (andere) afwijkend.push(`${pad} [${andere}] ${blok.slice(0, 120)}`);
      }
    }
    expect(afwijkend, 'tekstblokken in een andere taal').toEqual([]);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST: Spelling en grammatica via LanguageTool (HANDMATIG: npm run test:taal)
  // Wat:      Stuur alle tekst naar de gratis LanguageTool-API (rustig, i.v.m.
  //           de limiet van 20 verzoeken per minuut). Tekst die op meerdere
  //           pagina's staat (menu, footer) wordt maar één keer gecontroleerd.
  // Verwacht: Geen spel- of grammaticafouten. Genegeerd worden:
  //           - Italiaanse gerechten/namen op EN/DE-pagina's (automatisch)
  //           - alles in utils/taal/uitzonderingen.ts
  // Rapport:  Alle meldingen staan in de bijlage "taalrapport-<taal>.txt".
  // ───────────────────────────────────────────────────────────────────────────
  test('spelling en grammatica (LanguageTool)', { tag: '@taal' }, async ({ page, request, lang }) => {
    test.setTimeout(10 * 60_000);
    const alGecontroleerd = new Set<string>(); // menu/footer e.d. maar één keer controleren
    let fouten: (TaalFout & { pad: string })[] = [];

    for (const pad of tekstPaginas(lang)) {
      await page.goto(pad);
      const nieuw = (await tekstBlokken(page)).filter((b) => b.length > 3 && !alGecontroleerd.has(b));
      nieuw.forEach((b) => alGecontroleerd.add(b));
      if (!nieuw.length) continue;
      const gevonden = await controleerTekst(request, nieuw, LANGUAGETOOL_CODE[lang as Taal], {
        negeerRegels: NEGEER_REGELS,
        negeerWoorden: NEGEER_WOORDEN,
        negeerContext: NEGEER_CONTEXT,
      });
      fouten.push(...gevonden.map((f) => ({ ...f, pad })));
    }

    // Italiaanse gerechten en namen op de EN/DE-pagina's zijn geen spelfouten.
    if (lang !== 'it') fouten = await zonderItaliaanseWoorden(request, fouten);

    const rapport = fouten.map((f) =>
      `${f.pad} · "${f.fragment}" · ${f.bericht}` +
      (f.suggesties.length ? ` → ${f.suggesties.join(' / ')}` : '') + ` · [${f.regel}] · …${f.context}…`,
    );
    for (const melding of rapport) expect.soft(melding).toBe('');

    await test.info().attach(`taalrapport-${lang}.txt`, {
      body: rapport.length ? rapport.join('\n') : 'Geen bevindingen.',
      contentType: 'text/plain',
    });
  });
});
