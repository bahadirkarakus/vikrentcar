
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

  // TC16: Default rate and no manually selected extras
  test('TC16 @smoke - Default rate and no manually selected extras produce a correct summary', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    for (const name of ['optid1', 'optid2', 'optid6']) {
      await expect(page.locator(`input[name="${name}"]`)).not.toBeChecked();
    }

    const summary = await openSummary(page);

    await expect(summary.rateName).toContainText('No Refundable');
    await expect(summary.rentalDays).toHaveText('3');

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);
  });

  // TC17: Selecting an alternative rate plan
  test('TC17 - Selecting an alternative rate plan updates the summary vehicle price', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    const alternativeRate = page.locator(
      'input[name="priceid"]:not(:checked)'
    ).first();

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

    const selectedRatePrice = Number(
      (await rateRow.locator('.vrc-showprc-pricecost .vrc_price').innerText())
        .replace(',', '')
        .trim()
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

  // TC18: No optional extras
  test('TC18 - No optional extras keeps the summary total consistent', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    const summary = await openSummary(page);

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);

    await expect(summary.optionRows).toHaveCount(1);
    await expect(summary.optionRows).toContainText('Option');
  });

  // TC18: Selecting one optional extra
  test('TC18 - Selecting one optional extra updates the summary', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    await page.locator('input[name="optid1"]').check();

    const summary = await openSummary(page);

    await expect(
      summary.optionRows.filter({ hasText: 'Snow Chain' })
    ).toHaveCount(1);

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(extrasPrice).toBeGreaterThan(6);
    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);
  });

  // TC18: Selecting all available optional extras
  test('TC18 - Selecting all optional extras includes their prices in the total', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    for (const name of ['optid1', 'optid2', 'optid6']) {
      await page.locator(`input[name="${name}"]`).check();
    }

    const summary = await openSummary(page);

    await expect(
      summary.optionRows.filter({ hasText: 'Snow Chain' })
    ).toHaveCount(1);

    await expect(
      summary.optionRows.filter({ hasText: 'Child Seat' })
    ).toHaveCount(1);

    await expect(
      summary.optionRows.filter({ hasText: 'Driver' })
    ).toHaveCount(1);

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(extrasPrice).toBeGreaterThan(6);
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
  test('TC20 - Returning to Options and changing extras removes the old extra from the summary', async ({
    searchLocationPage,
    page,
  }) => {
    await openOptions(searchLocationPage);

    await page.locator('input[name="optid1"]').check();

    let summary = await openSummary(page);

    await expect(
      summary.optionRows.filter({ hasText: 'Snow Chain' })
    ).toHaveCount(1);

    // Return to Options using the application's navigation link.
    await page.getByRole('link', { name: 'Options', exact: true }).click();

    await expect(page.locator('input[name="optid1"]')).toBeVisible();

    // Remove Snow Chain and select Child Seat.
    await page.locator('input[name="optid1"]').uncheck();
    await page.locator('input[name="optid2"]').check();

    summary = await openSummary(page);

    await expect(
      summary.optionRows.filter({ hasText: 'Snow Chain' })
    ).toHaveCount(0);

    await expect(
      summary.optionRows.filter({ hasText: 'Child Seat' })
    ).toHaveCount(1);

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);
  });
});
