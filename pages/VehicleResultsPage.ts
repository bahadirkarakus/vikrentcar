import { type Locator, type Page, errors, expect } from '@playwright/test';

/**
 * Page Object for the "Cars" step (search results) of VikRentCar.
 * Covers vehicle cards, characteristic filters, prices and vehicle selection.
 *
 * Safety: this class never clicks "Book now" on the Options step
 * (project rule: stop before submitting a booking).
 */
export class VehicleResultsPage {
  readonly page: Page;
  readonly resultsBlock: Locator;
  readonly vehicleCards: Locator;
  readonly visibleVehicleCards: Locator;
  readonly carsFoundText: Locator;
  readonly filterItems: Locator;
  readonly filterCheckboxes: Locator;
  readonly stepBar: Locator;
  readonly activeStep: Locator;
  readonly cookieOkButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.resultsBlock = page.locator('.vrc-search-results-block');
    this.vehicleCards = this.resultsBlock.locator('.car_result');
    this.visibleVehicleCards = this.resultsBlock.locator('.car_result:visible');
    this.carsFoundText = page.locator('p.vrcarsfound');
    this.filterItems = page.locator('.vrc-searchfilter-characteristic');
    this.filterCheckboxes = this.filterItems.locator('input[type="checkbox"]');
    this.stepBar = page.locator('ol.vrc-stepbar');
    this.activeStep = this.stepBar.locator('li.vrc-step-current');
    this.cookieOkButton = page.getByRole('button', { name: 'Ok', exact: true });
  }

  // ---------- card helpers ----------

  card(index: number): Locator {
    return this.vehicleCards.nth(index);
  }

  carName(card: Locator): Locator {
    return card.locator('h4.vrc-car-name');
  }

  carCategory(card: Locator): Locator {
    return card.locator('span.vrc-car-category');
  }

  carPrice(card: Locator): Locator {
    return card.locator('.car_cost .vrc_price').first();
  }

  carCost(card: Locator): Locator {
    return card.locator('.car_cost').first();
  }

  continueButton(card: Locator): Locator {
    return card.locator('input.booknow[value="Continue"]');
  }

  // ---------- readers ----------

  async expectResultsLoaded(): Promise<void> {
    await expect(this.activeStep).toContainText('Cars');
    await expect(this.carsFoundText).toBeVisible();
  }

  /** Reads the number from "Cars Found: X". */
  async getCarsFoundCount(): Promise<number> {
    const text = await this.carsFoundText.innerText();
    const match = text.match(/(\d+)/);
    if (!match) {
      throw new Error(`Could not read a number from "${text}"`);
    }
    return Number(match[1]);
  }

  /** Matches "Cars Found: N" for exactly this number (0 does not match 10). */
  private carsFoundPattern(count: number): RegExp {
    return new RegExp(`Cars Found:\\s*${count}\\s*$`);
  }

  async expectCarsFound(count: number): Promise<void> {
    await expect(this.carsFoundText).toHaveText(this.carsFoundPattern(count));
  }

  /**
   * Returns true as soon as the counter shows 0, or false if it does not within the timeout.
   * The counter may update a moment after a filter is clicked, so it is not read only once.
   */
  async becomesEmpty(timeout = 2_000): Promise<boolean> {
    try {
      await this.carsFoundText
        .filter({ hasText: this.carsFoundPattern(0) })
        .waitFor({ state: 'visible', timeout });
      return true;
    } catch (error) {
      if (error instanceof errors.TimeoutError) {
        return false;
      }
      throw error;
    }
  }

  /** Converts a price string such as "€ 1,800.00" to 1800. */
  static parsePrice(text: string): number {
    const match = text.replace(/\s/g, '').match(/([\d.,]+)/);
    if (!match) {
      return NaN;
    }
    return Number(match[1].replace(/,/g, ''));
  }

  async getVisibleCategories(): Promise<string[]> {
    const texts = await this.visibleVehicleCards.locator('span.vrc-car-category').allInnerTexts();
    return texts.map((t) => t.trim().toLowerCase());
  }

  /** Reads the "(N)" counter printed next to a characteristic filter. */
  async getFilterCount(index: number): Promise<number> {
    const text = await this.filterItems.nth(index).innerText();
    const match = text.match(/\((\d+)\)/);
    if (!match) {
      throw new Error(`Filter ${index} has no "(N)" counter: "${text}"`);
    }
    return Number(match[1]);
  }

  /** Returns all filters as { index, count } sorted by count (smallest first). */
  async getFiltersSortedByCount(): Promise<Array<{ index: number; count: number }>> {
    const total = await this.filterItems.count();
    const filters: Array<{ index: number; count: number }> = [];
    for (let i = 0; i < total; i++) {
      filters.push({ index: i, count: await this.getFilterCount(i) });
    }
    return filters.sort((a, b) => a.count - b.count);
  }

  // ---------- actions ----------

  /** Closes the cookie bar if it is shown, so it cannot cover the Continue buttons. */
  async dismissCookieBanner(): Promise<void> {
    const okButtons = this.cookieOkButton;
    const count = await okButtons.count();
    for (let i = count - 1; i >= 0; i--) {
      const button = okButtons.nth(i);
      if (await button.isVisible()) {
        await button.click().catch(() => undefined);
        return;
      }
    }
  }

  async checkFilter(index: number): Promise<void> {
    await this.filterCheckboxes.nth(index).check();
  }

  async uncheckFilter(index: number): Promise<void> {
    await this.filterCheckboxes.nth(index).uncheck();
  }

  /**
   * Clicks "Continue" on a vehicle card and returns the car name.
   * This only opens the Options step; it does NOT submit a booking.
   */
  async selectVehicle(index = 0): Promise<string> {
    const card = this.card(index);
    const name = (await this.carName(card).innerText()).trim();
    await this.dismissCookieBanner();
    await this.continueButton(card).click();
    return name;
  }

  async expectStepOptionsActive(): Promise<void> {
    await expect(this.activeStep).toContainText('Options');
  }
}
