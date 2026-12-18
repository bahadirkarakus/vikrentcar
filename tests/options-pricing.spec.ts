
import { test, expect } from '../fixtures/testFixtures';
import { VehicleResultsPage } from '../pages/VehicleResultsPage';
import { type SearchLocationPage } from '../pages/SearchLocationPage';
import { getFutureRentalWindow } from '../utils/dateUtils';
import { BookingSummaryPage } from '../pages/BookingSummaryPage';

test.describe('Module 4: Options & Pricing (TC16-TC20)', () => {
  let results: VehicleResultsPage;

  test.beforeEach(async ({ page }) => {
    results = new VehicleResultsPage(page);
  });

  async function openOptions(searchLocationPage: SearchLocationPage) {
    const window = getFutureRentalWindow(10, 3);

    await searchLocationPage.performSearch({
      location: 'Florence Airport',
      pickupDate: window.pickup,
      pickupHour: '10',
      pickupMinute: '00',
      dropoffDate: window.dropoff,
      dropoffHour: '10',
      dropoffMinute: '00',
    });

    await results.expectResultsLoaded();
    await results.selectVehicle(0);
    await results.expectStepOptionsActive();
  }

  async function openSummary(page: import('@playwright/test').Page) {
    await page.locator('input[name="goon"]').click();

    const summary = new BookingSummaryPage(page);
    await summary.expectSummaryLoaded();

    return summary;
  }

  // Reads the displayed price of an optional extra on the Options page.
  async function getOptionsExtraPrice(
    page: import('@playwright/test').Page,
    checkboxName: string
  ): Promise<number> {
    const optionRow = page
      .locator('.vrc-showprc-option-row')
      .filter({
        has: page.locator(`input[name="${checkboxName}"]`),
      });

    await expect(optionRow).toHaveCount(1);

    const priceText = await optionRow
      .locator('.vrc-showprc-option-cell-price-descr .vrc_price')
      .innerText();

    const price = Number(priceText.replace(/[^\d.-]/g, ''));

    if (!Number.isFinite(price)) {
      throw new Error(
        `Invalid Options price for ${checkboxName}: ${priceText}`
      );
    }

    return price;
  }

  // TC16: Default rate and rental duration
  test('TC16 @smoke - Default rate and rental duration are displayed correctly', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    const summary = await openSummary(page);

    await expect(summary.rateName).toContainText('No Refundable');
    await expect(summary.rentalDays).toHaveText('3');
  });

  // TC17: Selecting an alternative rate plan
  test('TC17 - Selecting an alternative rate plan updates the summary vehicle price', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    const alternativeRate = page
      .locator('input[name="priceid"]:not(:checked)')
      .first();

    await expect(alternativeRate).toBeVisible();

    const alternativeRateId = await alternativeRate.getAttribute('id');

    if (!alternativeRateId) {
      throw new Error('Alternative rate plan ID was not found.');
    }

    const rateRow = page
      .locator('.vrc-showprc-price-row')
      .filter({ has: alternativeRate });

    const selectedRateName = (
      await rateRow.locator('.vrc-showprc-pricename').innerText()
    ).trim();

    const selectedRatePriceText = await rateRow
      .locator('.vrc-showprc-pricecost .vrc_price')
      .innerText();

    const selectedRatePrice = Number(
      selectedRatePriceText.replace(/[^\d.-]/g, '')
    );

    const alternativeRateInput = page.locator(`#${alternativeRateId}`);

    await page.locator(`label[for="${alternativeRateId}"]`).click();
    await expect(alternativeRateInput).toBeChecked();

    const summary = await openSummary(page);

    await expect(summary.rateName).toContainText(selectedRateName);

    expect(await summary.getCarTotalPrice()).toBeCloseTo(
      selectedRatePrice,
      2
    );
  });

  // TC18-A: No optional extras
  test('TC18-A - No optional extras keeps the summary total consistent', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    for (const name of ['optid1', 'optid2', 'optid6']) {
      await expect(page.locator(`input[name="${name}"]`)).not.toBeChecked();
    }

    const summary = await openSummary(page);

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);

    await expect(summary.optionRows).toHaveCount(1);
    await expect(summary.optionRows).toContainText('Option');
  });

  // TC18-B: Selecting one optional extra
  test('TC18-B - Selecting Snow Chain adds its correct price to the summary', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    const optionsPrice = await getOptionsExtraPrice(page, 'optid1');

    await page.locator('input[name="optid1"]').check();

    const summary = await openSummary(page);

    await expect(
      summary.optionRows.filter({ hasText: 'Snow Chain' })
    ).toHaveCount(1);

    const summaryPrice = await summary.getOptionPrice('Snow Chain');

    expect(summaryPrice).toBeCloseTo(optionsPrice, 2);
    expect(summaryPrice).toBeGreaterThan(0);
  });

  // TC18-C: Selecting all available optional extras
  test('TC18-C - Selecting all optional extras adds each correct price to the summary', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    const extras = [
      { checkbox: 'optid1', name: 'Snow Chain' },
      { checkbox: 'optid2', name: 'Child Seat' },
      { checkbox: 'optid6', name: 'Driver' },
    ];

    const optionsPrices = new Map<string, number>();

    for (const extra of extras) {
      const price = await getOptionsExtraPrice(page, extra.checkbox);
      optionsPrices.set(extra.name, price);

      await page.locator(`input[name="${extra.checkbox}"]`).check();
    }

    const summary = await openSummary(page);

    for (const extra of extras) {
      await expect(
        summary.optionRows.filter({ hasText: extra.name })
      ).toHaveCount(1);

      const summaryPrice = await summary.getOptionPrice(extra.name);
      const optionsPrice = optionsPrices.get(extra.name);

      if (optionsPrice === undefined) {
        throw new Error(`Options price for ${extra.name} was not captured.`);
      }

      expect(summaryPrice).toBeCloseTo(optionsPrice, 2);
    }

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);
  });

  // TC19: Invalid coupon validation
  test('TC19 - Invalid coupon displays an error and does not reduce the total', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    const summary = await openSummary(page);

    const originalTotal = await summary.getTotalPrice();

    await summary.applyInvalidCoupon('INVALID999');

    await expect(summary.couponError).toBeVisible();

    const totalAfterCoupon = await summary.getTotalPrice();

    expect(totalAfterCoupon).toBeCloseTo(originalTotal, 2);
  });

  // TC20: Returning to Options and changing extras
  test('TC20 - Changing an optional extra updates the summary correctly', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    await page.locator('input[name="optid1"]').check();

    let summary = await openSummary(page);

    await expect(
      summary.optionRows.filter({ hasText: 'Snow Chain' })
    ).toHaveCount(1);

    await page.getByRole('link', { name: 'Options', exact: true }).click();

    await expect(page.locator('input[name="optid1"]')).toBeVisible();

    const childSeatOptionsPrice = await getOptionsExtraPrice(
      page,
      'optid2'
    );

    await page.locator('input[name="optid1"]').uncheck();
    await page.locator('input[name="optid2"]').check();

    summary = await openSummary(page);

    await expect(
      summary.optionRows.filter({ hasText: 'Snow Chain' })
    ).toHaveCount(0);

    await expect(
      summary.optionRows.filter({ hasText: 'Child Seat' })
    ).toHaveCount(1);

    const childSeatSummaryPrice = await summary.getOptionPrice('Child Seat');

    expect(childSeatSummaryPrice).toBeCloseTo(
      childSeatOptionsPrice,
      2
    );

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);
  });
});
