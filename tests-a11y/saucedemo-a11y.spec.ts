import { test, expect } from './helpers/axeFixture';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CheckoutPage } from '../pages/CheckoutPage';

test('A11Y-01: 로그인 화면 접근성 검사', async ({ page, scanA11y }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await expect(page.locator('[data-test="login-button"]')).toBeVisible();

  await scanA11y();
});

test('A11Y-02: 상품 목록 화면 접근성 검사', async ({ page, scanA11y }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  await loginPage.goto();
  await loginPage.login('standard_user');
  await expect(page).toHaveURL(/inventory\.html/);
  await expect(inventoryPage.productImages).toHaveCount(6);

  await scanA11y();
});

test('A11Y-03: 장바구니 화면 접근성 검사', async ({ page, scanA11y }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  await loginPage.goto();
  await loginPage.login('standard_user');
  await inventoryPage.addBackpack();
  await inventoryPage.openCart();
  await expect(page).toHaveURL(/cart\.html/);
  await expect(inventoryPage.cartBadge).toHaveText('1');

  await scanA11y();
});

test('A11Y-04: 결제 정보 입력 화면 접근성 검사', async ({ page, scanA11y }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const checkoutPage = new CheckoutPage(page);
  await loginPage.goto();
  await loginPage.login('standard_user');
  await inventoryPage.addBackpack();
  await inventoryPage.openCart();
  await checkoutPage.startCheckout();
  await expect(page).toHaveURL(/checkout-step-one\.html/);
  await expect(checkoutPage.firstNameInput).toBeVisible();

  await scanA11y();
});

test('A11Y-05: 로그인 에러 화면 접근성 검사', async ({ page, scanA11y }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  // 잘못된 비밀번호로 제출해 에러 배너가 노출된 상태를 검사
  await loginPage.login('standard_user', 'wrong_password');
  await expect(page.locator('[data-test="error"]')).toBeVisible();
  await expect(page.locator('[data-test="error"]')).toContainText('Username and password do not match');

  await scanA11y();
});

test('A11Y-06: 결제 정보 입력 에러 화면 접근성 검사', async ({ page, scanA11y }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const checkoutPage = new CheckoutPage(page);
  await loginPage.goto();
  await loginPage.login('standard_user');
  await inventoryPage.addBackpack();
  await inventoryPage.openCart();
  await checkoutPage.startCheckout();
  await expect(page).toHaveURL(/checkout-step-one\.html/);
  // 빈 폼으로 Continue를 눌러 에러 배너가 노출된 상태를 검사
  await checkoutPage.clickContinue();
  await expect(checkoutPage.errorBanner).toBeVisible();
  await expect(checkoutPage.errorBanner).toContainText('Error: First Name is required');

  await scanA11y();
});
