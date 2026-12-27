import { Page } from '@playwright/test';

// 로그인 화면 요소와 동작 관리 클래스
export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('https://www.saucedemo.com/');
  }

  async login(username: string, password = 'secret_sauce') {
    await this.page.locator('[data-test="username"]').fill(username);
    await this.page.locator('[data-test="password"]').fill(password);
    await this.page.locator('[data-test="login-button"]').click();
  }
}