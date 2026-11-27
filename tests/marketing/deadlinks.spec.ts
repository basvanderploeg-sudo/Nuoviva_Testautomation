// ═════════════════════════════════════════════════════════════════════════════
// DEADLINKS – hele marketingsite incl. voorbeeldsites
// Draait in elke taal (marketing-it / -en / -de); elk project doorzoekt de
// pagina's in zijn eigen taal. Apart te draaien met: npm run test:deadlinks
//
// Hoe lees je het resultaat?
// In het HTML-rapport (npm run report) is elke bezochte pagina een eigen stap
// ("Pagina /en/"), met daaronder één controle per link. Een kapotte link maakt
// de test rood, maar de test gaat door (expect.soft), zodat je ALLE kapotte
// links in één run ziet in plaats van alleen de eerste.
//
// Het technische werk (links verzamelen, status opvragen) zit in utils/linkchecker.ts.
// ═════════════════════════════════════════════════════════════════════════════
import { test, expect } from '../../fixtures';
import { paden, STIJLEN, DEMO_SUBPAGINAS, taalVanPad } from '../../utils/paden';
import { verzamelLinks } from '../../utils/linkchecker';

// Sociale netwerken blokkeren bots vaak met 400/403/429/999; dat is geen dode link.
const BOT_BLOKKADE = [400, 403, 429, 999];
const GELDIGE_MAILTO = /^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}/i;

// ─────────────────────────────────────────────────────────────────────────────
// TEST: Geen dode links
// Wat:      Begin op de homepage en de drie voorbeeldsites en volg elke interne
//           link in dezelfde taal. Controleer op elke pagina alle links,
//           afbeeldingen, iframes, scripts en stylesheets, intern én extern.
// Verwacht: - elke bezochte pagina laadt zonder fout
//           - elke pagina heeft de juiste <html lang> bij haar pad
//           - elke link/bron geeft status < 400 (geen 404, 500, netwerkfout)
//           - elk #anker verwijst naar een bestaand element op de pagina
//           - elke mailto:-link is een geldig e-mailadres
//           - minstens homepage, registratie en alle 15 voorbeeldpagina's zijn doorzocht
//           Externe 400/403/429 (bot-blokkade) worden als waarschuwing gemeld, niet als fout.
// Rapport:  Bijlage "gecontroleerde-links.json" bevat alle pagina's en statussen.
// ─────────────────────────────────────────────────────────────────────────────
test('geen dode links', async ({ page, linkChecker, lang }) => {
  test.setTimeout(10 * 60_000);

  // Startpunten: de homepage én de drie voorbeeldsites. Die laatste staan pas in de
  // pagina als je op de knop klikt (iframe), dus vanaf de homepage vind je ze niet.
  const teBezoeken = [paden.home(lang), ...STIJLEN.map((stijl) => paden.demo(stijl, lang))];
  const bezocht = new Set<string>();
  const waarschuwingen = new Map<string, string>(); // url → melding (één per url)

  while (teBezoeken.length) {
    const pad = teBezoeken.shift()!;
    if (bezocht.has(pad)) continue;
    bezocht.add(pad);

    await test.step(`Pagina ${pad}`, async () => {
      // 1. Pagina openen: laadt hij, en in de juiste taal?
      const antwoord = await page.goto(pad);
      expect.soft(antwoord?.status(), `pagina ${pad} laadt`).toBeLessThan(400);
      await expect.soft(page.locator('html'), `pagina ${pad} heeft de juiste taal`).toHaveAttribute('lang', taalVanPad(pad));

      // 2. Alle links op de pagina verzamelen en hun status opvragen.
      const links = await verzamelLinks(page);
      expect.soft(links.length, `pagina ${pad} bevat links`).toBeGreaterThan(0);
      await linkChecker.controleer(links);

      // 3. Elke link beoordelen.
      for (const link of links) {
        const melding = `${pad} → <${link.tag}> ${link.href}`;

        if (link.soort === 'mailto') {
          expect.soft(link.url, melding).toMatch(GELDIGE_MAILTO);
          continue;
        }

        if (link.soort === 'anker') {
          const id = decodeURIComponent(new URL(link.url).hash.slice(1));
          if (id) await expect.soft(page.locator(`[id="${id}"], [name="${id}"]`), `${melding} bestaat`).not.toHaveCount(0);
          continue;
        }

        const status = linkChecker.status(link.url);
        const botBlokkade = link.soort === 'extern' && typeof status === 'number' && BOT_BLOKKADE.includes(status);
        if (botBlokkade) {
          if (!waarschuwingen.has(link.url)) waarschuwingen.set(link.url, `${link.href} → ${status} (bot-blokkade, handmatig controleren; o.a. op ${pad})`);
        } else {
          expect.soft(status, melding).toBeLessThan(400);
        }

        // 4. Interne pagina in dezelfde taal? Die later ook bezoeken.
        //    (Pagina's in andere talen doorzoekt het project van die taal.)
        const doelPad = new URL(link.url).pathname;
        if (link.soort === 'intern' && link.isPagina && status === 200 && taalVanPad(doelPad) === lang) {
          teBezoeken.push(doelPad);
        }
      }
    });
  }

  // Rapport en eindcontrole: heeft de crawler alles gevonden?
  await test.info().attach('gecontroleerde-links.json', {
    body: JSON.stringify({ paginas: [...bezocht], links: linkChecker.alsObject(), waarschuwingen: [...waarschuwingen.values()] }, null, 2),
    contentType: 'application/json',
  });
  for (const w of waarschuwingen.values()) test.info().annotations.push({ type: 'waarschuwing', description: w });
  test.info().annotations.push({ type: 'samenvatting', description: `${bezocht.size} pagina's doorzocht, ${linkChecker.aantal} unieke links gecontroleerd` });

  expect(bezocht.size, 'homepage + registratie + alle voorbeeldpagina\'s doorzocht')
    .toBeGreaterThanOrEqual(2 + STIJLEN.length * DEMO_SUBPAGINAS.length);
});
