import { test, expect } from '@playwright/test';
// 기존 내부 login 함수 제거 후 POM 클래스 사용
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CheckoutPage } from '../pages/CheckoutPage';

// BUG-03: 상품 목록 썸네일 이미지 중복 여부 검증 테스트
test('BUG-03: product images should be unique for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-03: problem_user에서 모든 상품 이미지가 동일하게 노출됨');

  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  await loginPage.goto();
  await loginPage.login('problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  await expect(inventoryPage.productImages).toHaveCount(6);
  const srcs = await inventoryPage.productImages.evaluateAll((els) =>
    els.map((el) => el.getAttribute('src')).filter((src): src is string => Boolean(src))
  );

  const uniqueSrcs = new Set(srcs);
  expect(uniqueSrcs.size).toBe(srcs.length);
});

// BUG-04: 장바구니 담기 및 제거 정상 동작 여부 검증 테스트
test('BUG-04: add and remove items from cart for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-04: problem_user에서 일부 상품 장바구니 담기 및 제거가 동작하지 않음');

  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  await loginPage.goto();
  await loginPage.login('problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  await inventoryPage.addBackpack();
  await expect(inventoryPage.cartBadge).toHaveText('1');

  await inventoryPage.removeBackpack();
  await expect(inventoryPage.cartBadge).toHaveCount(0);
});

// BUG-05: 상품 가격 낮은순 정렬 정상 동작 여부 검증 테스트
test('BUG-05: sort products by price low to high for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-05: problem_user에서 상품 정렬이 동작하지 않음');

  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  await loginPage.goto();
  await loginPage.login('problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  await inventoryPage.sortBy('lohi');

  const priceTexts = await inventoryPage.itemPrices.allTextContents();
  const prices = priceTexts.map((text) => parseFloat(text.replace('$', '')));
  const sortedPrices = [...prices].sort((a, b) => a - b);

  expect(prices).toEqual(sortedPrices);
});

// BUG-06: 상품 상세 페이지 이동 시 동일 상품 노출 여부 검증 테스트
test('BUG-06: product detail matches clicked item for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-06: problem_user에서 클릭한 상품과 다른 상품 상세 페이지로 이동함');

  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  await loginPage.goto();
  await loginPage.login('problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  const targetName = 'Sauce Labs Backpack';
  await inventoryPage.openItemByName(targetName);
  await expect(page).toHaveURL(/inventory-item\.html/);
  await expect(inventoryPage.detailItemName).toHaveText(targetName);
});

// BUG-07: 결제 화면 Last Name 입력값 정상 유지 여부 검증 테스트
test('BUG-07: last name input should work for problem_user', async ({ page }) => {
  test.fail(true, 'BUG-07: problem_user에서 Last Name 입력 시 First Name이 덮어씌워짐');

  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const checkoutPage = new CheckoutPage(page);
  await loginPage.goto();
  await loginPage.login('problem_user');
  await expect(page).toHaveURL(/inventory\.html/);

  await inventoryPage.addBackpack();
  await inventoryPage.openCart();
  await checkoutPage.startCheckout();
  await expect(page).toHaveURL(/checkout-step-one\.html/);

  await checkoutPage.firstNameInput.fill('GilDong');
  await checkoutPage.lastNameInput.fill('Hong');

  await expect(checkoutPage.firstNameInput).toHaveValue('GilDong');
  await expect(checkoutPage.lastNameInput).toHaveValue('Hong');
});

// BUG-08: performance_glitch_user 로그인 응답 시간 측정 및 기록
// 비결정적 지연으로 인한 CI 실패를 방지하기 위해 test.fail 대신 리포트 annotation으로 기록
test('BUG-08: measure login time for performance_glitch_user', async ({ page, browserName }) => {
  const loginPage = new LoginPage(page);
  const startTime = Date.now();
  await loginPage.goto();
  await loginPage.login('performance_glitch_user');
  await expect(page).toHaveURL(/inventory\.html/, { timeout: 15000 });
  const elapsedMs = Date.now() - startTime;

  test.info().annotations.push({
    type: elapsedMs >= 3000 ? 'BUG-08 지연 재현' : 'BUG-08 정상 응답',
    description: `${browserName} 로그인 소요 시간: ${elapsedMs}ms (기준: 3000ms)`,
  });
});