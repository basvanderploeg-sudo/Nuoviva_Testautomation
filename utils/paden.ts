// utils/paden.ts
// Alle URL-paden van de marketingsite per taal op één plek.

export const TALEN = ['it', 'en', 'de'] as const;
export type Taal = (typeof TALEN)[number];

export const STIJLEN = ['classic', 'modern', 'creative'] as const;
export type Stijl = (typeof STIJLEN)[number];

/** Subpagina's van de voorbeeldsites ('' = homepage van de voorbeeldsite). */
export const DEMO_SUBPAGINAS = ['', 'menu', 'chi-siamo', 'galleria', 'contatti'] as const;

const HOME: Record<Taal, string> = { it: '/', en: '/en/', de: '/de/' };
const REGISTRATIE: Record<Taal, string> = { it: '/registrati/', en: '/en/sign-up/', de: '/de/anmelden/' };

function alsTaal(lang: string): Taal {
  if (!(TALEN as readonly string[]).includes(lang)) throw new Error(`Onbekende taal: ${lang}`);
  return lang as Taal;
}

export const paden = {
  home: (lang: string) => HOME[alsTaal(lang)],
  registratie: (lang: string) => REGISTRATIE[alsTaal(lang)],
  /** Er is (bewust?) maar één privacypagina, in het Italiaans. */
  privacy: '/privacy/',
  /** Href zoals de voorbeeldsite zelf linkt: /demo/classic/, /demo/classic/en, /demo/classic/en/menu */
  demo: (stijl: Stijl, lang: string, subpagina = '') => {
    const it = alsTaal(lang) === 'it';
    const basis = it ? `/demo/${stijl}` : `/demo/${stijl}/${lang}`;
    if (subpagina) return `${basis}/${subpagina}`;
    return it ? `${basis}/` : basis;
  },
  /** Regex voor het pad van een voorbeeldpagina; trailing slash is optioneel. */
  demoRegex: (stijl: Stijl, lang: string, subpagina = '') => {
    const basis = alsTaal(lang) === 'it' ? `/demo/${stijl}` : `/demo/${stijl}/${lang}`;
    return new RegExp(`^${basis}${subpagina ? `/${subpagina}` : ''}/?$`);
  },
};

/** Taal van een pad: /en/…, /de/…, /demo/classic/en/… → 'en'/'de'; al het andere → 'it'. */
export function taalVanPad(pad: string): string {
  return pad.match(/^\/(?:demo\/[^/]+\/)?(en|de)(\/|$)/)?.[1] ?? 'it';
}

/** Alle pagina's met tekst in één taal: homepage, registratie en alle voorbeeldpagina's. */
export function tekstPaginas(lang: string): string[] {
  return [
    paden.home(lang),
    paden.registratie(lang),
    ...STIJLEN.flatMap((stijl) => DEMO_SUBPAGINAS.map((sub) => paden.demo(stijl, lang, sub))),
  ];
}

/** Taalcodes zoals LanguageTool ze verwacht. */
export const LANGUAGETOOL_CODE: Record<Taal, string> = { it: 'it', en: 'en-GB', de: 'de-DE' };
