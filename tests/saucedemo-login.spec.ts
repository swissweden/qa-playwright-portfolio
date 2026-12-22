import { test, expect } from '@playwright/test';

// 테스트 이름을 명확하게 변경
test('standard user login success', async ({ page }) => {
  await page.goto('https://www.saucedemo.com/');
  // 불필요한 click, dblclick, Enter, Tab 제거 후 입력만 남김
  await page.locator('[data-test="username"]').fill('standard_user');
  await page.locator('[data-test="password"]').fill('secret_sauce');
  // Enter 대신 로그인 버튼 클릭으로 명시적 변경
  await page.locator('[data-test="login-button"]').click();
  // 로그인 후 이동한 URL 검증 추가
  await expect(page).toHaveURL(/inventory\.html/);
  await expect(page.locator('[data-test="item-4-title-link"]')).toBeVisible();
});

// 잠긴 계정(locked_out_user) 로그인 실패 및 에러 메시지 검증 테스트 추가
test('locked out user login failure', async ({ page }) => {
  await page.goto('https://www.saucedemo.com/');
  await page.locator('[data-test="username"]').fill('locked_out_user');
  await page.locator('[data-test="password"]').fill('secret_sauce');
  await page.locator('[data-test="login-button"]').click();
  await expect(page.locator('[data-test="error"]')).toBeVisible();
  await expect(page.locator('[data-test="error"]')).toContainText('Sorry, this user has been locked out.');
});

// TC-03: 아이디 및 비밀번호 미입력 시 에러 메시지 검증 테스트 추가
test('TC-03: login failure with empty credentials', async ({ page }) => {
  await page.goto('https://www.saucedemo.com/');
  await page.locator('[data-test="login-button"]').click();
  await expect(page.locator('[data-test="error"]')).toBeVisible();
  await expect(page.locator('[data-test="error"]')).toContainText('Username is required');

  await page.locator('[data-test="username"]').fill('standard_user');
  await page.locator('[data-test="login-button"]').click();
  await expect(page.locator('[data-test="error"]')).toBeVisible();
  await expect(page.locator('[data-test="error"]')).toContainText('Password is required');
});

// TC-09: 비로그인 상태에서 /inventory.html 직접 접근 차단 검증 테스트 추가
test('TC-09: block direct access to inventory page without login', async ({ page }) => {
  await page.goto('https://www.saucedemo.com/inventory.html');
  await expect(page).toHaveURL('https://www.saucedemo.com/');
  await expect(page.locator('[data-test="error"]')).toBeVisible();
  await expect(page.locator('[data-test="error"]')).toContainText("You can only access '/inventory.html' when you are logged in.");
});