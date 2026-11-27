// utils/taal/languagetool.ts
// Spelling- en grammaticacontrole via de gratis publieke LanguageTool-API.
// Limieten gratis API: 20 verzoeken/min, 75 KB/min, 20 KB per verzoek.
import { type APIRequestContext } from '@playwright/test';

const API = 'https://api.languagetool.org/v2/check';
const MAX_TEKENS_PER_VERZOEK = 15_000;
const MIN_PAUZE_MS = 3_100; // 20 verzoeken/min = 3 s; iets marge

export type TaalFout = {
  bericht: string;
  regel: string;
  categorie: string;
  fragment: string;
  context: string;
  suggesties: string[];
};

type LtMatch = {
  message: string;
  offset: number;
  length: number;
  replacements: { value: string }[];
  context: { text: string; offset: number; length: number };
  rule: { id: string; category: { id: string } };
};

let laatsteVerzoek = 0;

async function wachtOpBeurt(tekens: number) {
  // Houd rekening met zowel het aantal verzoeken als het volume per minuut.
  const pauze = Math.max(MIN_PAUZE_MS, (tekens / 75_000) * 60_000);
  const wacht = laatsteVerzoek + pauze - Date.now();
  if (wacht > 0) await new Promise((r) => setTimeout(r, wacht));
  laatsteVerzoek = Date.now();
}

function inBlokken(teksten: string[]): string[] {
  const blokken: string[] = [];
  let huidig = '';
  for (const t of teksten) {
    if (huidig && huidig.length + t.length + 2 > MAX_TEKENS_PER_VERZOEK) {
      blokken.push(huidig);
      huidig = '';
    }
    huidig += (huidig ? '\n\n' : '') + t;
  }
  if (huidig) blokken.push(huidig);
  return blokken;
}

/**
 * Haalt spelfouten weg die correct Italiaans zijn (gerechten, plaats- en eigennamen
 * op een Italiaanse restaurantsite). Kost één extra verzoek voor alle woorden samen.
 */
export async function zonderItaliaanseWoorden<T extends TaalFout>(request: APIRequestContext, fouten: T[]): Promise<T[]> {
  const woorden = [...new Set(fouten.filter((f) => f.categorie === 'TYPOS').map((f) => f.fragment))];
  if (!woorden.length) return fouten;
  const tekst = woorden.join('\n');
  const foutInItaliaans = new Set(
    (await controleerTekst(request, [tekst], 'it')).filter((f) => f.categorie === 'TYPOS').map((f) => f.fragment),
  );
  return fouten.filter((f) => f.categorie !== 'TYPOS' || foutInItaliaans.has(f.fragment));
}

export async function controleerTekst(
  request: APIRequestContext,
  teksten: string[],
  taalcode: string,
  opties: { negeerRegels?: string[]; negeerWoorden?: string[]; negeerContext?: string[] } = {},
): Promise<TaalFout[]> {
  const fouten: TaalFout[] = [];
  const negeerWoorden = new Set((opties.negeerWoorden ?? []).map((w) => w.toLowerCase()));

  for (const blok of inBlokken(teksten)) {
    await wachtOpBeurt(blok.length);
    const res = await request.post(API, {
      form: {
        text: blok,
        language: taalcode,
        ...(opties.negeerRegels?.length ? { disabledRules: opties.negeerRegels.join(',') } : {}),
      },
      timeout: 60_000,
    });
    if (!res.ok()) {
      throw new Error(`LanguageTool gaf status ${res.status()}: ${(await res.text()).slice(0, 200)}`);
    }
    const { matches } = (await res.json()) as { matches: LtMatch[] };
    for (const m of matches) {
      const fragment = blok.slice(m.offset, m.offset + m.length);
      if (negeerWoorden.has(fragment.toLowerCase())) continue;
      if (opties.negeerContext?.some((c) => m.context.text.includes(c))) continue;
      fouten.push({
        bericht: m.message,
        regel: m.rule.id,
        categorie: m.rule.category.id,
        fragment,
        context: m.context.text,
        suggesties: m.replacements.slice(0, 3).map((r) => r.value),
      });
    }
  }
  return fouten;
}
