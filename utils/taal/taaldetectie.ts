// utils/taal/taaldetectie.ts
// Eenvoudige, lokale taalherkenning op basis van veelvoorkomende woorden.
// Bedoeld om onvertaalde tekstblokken te vinden (bijv. Engelse zin op de Duitse pagina).
import { type Taal } from '../paden';

const STOPWOORDEN: Record<Taal, string[]> = {
  it: ['il', 'lo', 'la', 'gli', 'le', 'di', 'che', 'è', 'per', 'con', 'non', 'una', 'del', 'della', 'sono',
       'nel', 'al', 'dei', 'alla', 'anche', 'più', 'come', 'tuo', 'tua', 'tuoi', 'questo', 'ti', 'ci', 'si'],
  en: ['the', 'and', 'of', 'to', 'is', 'you', 'your', 'for', 'with', 'are', 'we', 'it', 'that', 'on', 'our',
       'an', 'not', 'this', 'be', 'from', 'will', 'can', 'do', 'have', 'what'],
  de: ['der', 'die', 'das', 'und', 'ist', 'mit', 'sie', 'für', 'ein', 'eine', 'nicht', 'wir', 'zu', 'auf',
       'den', 'dem', 'ihre', 'ihr', 'auch', 'von', 'sich', 'es', 'wird', 'oder', 'wie', 'was'],
};

export function scoreTaal(tekst: string): Record<Taal, number> {
  const woorden = tekst.toLowerCase().match(/[\p{L}']+/gu) ?? [];
  const score = { it: 0, en: 0, de: 0 } as Record<Taal, number>;
  for (const w of woorden) {
    for (const taal of Object.keys(STOPWOORDEN) as Taal[]) {
      if (STOPWOORDEN[taal].includes(w)) score[taal]++;
    }
  }
  return score;
}

/**
 * Geeft de afwijkende taal terug als een blok duidelijk in een andere taal is
 * geschreven dan verwacht, anders null. Korte blokken (< 8 woorden) worden
 * overgeslagen: daar zitten vaak namen of gerechten in.
 */
export function afwijkendeTaal(tekst: string, verwacht: Taal): Taal | null {
  const aantalWoorden = (tekst.match(/[\p{L}']+/gu) ?? []).length;
  if (aantalWoorden < 8) return null;
  const score = scoreTaal(tekst);
  const [top] = (Object.entries(score) as [Taal, number][]).sort((a, b) => b[1] - a[1]);
  if (top[0] !== verwacht && top[1] >= 3 && top[1] >= 2 * score[verwacht]) return top[0];
  return null;
}
