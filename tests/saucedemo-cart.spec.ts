import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('https://www.saucedemo.com/');
  await page.locator('[data-test="username"]').fill('standard_user');
  await page.locator('[data-test="password"]').fill('secret_sauce');
  await page.locator('[data-test="login-button"]').click();
  await expect(page).toHaveURL(/inventory\.html/);
});

// TC-04: 가격 낮은순(Price low to high) 정렬 결과 검증 테스트 추가
test('TC-04: sort products by price low to high', async ({ page }) => {
  await page.locator('[data-test="product-sort-container"]').selectOption('lohi');

  const priceTexts = await page.locator('[data-test="inventory-item-price"]').allTextContents();
  const prices = priceTexts.map((text) => parseFloat(text.replace('$', '')));
  const sortedPrices = [...prices].sort((a, b) => a - b);

  expect(prices).toEqual(sortedPrices);
});

// TC-05: 이름 역순(Name Z to A) 정렬 결과 검증 테스트 추가
test('TC-05: sort products by name Z to A', async ({ page }) => {
  await page.locator('[data-test="product-sort-container"]').selectOption('za');

  const names = await page.locator('[data-test="inventory-item-name"]').allTextContents();
  const sortedNames = [...names].sort().reverse();

  expect(names).toEqual(sortedNames);
});

// TC-06: 상품 2개 담기 및 1개 제거 시 장바구니 배지 숫자 변화(2 -> 1) 검증 테스트 추가
test('TC-06: add two items to cart and remove one', async ({ page }) => {
  await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
  await page.locator('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
  await expect(page.locator('[data-test="shopping-cart-badge"]')).toHaveText('2');

  await page.locator('[data-test="remove-sauce-labs-backpack"]').click();
  await expect(page.locator('[data-test="shopping-cart-badge"]')).toHaveText('1');
});