import { test, expect } from '@playwright/test';

// 테스트 이름을 명확하게 변경
test('standard user login success', async ({ page }) => {
  await page.goto('https://www.saucedemo.com/');
  // 불필요한 click, dblclick, Enter, Tab 제거
  await page.locator('[data-test="username"]').fill('standard_user');
  await page.locator('[data-test="password"]').fill('secret_sauce');
  // Enter 대신 로그인 버튼 클릭으로 명시적 변경
  await page.locator('[data-test="login-button"]').click();
  // 로그인 후 이동한 URL 검증 추가
  await expect(page).toHaveURL(/inventory\.html/);
  await expect(page.locator('[data-test="item-4-title-link"]')).toBeVisible();
});

// 잠긴 계정 로그인 실패 및 에러 메시지 검증 테스트
test('locked out user login failure', async ({ page }) => {
  await page.goto('https://www.saucedemo.com/');
  await page.locator('[data-test="username"]').fill('locked_out_user');
  await page.locator('[data-test="password"]').fill('secret_sauce');
  await page.locator('[data-test="login-button"]').click();
  await expect(page.locator('[data-test="error"]')).toBeVisible();
  await expect(page.locator('[data-test="error"]')).toContainText('Sorry, this user has been locked out.');
});