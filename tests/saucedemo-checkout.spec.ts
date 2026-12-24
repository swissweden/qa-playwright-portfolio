import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('https://www.saucedemo.com/');
  await page.locator('[data-test="username"]').fill('standard_user');
  await page.locator('[data-test="password"]').fill('secret_sauce');
  await page.locator('[data-test="login-button"]').click();
  await expect(page).toHaveURL(/inventory\.html/);
});

// TC-07: 상품 장바구니 추가 후 정상 결제 완료 검증 테스트
test('TC-07: complete checkout successfully', async ({ page }) => {
  await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
  await page.locator('[data-test="shopping-cart-link"]').click();
  await expect(page).toHaveURL(/cart\.html/);

  await page.locator('[data-test="checkout"]').click();
  await expect(page).toHaveURL(/checkout-step-one\.html/);

  await page.locator('[data-test="firstName"]').fill('GilDong');
  await page.locator('[data-test="lastName"]').fill('Hong');
  await page.locator('[data-test="postalCode"]').fill('12345');
  await page.locator('[data-test="continue"]').click();
  await expect(page).toHaveURL(/checkout-step-two\.html/);

  await page.locator('[data-test="finish"]').click();
  await expect(page).toHaveURL(/checkout-complete\.html/);
  await expect(page.locator('[data-test="complete-header"]')).toHaveText('Thank you for your order!');
});

// TC-08: 결제 정보 입력 화면에서 필수값 누락 시 에러 메시지 검증 테스트
test('TC-08: checkout failure with missing required fields', async ({ page }) => {
  await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
  await page.locator('[data-test="shopping-cart-link"]').click();
  await page.locator('[data-test="checkout"]').click();

  await page.locator('[data-test="continue"]').click();
  await expect(page.locator('[data-test="error"]')).toBeVisible();
  await expect(page.locator('[data-test="error"]')).toContainText('Error: First Name is required');

  await page.locator('[data-test="firstName"]').fill('GilDong');
  await page.locator('[data-test="continue"]').click();
  await expect(page.locator('[data-test="error"]')).toContainText('Error: Last Name is required');

  await page.locator('[data-test="lastName"]').fill('Hong');
  await page.locator('[data-test="continue"]').click();
  await expect(page.locator('[data-test="error"]')).toContainText('Error: Postal Code is required');
});

// TC-10: 빈 장바구니 상태에서 결제 진행 차단 검증 테스트
test('TC-10: block checkout with empty cart', async ({ page }) => {
  // 알려진 결함으로 실패를 기대하는 테스트
  test.fail(true, 'BUG-01: 빈 장바구니 상태에서 결제 단계로 진입함');

  await page.locator('[data-test="shopping-cart-link"]').click();
  await expect(page).toHaveURL(/cart\.html/);

  await page.locator('[data-test="checkout"]').click();
  await expect(page).toHaveURL(/cart\.html/);
});

// TC-11: 결제 정보 필수 입력값에 공백만 입력 시 진행 차단 검증 테스트
test('TC-11: block checkout with whitespace-only fields', async ({ page }) => {
  // 알려진 결함으로 실패를 기대하는 테스트
  test.fail(true, 'BUG-02: 공백만 입력해도 결제 다음 단계로 진입함');

  await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
  await page.locator('[data-test="shopping-cart-link"]').click();
  await page.locator('[data-test="checkout"]').click();
  await expect(page).toHaveURL(/checkout-step-one\.html/);

  await page.locator('[data-test="firstName"]').fill(' ');
  await page.locator('[data-test="lastName"]').fill(' ');
  await page.locator('[data-test="postalCode"]').fill(' ');
  await page.locator('[data-test="continue"]').click();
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

    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="shopping-cart-link"]').click();
    await page.locator('[data-test="checkout"]').click();
    await expect(page).toHaveURL(/checkout-step-one\.html/);

    await page.locator('[data-test="firstName"]').fill(data.firstName);
    await page.locator('[data-test="lastName"]').fill(data.lastName);
    await page.locator('[data-test="postalCode"]').fill(data.postalCode);
    await page.locator('[data-test="continue"]').click();
    await expect(page).toHaveURL(/checkout-step-one\.html/);
  });
}