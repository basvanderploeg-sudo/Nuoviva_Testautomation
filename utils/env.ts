// utils/env.ts
import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Omgevingsvariabele ${name} ontbreekt. Vul hem in in .env (zie .env.example).`);
  }
  return value;
}

// Getters: credentials worden pas gecontroleerd als ze echt gebruikt worden,
// zodat marketingtests ook zonder studio-account draaien.
export const env = {
  marketingUrl: process.env.MARKETING_URL ?? 'https://test.nuoviva.it',
  studioUrl: process.env.STUDIO_URL ?? 'https://studio-test.nuoviva.it',
  /** Zet op 1 om de registratie te mogen versturen naar de productie-studio. */
  allowProdSubmit: process.env.ALLOW_PROD_SUBMIT === '1',
  /** Ontvanger voor de handmatige registratietest (alleen in .env, nooit in de code). */
  get signupEmail() { return required('SIGNUP_EMAIL'); },
  get testUser() { return required('TEST_USER'); },
  get testPassword() { return required('TEST_PASSWORD'); },
};
