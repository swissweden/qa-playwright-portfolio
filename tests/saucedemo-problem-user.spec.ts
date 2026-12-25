import { test, expect } from '@playwright/test';

async function login(page: import('@playwright/test').Page, username: string) {
  await page.goto('https://www.saucedemo.com/');
  await page.locator('[data-test="username"]').fill(username);
  await page.locator('[data-test="password"]').fill('secret_sauce');
  await page.locator('[data-test="login-button"]').click();
}

// BUG-03: 상품 목록 썸네일 이미지 중복 여부 검증 테스트
test('BUG-03: product images should be unique for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-03: problem_user에서 모든 상품 이미지가 동일하게 노출됨');

  await login(page, 'problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  const images = page.locator('.inventory_item_img img');
  await expect(images).toHaveCount(6);
  const srcs = await images.evaluateAll((els) =>
    els.map((el) => el.getAttribute('src')).filter((src): src is string => Boolean(src))
  );

  const uniqueSrcs = new Set(srcs);
  expect(uniqueSrcs.size).toBe(srcs.length);
});

// BUG-04: 장바구니 담기 및 제거 정상 동작 여부 검증 테스트
test('BUG-04: add and remove items from cart for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-04: problem_user에서 일부 상품 장바구니 담기 및 제거가 동작하지 않음');

  await login(page, 'problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
  await expect(page.locator('[data-test="shopping-cart-badge"]')).toHaveText('1');

  await page.locator('[data-test="remove-sauce-labs-backpack"]').click();
  await expect(page.locator('[data-test="shopping-cart-badge"]')).toHaveCount(0);
});

// BUG-05: 상품 가격 낮은순 정렬 정상 동작 여부 검증 테스트
test('BUG-05: sort products by price low to high for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-05: problem_user에서 상품 정렬이 동작하지 않음');

  await login(page, 'problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  await page.locator('[data-test="product-sort-container"]').selectOption('lohi');

  const priceTexts = await page.locator('[data-test="inventory-item-price"]').allTextContents();
  const prices = priceTexts.map((text) => parseFloat(text.replace('$', '')));
  const sortedPrices = [...prices].sort((a, b) => a - b);

  expect(prices).toEqual(sortedPrices);
});

// BUG-06: 상품 상세 페이지 이동 시 동일 상품 노출 여부 검증 테스트
test('BUG-06: product detail matches clicked item for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-06: problem_user에서 클릭한 상품과 다른 상품 상세 페이지로 이동함');

  await login(page, 'problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  const targetName = 'Sauce Labs Backpack';
  await page.getByText(targetName, { exact: true }).click();
  await expect(page).toHaveURL(/inventory-item\.html/);
  await expect(page.locator('[data-test="inventory-item-name"]')).toHaveText(targetName);
});

// BUG-07: 결제 화면 Last Name 입력값 정상 유지 여부 검증 테스트
test('BUG-07: last name input should work for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-07: problem_user에서 Last Name 입력 시 First Name이 덮어씌워짐');

  await login(page, 'problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
  await page.locator('[data-test="shopping-cart-link"]').click();
  await page.locator('[data-test="checkout"]').click();
  await expect(page).toHaveURL(/checkout-step-one\.html/);

  await page.locator('[data-test="firstName"]').fill('GilDong');
  await page.locator('[data-test="lastName"]').fill('Hong');

  await expect(page.locator('[data-test="firstName"]')).toHaveValue('GilDong');
  await expect(page.locator('[data-test="lastName"]')).toHaveValue('Hong');
});

// BUG-08: performance_glitch_user 로그인 응답 시간 3초 이내 여부 검증 테스트
// WebKit에서 3초 이내에 통과하므로 browserName 조건으로 test.fail 적용 범위 조정
test('BUG-08: login should complete within 3 seconds for performance_glitch_user', async ({ page, browserName }) => {
  test.fail(browserName !== 'webkit', 'BUG-08: performance_glitch_user 로그인 시 약 5초 이상 지연됨');

  const startTime = Date.now();
  await login(page, 'performance_glitch_user');
  await expect(page).toHaveURL(/inventory\.html/, { timeout: 15000 });
  const elapsedMs = Date.now() - startTime;

  expect(elapsedMs).toBeLessThan(3000);
});