// utils/formulier.ts
// Hulpfuncties voor HTML-formulieren.
import { type Locator } from '@playwright/test';

/** Namen van alle velden in een formulier die de browser nu als ongeldig ziet. */
export async function ongeldigeVelden(formulier: Locator): Promise<string[]> {
  return formulier.evaluate((form: HTMLFormElement) =>
    [...form.querySelectorAll<HTMLInputElement>('input, select, textarea')]
      .filter((el) => el.name && !el.checkValidity())
      .map((el) => el.name),
  );
}
