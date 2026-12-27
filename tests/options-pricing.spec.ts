import { test, expect } from '../fixtures/testFixtures';
import { VehicleResultsPage } from '../pages/VehicleResultsPage';
import { type SearchLocationPage } from '../pages/SearchLocationPage';
import { ALL_EXTRAS, type ExtraName } from '../pages/OptionsPage';
import { getFutureRentalWindow } from '../utils/dateUtils';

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

  // TC16: Default rate and rental duration
  test('TC16 @smoke - Default rate and rental duration are displayed correctly', async ({
    searchLocationPage,
    optionsPage,
  }) => {
    await openOptions(searchLocationPage);

    const defaultRate = await optionsPage.getSelectedRate();
    const summary = await optionsPage.openSummary();

    await expect(summary.rateName).toContainText(defaultRate.name);
    expect(await summary.getCarTotalPrice()).toBeCloseTo(defaultRate.price, 2);
    await expect(summary.rentalDays).toHaveText('3');
  });

  // TC17: Selecting an alternative rate plan
  test('TC17 - Selecting an alternative rate plan updates the summary vehicle price', async ({
    searchLocationPage,
    optionsPage,
  }) => {
    await openOptions(searchLocationPage);

    const selectedRate = await optionsPage.selectAlternativeRate();
    const summary = await optionsPage.openSummary();

    await expect(summary.rateName).toContainText(selectedRate.name);
    expect(await summary.getCarTotalPrice()).toBeCloseTo(selectedRate.price, 2);
  });

  // TC18-A: No optional extras
  test('TC18-A - No optional extras keeps the summary total consistent', async ({
    searchLocationPage,
    optionsPage,
  }) => {
    await openOptions(searchLocationPage);

    await optionsPage.expectExtrasOffered(ALL_EXTRAS);
    for (const extra of ALL_EXTRAS) {
      await expect(optionsPage.extraCheckbox(extra)).not.toBeChecked();
    }

    const summary = await optionsPage.openSummary();

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);

    // Only the mandatory "Option" row is left
    await expect(summary.optionRows).toHaveCount(1);
    await expect(summary.optionRows).toContainText('Option');
  });

  // TC18-B: Selecting one optional extra
  test('TC18-B - Selecting Snow Chain adds its correct price to the summary', async ({
    searchLocationPage,
    optionsPage,
  }) => {
    await openOptions(searchLocationPage);

    await optionsPage.expectExtrasOffered(['Snow Chain']);
    const optionsPrice = await optionsPage.getExtraPrice('Snow Chain');
    await optionsPage.selectExtra('Snow Chain');

    const summary = await optionsPage.openSummary();

    await expect(summary.extraRow('Snow Chain')).toHaveCount(1);

    const summaryPrice = await summary.getOptionPrice('Snow Chain');
    expect(summaryPrice).toBeCloseTo(optionsPrice, 2);
    expect(summaryPrice).toBeGreaterThan(0);
  });

  // TC18-C: Selecting all three tested extras
  test('TC18-C - Selecting all three tested extras adds each correct price to the summary', async ({
    searchLocationPage,
    optionsPage,
  }) => {
    await openOptions(searchLocationPage);

    await optionsPage.expectExtrasOffered(ALL_EXTRAS);
    const optionsPrices: Array<{ extra: ExtraName; price: number }> = [];
    for (const extra of ALL_EXTRAS) {
      optionsPrices.push({ extra, price: await optionsPage.getExtraPrice(extra) });
      await optionsPage.selectExtra(extra);
    }

    const summary = await optionsPage.openSummary();

    for (const { extra, price } of optionsPrices) {
      await expect(summary.extraRow(extra)).toHaveCount(1);
      expect(await summary.getOptionPrice(extra)).toBeCloseTo(price, 2);
    }

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);
  });

  // TC19: Invalid coupon validation
  test('TC19 - Invalid coupon displays an error and does not reduce the total', async ({
    searchLocationPage,
    optionsPage,
  }) => {
    await openOptions(searchLocationPage);

    const summary = await optionsPage.openSummary();
    const originalTotal = await summary.getTotalPrice();

    await summary.applyInvalidCoupon('INVALID999');

    await expect(summary.couponError).toBeVisible();
    expect(await summary.getTotalPrice()).toBeCloseTo(originalTotal, 2);
  });

  // TC20: Returning to Options and changing extras
  test('TC20 - Changing an optional extra updates the summary correctly', async ({
    searchLocationPage,
    optionsPage,
  }) => {
    await openOptions(searchLocationPage);

    await optionsPage.expectExtrasOffered(['Snow Chain', 'Child Seat']);
    await optionsPage.selectExtra('Snow Chain');
    let summary = await optionsPage.openSummary();
    await expect(summary.extraRow('Snow Chain')).toHaveCount(1);

    await summary.returnToOptions();
    await expect(optionsPage.extraCheckbox('Snow Chain')).toBeVisible();

    const childSeatOptionsPrice = await optionsPage.getExtraPrice('Child Seat');
    await optionsPage.removeExtra('Snow Chain');
    await optionsPage.selectExtra('Child Seat');

    summary = await optionsPage.openSummary();

    await expect(summary.extraRow('Snow Chain')).toHaveCount(0);
    await expect(summary.extraRow('Child Seat')).toHaveCount(1);
    expect(await summary.getOptionPrice('Child Seat')).toBeCloseTo(childSeatOptionsPrice, 2);

    const carPrice = await summary.getCarTotalPrice();
    const extrasPrice = await summary.getOptionTotalPrice();
    const totalPrice = await summary.getTotalPrice();

    expect(totalPrice).toBeCloseTo(carPrice + extrasPrice, 2);
  });
});
