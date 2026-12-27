import { test, expect } from '@playwright/test';
// POM 클래스 import 추가
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CheckoutPage } from '../pages/CheckoutPage';

test.beforeEach(async ({ page }) => {
  // LoginPage 메서드로 로그인 공통화
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('standard_user');
  await expect(page).toHaveURL(/inventory\.html/);
});

// TC-07: 상품 장바구니 추가 후 정상 결제 완료 검증 테스트
test('TC-07: complete checkout successfully', async ({ page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutPage = new CheckoutPage(page);

  await inventoryPage.addBackpack();
  await inventoryPage.openCart();
  await expect(page).toHaveURL(/cart\.html/);

  await checkoutPage.startCheckout();
  await expect(page).toHaveURL(/checkout-step-one\.html/);

  await checkoutPage.fillInfo('GilDong', 'Hong', '12345');
  await checkoutPage.clickContinue();
  await expect(page).toHaveURL(/checkout-step-two\.html/);

  await checkoutPage.clickFinish();
  await expect(page).toHaveURL(/checkout-complete\.html/);
  await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
});

// TC-08: 결제 정보 입력 화면에서 필수값 누락 시 에러 메시지 검증 테스트
test('TC-08: checkout failure with missing required fields', async ({ page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutPage = new CheckoutPage(page);

  await inventoryPage.addBackpack();
  await inventoryPage.openCart();
  await checkoutPage.startCheckout();

  await checkoutPage.clickContinue();
  await expect(checkoutPage.errorBanner).toBeVisible();
  await expect(checkoutPage.errorBanner).toContainText('Error: First Name is required');

  await checkoutPage.firstNameInput.fill('GilDong');
  await checkoutPage.clickContinue();
  await expect(checkoutPage.errorBanner).toContainText('Error: Last Name is required');

  await checkoutPage.lastNameInput.fill('Hong');
  await checkoutPage.clickContinue();
  await expect(checkoutPage.errorBanner).toContainText('Error: Postal Code is required');
});

// TC-10: 빈 장바구니 상태에서 결제 진행 차단 검증 테스트
test('TC-10: block checkout with empty cart', async ({ page }) => {
  // 알려진 결함으로 실패를 기대하는 테스트
  test.fail(true, 'BUG-01: 빈 장바구니 상태에서 결제 단계로 진입함');

  const inventoryPage = new InventoryPage(page);
  const checkoutPage = new CheckoutPage(page);

  await inventoryPage.openCart();
  await expect(page).toHaveURL(/cart\.html/);

  await checkoutPage.startCheckout();
  await expect(page).toHaveURL(/cart\.html/);
});

// TC-11: 결제 정보 필수 입력값에 공백만 입력 시 진행 차단 검증 테스트
test('TC-11: block checkout with whitespace-only fields', async ({ page }) => {
  // 알려진 결함으로 실패를 기대하는 테스트
  test.fail(true, 'BUG-02: 공백만 입력해도 결제 다음 단계로 진입함');

  const inventoryPage = new InventoryPage(page);
  const checkoutPage = new CheckoutPage(page);

  await inventoryPage.addBackpack();
  await inventoryPage.openCart();
  await checkoutPage.startCheckout();
  await expect(page).toHaveURL(/checkout-step-one\.html/);

  await checkoutPage.fillInfo(' ', ' ', ' ');
  await checkoutPage.clickContinue();
  await expect(page).toHaveURL(/checkout-step-one\.html/);
});

// TC-11-1~3: 필드별 공백 입력 시 결제 진행 차단 검증 테스트
const whitespaceCases = [
  { id: 'TC-11-1', field: 'firstName', firstName: ' ', lastName: 'Hong', postalCode: '12345' },
  { id: 'TC-11-2', field: 'lastName', firstName: 'GilDong', lastName: ' ', postalCode: '12345' },
  { id: 'TC-11-3', field: 'postalCode', firstName: 'GilDong', lastName: 'Hong', postalCode: ' ' },
];

for (const data of whitespaceCases) {
  test(`${data.id}: block checkout with whitespace-only ${data.field}`, async ({ page }) => {
    test.fail(true, `BUG-02: ${data.field}에 공백만 입력해도 다음 단계로 진입함`);

    const inventoryPage = new InventoryPage(page);
    const checkoutPage = new CheckoutPage(page);

    await inventoryPage.addBackpack();
    await inventoryPage.openCart();
    await checkoutPage.startCheckout();
    await expect(page).toHaveURL(/checkout-step-one\.html/);

    await checkoutPage.fillInfo(data.firstName, data.lastName, data.postalCode);
    await checkoutPage.clickContinue();
    await expect(page).toHaveURL(/checkout-step-one\.html/);
  });
}