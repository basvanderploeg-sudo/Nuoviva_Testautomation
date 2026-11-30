// utils/testdata.ts
// Testwaarden voor formulieren.

/** Maakt een leesbare string van exact `lengte` tekens. */
export function tekstVanLengte(lengte: number, basis = 'Nuoviva testtekst àèéìòù '): string {
  return basis.repeat(Math.ceil(lengte / basis.length)).slice(0, lengte);
}

/** Maakt een string van exact `lengte` cijfers. */
export function cijfersVanLengte(lengte: number): string {
  return '1234567890'.repeat(Math.ceil(lengte / 10)).slice(0, lengte);
}

/** Verplichte velden van het registratieformulier (attribuut `name`). */
export const VERPLICHT_REGISTRATIE = ['business', 'industry', 'street', 'postal_code', 'city', 'name', 'email'] as const;

/** Geldige minimale invulling: alleen de verplichte velden. */
export const GELDIG_MINIMAAL: Record<string, string> = {
  business: 'Trattoria Playwright',
  industry: 'restaurant',
  street: 'Via Roma 1',
  postal_code: '55100',
  city: 'Lucca',
  name: 'Mario Rossi',
  email: 'test@example.com',
};

/** Geldige invulling van het contactformulier op de homepage ("Or leave us a message"). */
export const CONTACT_GELDIG: Record<string, string> = {
  name: 'Mario Rossi',
  business: 'Trattoria Playwright',
  email: 'test@example.com',
  phone: '+39 0583 123456',
  message: 'Dit is een geautomatiseerde test, geen echt bericht.',
};

export const ONGELDIGE_EMAILS = [
  'geen-apenstaartje',
  'naam@',
  '@nuoviva.it',
  'twee@@nuoviva.it',
  'met spatie@nuoviva.it',
  'naam@nuoviva..it',
];

/** Code-achtige invoer die nooit uitgevoerd of als HTML geïnterpreteerd mag worden. */
export const CODE_INVOER = [
  '<script>window.__xss = 1</script>',
  '"><img src=x onerror="window.__xss=1">',
  '<svg onload="window.__xss=1">',
  'javascript:window.__xss=1',
  "'; DROP TABLE users; --",
  '{{7*7}} ${7*7} <%= 7*7 %>',
];

/** Tekst met diakrieten en bijzondere tekens uit IT/DE/FR/NL/ES e.d. */
export const DIAKRIETEN = "Caffè Città d'Àrte – Müller & Söhne Straße · Ñandú Çà œ ø å ł ś ž «È» „Ü“";
