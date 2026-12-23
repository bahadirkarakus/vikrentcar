import { type Locator, type Page, expect } from '@playwright/test';
import { BookingSummaryPage } from './BookingSummaryPage';

/** Optional extras offered by the demo, mapped to the name of their checkbox. */
const EXTRA_CHECKBOX = {
  'Snow Chain': 'optid1',
  'Child Seat': 'optid2',
  Driver: 'optid6',
} as const;

export type ExtraName = keyof typeof EXTRA_CHECKBOX;

export const ALL_EXTRAS = Object.keys(EXTRA_CHECKBOX) as ExtraName[];

/**
 * Page Object for the "Options" step (rate plans and optional extras).
 *
 * Safety: openSummary() only opens the booking summary. The final
 * "CONFIRM ORDER" button is never clicked.
 */
export class OptionsPage {
  readonly page: Page;
  readonly rateRows: Locator;
  readonly unselectedRates: Locator;
  readonly extraRows: Locator;
  readonly continueButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.rateRows = page.locator('.vrc-showprc-price-row');
    this.unselectedRates = page.locator('input[name="priceid"]:not(:checked)');
    this.extraRows = page.locator('.vrc-showprc-option-row');
    this.continueButton = page.locator('input[name="goon"]');
  }

  // ---------- rate plans ----------

  /** Selects the first rate that is not selected yet; returns its displayed name and price. */
  async selectAlternativeRate(): Promise<{ name: string; price: number }> {
    const alternative = this.unselectedRates.first();
    await expect(alternative).toBeVisible();

    // The id keeps pointing at the same radio after it becomes checked
    const id = await alternative.getAttribute('id');
    if (!id) {
      throw new Error('Alternative rate plan ID was not found.');
    }

    const radio = this.page.locator(`#${id}`);
    const row = this.rateRows.filter({ has: this.page.locator(`#${id}`) });
    const name = (await row.locator('.vrc-showprc-pricename').innerText()).trim();
    const price = BookingSummaryPage.parsePrice(
      await row.locator('.vrc-showprc-pricecost .vrc_price').innerText()
    );

    await this.page.locator(`label[for="${id}"]`).click();
    await expect(radio).toBeChecked();

    return { name, price };
  }

  // ---------- optional extras ----------

  extraCheckbox(extra: ExtraName): Locator {
    return this.page.locator(`input[name="${EXTRA_CHECKBOX[extra]}"]`);
  }

  /** Price printed next to an optional extra on the Options step. */
  async getExtraPrice(extra: ExtraName): Promise<number> {
    const row = this.extraRows.filter({ has: this.extraCheckbox(extra) });
    await expect(row).toHaveCount(1);
    return BookingSummaryPage.parsePrice(
      await row.locator('.vrc-showprc-option-cell-price-descr .vrc_price').innerText()
    );
  }

  async selectExtra(extra: ExtraName): Promise<void> {
    await this.extraCheckbox(extra).check();
  }

  async removeExtra(extra: ExtraName): Promise<void> {
    await this.extraCheckbox(extra).uncheck();
  }

  // ---------- navigation ----------

  /** Continues to the booking summary. This does NOT submit a booking. */
  async openSummary(): Promise<BookingSummaryPage> {
    await this.continueButton.click();
    const summary = new BookingSummaryPage(this.page);
    await summary.expectSummaryLoaded();
    return summary;
  }
}
