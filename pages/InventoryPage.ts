import { Page, Locator } from '@playwright/test';

// 상품 목록 및 장바구니 이동 동작 관리 클래스
export class InventoryPage {
  readonly cartBadge: Locator;
  readonly productImages: Locator;
  readonly itemPrices: Locator;
  readonly detailItemName: Locator;

  constructor(private readonly page: Page) {
    this.cartBadge = page.locator('[data-test="shopping-cart-badge"]');
    this.productImages = page.locator('.inventory_item_img img');
    this.itemPrices = page.locator('[data-test="inventory-item-price"]');
    this.detailItemName = page.locator('[data-test="inventory-item-name"]');
  }

  async addBackpack() {
    await this.page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
  }

  async removeBackpack() {
    await this.page.locator('[data-test="remove-sauce-labs-backpack"]').click();
  }

  async openCart() {
    await this.page.locator('[data-test="shopping-cart-link"]').click();
  }

  async sortBy(option: string) {
    await this.page.locator('[data-test="product-sort-container"]').selectOption(option);
  }

  async openItemByName(name: string) {
    await this.page.getByText(name, { exact: true }).click();
  }
}