// utils/taal/uitzonderingen.ts
// Meldingen van LanguageTool die we bewust negeren. Vul aan als een melding terecht genegeerd moet worden,
// maar wees zuinig: elke uitzondering is een plek waar een echte fout ongemerkt kan blijven.

/** Woorden (hoofdletterongevoelig) die nooit als spelfout gelden: merk-, plaats- en gerechtnamen. */
export const NEGEER_WOORDEN = [
  // Merken en platforms
  'Nuoviva', 'WhatsApp', 'Instagram', 'Facebook', 'Google', 'Maps', 'Website', 'Home',
  // Plaatsen en de voorbeeldtrattoria
  'Glicine', 'Lucca', 'Lucchesia', 'lucchesi', 'lucchesische', 'Garfagnana', 'Fosso', 'Imprunetana',
  // Regionale gerechten (staan niet in de woordenboeken)
  'tordelli', 'buccellato', 'peposo',
  // Italiaanse termen
  'trattoria', 'trattorias', 'agriturismo', 'agriturismi', 'partita', 'IVA', 'vegano',
  // Afkortingen
  'B&Bs', 'Bs',
];

/** Meldingen waarvan de context een van deze teksten bevat, worden genegeerd. */
export const NEGEER_CONTEXT = [
  'Afspraak is afspraak',            // bewust Nederlands gezegde
  'Klassisch, Modern und Kreativ',   // namen van de drie stijlen
];

export const NEGEER_REGELS = [
  'WHITESPACE_RULE',           // dubbele spaties door samengevoegde HTML-blokken
  'UPPERCASE_SENTENCE_START',  // menu-items en knoppen beginnen niet altijd met een hoofdletter
  'PUNCTUATION_PARAGRAPH_END', // koppen en knoppen eindigen zonder punt
  'OXFORD_SPELLING_Z_NOT_S',   // -ise is correct Brits Engels
];

// ─── Bewust onvertaald (test "geen onvertaalde blokken") ─────────────────────
// De gerechten op de menukaart van de voorbeeldsites blijven bewust Italiaans.

/** Delen van de pagina die niet op taal gecontroleerd worden (CSS-selector). */
export const ONVERTAALD_OVERSLAAN = [
  'li[data-diets]', // gerechten op de menukaart (naam, omschrijving, dieet)
].join(', ');

/** Losse tekstblokken die bewust Italiaans zijn (begin van de tekst). */
export const ONVERTAALD_TEKSTEN = [
  'Tordelli lucchesi al ragù', // gerechten in de introtekst op de homepage van de voorbeeldsite
];
