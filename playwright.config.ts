import { defineConfig, devices } from '@playwright/test';
import { env } from './utils/env';

// Tests met deze tags draaien alleen als je ze expliciet aanzet met OPT_IN=1
// (zie de npm-scripts test:registratie en test:taal):
//   @submit → verstuurt echt een registratie
//   @taal   → stuurt teksten naar de publieke LanguageTool-API (traag door rate limit)
const OPT_IN_TAGS = /@submit|@taal/;

// Eén project per taal van de marketingsite.
const marketingTalen = [
  { lang: 'it', locale: 'it-IT' },
  { lang: 'en', locale: 'en-GB' },
  { lang: 'de', locale: 'de-DE' },
];

export default defineConfig<{ lang: string }>({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Maximaal 2 tests tegelijk: alle taalprojecten raken dezelfde server, en bij te veel
  // verzoeken tegelijk blokkeert test.nuoviva.it tijdelijk. Overschrijfbaar met WORKERS=…
  workers: process.env.CI ? 1 : Number(process.env.WORKERS ?? 2),
  reporter: 'html',
  grepInvert: process.env.OPT_IN ? undefined : OPT_IN_TAGS,

  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'it-IT',
    timezoneId: 'Europe/Rome',
    viewport: { width: 1700, height: 900 },
  },

  projects: [
    // Marketingsite: marketing-it, marketing-en, marketing-de
    ...marketingTalen.map(({ lang, locale }) => ({
      name: `marketing-${lang}`,
      testDir: './tests/marketing',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome' as const,
        viewport: { width: 1700, height: 900 },
        baseURL: env.marketingUrl,
        lang,
        locale,
      },
    })),

    // Studio: eerst inloggen, daarna draaien alle studiotests met die sessie
    {
      name: 'studio-setup',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Chrome'], channel: 'chrome', baseURL: env.studioUrl },
    },
    {
      name: 'studio',
      testDir: './tests/studio',
      dependencies: ['studio-setup'],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        baseURL: env.studioUrl,
        storageState: 'playwright/.auth/studio.json',
      },
    },
  ],
});
