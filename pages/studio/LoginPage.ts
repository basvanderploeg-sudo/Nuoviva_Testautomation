// pages/studio/LoginPage.ts
import { type Page, type Locator } from '@playwright/test';

export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    // TODO: locators controleren tegen de echte inlogpagina van de studio
    this.email = page.getByLabel(/e-?mail/i);
    this.password = page.getByLabel(/password/i);
    this.submit = page.getByRole('button', { name: /login|accedi/i });
  }

  async goto() {
    await this.page.goto('/account');
  }

  async login(user: string, password: string) {
    await this.email.fill(user);
    await this.password.fill(password);
    await this.submit.click();
  }
}
