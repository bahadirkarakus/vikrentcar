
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

  /** Converts a displayed price such as "€ 1,800.00" to 1800. */
  static parsePrice(priceText: string): number {
    // Number('') is 0, so a missing price must be rejected before the conversion
    if (!/\d/.test(priceText)) {
      throw new Error(`Price text contains no digits: "${priceText}"`);
    }

    const normalized = priceText.replace(/[^\d.-]/g, '');
    const price = Number(normalized);

    if (!Number.isFinite(price)) {
      throw new Error(`Invalid price value: ${priceText}`);
    }

    return price;
  }

  async expectSummaryLoaded() {
    await expect(this.carName).toBeVisible();
    await expect(this.totalRow).toBeVisible();
  }

  async getCarNetPrice(): Promise<number> {
    return BookingSummaryPage.parsePrice(await this.carNetPrice.innerText());
  }

  async getCarTotalPrice(): Promise<number> {
    return BookingSummaryPage.parsePrice(await this.carTotalPrice.innerText());
  }

  async getTotalPrice(): Promise<number> {
    return BookingSummaryPage.parsePrice(await this.totalPrice.innerText());
  }

  async getOptionNames(): Promise<string[]> {
    return (
      await this.optionRows
        .locator('.vrc-oconfirm-optname')
        .allInnerTexts()
    ).map((name) => name.trim());
  }

  async getOptionPrice(optionName: string): Promise<number> {
    const rows = await this.optionRows.all();

    for (const row of rows) {
      const name = (
        await row.locator('.vrc-oconfirm-optname').innerText()
      ).trim();

      if (name === optionName) {
        const priceText = await row
          .locator('.vrc-oconfirm-summary-car-cell-tot .vrc_price')
          .innerText();

        return BookingSummaryPage.parsePrice(priceText);
      }
    }

    throw new Error(
      `Optional extra "${optionName}" was not found in the booking summary.`
    );
  }

  async getOptionTotalPrice(): Promise<number> {
    let total = 0;

    const prices = await this.optionRows
      .locator('.vrc-oconfirm-summary-car-cell-tot .vrc_price')
      .allInnerTexts();

    for (const price of prices) {
      total += BookingSummaryPage.parsePrice(price);
    }

    return total;
  }

  extraRow(extraName: string): Locator {
    return this.optionRows.filter({ hasText: extraName });
  }

  /** Goes back to the Options step through the step bar link. */
  async returnToOptions(): Promise<void> {
    await this.page.getByRole('link', { name: 'Options', exact: true }).click();
  }

  async applyInvalidCoupon(code: string) {
    await this.couponInput.fill(code);
    await this.applyCouponButton.click();
    await expect(this.couponError).toBeVisible();
  }
}
