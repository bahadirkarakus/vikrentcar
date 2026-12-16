
import { type Page, type Locator, expect } from '@playwright/test';

export class BookingSummaryPage {
  readonly page: Page;

  readonly carName: Locator;
  readonly rateName: Locator;
  readonly rentalDays: Locator;

  readonly carNetPrice: Locator;
  readonly carTotalPrice: Locator;

  readonly optionRows: Locator;
  readonly totalRow: Locator;
  readonly netTotal: Locator;
  readonly taxTotal: Locator;
  readonly totalPrice: Locator;

  readonly couponInput: Locator;
  readonly applyCouponButton: Locator;
  readonly couponError: Locator;

  constructor(page: Page) {
    this.page = page;

    this.carName = page.locator('.vrc-oconfirm-carname');
    this.rateName = page.locator('.vrc-oconfirm-priceinfo');
    this.rentalDays = page.locator(
      '.vrc-oconfirm-summary-car-row:not(.vrc-oconfirm-summary-total-row):not(.vrc-oconfirm-summary-option-row) .vrc-oconfirm-summary-car-cell-days > span'
    );

    this.carNetPrice = page.locator(
      '.vrc-oconfirm-summary-car-row:not(.vrc-oconfirm-summary-total-row):not(.vrc-oconfirm-summary-option-row) .vrc-oconfirm-summary-car-cell-net .vrc_price'
    );

    this.carTotalPrice = page.locator(
      '.vrc-oconfirm-summary-car-row:not(.vrc-oconfirm-summary-total-row):not(.vrc-oconfirm-summary-option-row) .vrc-oconfirm-summary-car-cell-tot .vrc_price'
    );

    this.optionRows = page.locator('.vrc-oconfirm-summary-option-row');

    this.totalRow = page.locator('.vrc-oconfirm-summary-total-row');
    this.netTotal = this.totalRow.locator(
      '.vrc-oconfirm-summary-car-cell-net .vrc_price'
    );
    this.taxTotal = this.totalRow.locator(
      '.vrc-oconfirm-summary-car-cell-tax .vrc_price'
    );
    this.totalPrice = this.totalRow.locator(
      '.vrc-oconfirm-summary-car-cell-tot .vrc_price'
    );

    this.couponInput = page.locator('input[name="couponcode"]');
    this.applyCouponButton = page.locator('input[name="applyacoupon"]');
    this.couponError = page.getByText('Error, Coupon not found', {
      exact: true,
    });
  }

  async expectSummaryLoaded() {
    await expect(this.carName).toBeVisible();
    await expect(this.totalRow).toBeVisible();
  }

  async getCarNetPrice(): Promise<number> {
    const price = await this.carNetPrice.innerText();
    return Number(price.replace(',', '').trim());
  }

  async getCarTotalPrice(): Promise<number> {
    const price = await this.carTotalPrice.innerText();
    return Number(price.replace(',', '').trim());
  }

  async getTotalPrice(): Promise<number> {
    const price = await this.totalPrice.innerText();
    return Number(price.replace(',', '').trim());
  }

  async getOptionNames(): Promise<string[]> {
    return this.optionRows.locator('.vrc-oconfirm-optname').allInnerTexts();
  }

  async getOptionTotalPrice(): Promise<number> {
    let total = 0;

    const prices = await this.optionRows
      .locator('.vrc-oconfirm-summary-car-cell-tot .vrc_price')
      .allInnerTexts();

    for (const price of prices) {
      total += Number(price.replace(',', '').trim());
    }

    return total;
  }

  async applyInvalidCoupon(code: string) {
    await this.couponInput.fill(code);
    await this.applyCouponButton.click();
    await expect(this.couponError).toBeVisible();
  }
}
