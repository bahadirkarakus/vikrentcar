import { test, expect } from '../fixtures/testFixtures';
import { getFutureRentalWindow } from '../utils/dateUtils';

test.describe('Module 1: Entry Form, Rental Locations & Search Workflow (TC01-TC05)', () => {
  test('TC01 @smoke - Entry page renders rental search form, locations, categories, and office hours', async ({
    searchLocationPage,
    page,
  }) => {
    await expect(page).toHaveTitle(/Vik Rent Car demo website/i);

    await expect(searchLocationPage.pickupLocationSelect).toHaveValue('1');
    await expect(searchLocationPage.dropoffLocationSelect).toHaveValue('1');
    await expect(searchLocationPage.pickupLocationSelect.locator('option')).toHaveText([
      'Florence Airport',
      'Paris Place',
      'London Airport',
    ]);

    await expect(searchLocationPage.categorySelect.locator('option')).toHaveText([
      'Any',
      'City Car',
      'Suv',
      'Large',
    ]);
    await expect(searchLocationPage.categorySelect).toHaveValue('all');

    await expect(searchLocationPage.pickupDateInput).toHaveValue('');
    await expect(searchLocationPage.dropoffDateInput).toHaveValue('');
    await expect(page.locator('body')).toContainText('08:30 - 21:00');
  });

  test('TC02 @smoke - Valid Florence Airport search within office hours displays matching itinerary and available cars', async ({
    searchLocationPage,
    itineraryBanner,
  }) => {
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

    await itineraryBanner.expectStepCarsActive();
    await expect(itineraryBanner.pickupLocationName).toHaveText('Florence Airport');
    await expect(itineraryBanner.dropoffLocationName).toHaveText('Florence Airport');
    await expect(itineraryBanner.pickupDateDay).toHaveText(window.pickup.formatted);
    await expect(itineraryBanner.pickupDateTime).toHaveText('10:00');
    await expect(itineraryBanner.dropoffDateDay).toHaveText(window.dropoff.formatted);
    await expect(itineraryBanner.dropoffDateTime).toHaveText('10:00');
    await expect(itineraryBanner.durationLabel).toContainText('3 days');

    await expect(itineraryBanner.carsFoundText).toContainText(/Cars Found:\s*[1-9]/);
    await expect(itineraryBanner.vehicleCards.first()).toBeVisible();
  });

  test('TC03 - Selecting a Pickup Location synchronizes Drop Off Location and disables non-matching offices', async ({
    searchLocationPage,
  }) => {
    await searchLocationPage.selectPickupLocation('Paris Place');

    await expect(searchLocationPage.dropoffLocationSelect).toHaveValue('3');
    expect(await searchLocationPage.isDropoffOptionDisabled('Paris Place')).toBe(false);
    expect(await searchLocationPage.isDropoffOptionDisabled('Florence Airport')).toBe(true);
    expect(await searchLocationPage.isDropoffOptionDisabled('London Airport')).toBe(true);

    await searchLocationPage.selectPickupLocation('London Airport');

    await expect(searchLocationPage.dropoffLocationSelect).toHaveValue('2');
    expect(await searchLocationPage.isDropoffOptionDisabled('London Airport')).toBe(false);
    expect(await searchLocationPage.isDropoffOptionDisabled('Florence Airport')).toBe(true);
    expect(await searchLocationPage.isDropoffOptionDisabled('Paris Place')).toBe(true);
  });

  test('TC04 - Submitting search without Pickup and Drop Off dates displays validation error and no vehicles', async ({
    searchLocationPage,
    itineraryBanner,
  }) => {
    await searchLocationPage.submitSearch();

    await expect(searchLocationPage.validationErrorBanner).toBeVisible();
    await expect(searchLocationPage.validationErrorBanner).toHaveText(
      'Please select Pickup and Drop Off Date'
    );
    await expect(itineraryBanner.vehicleCards).toHaveCount(0);
  });

  test('TC05 - Searching Paris Place with Large category filters fleet and Change Dates returns to search step', async ({
    searchLocationPage,
    itineraryBanner,
    page,
  }) => {
    const window = getFutureRentalWindow(14, 3);

    await searchLocationPage.performSearch({
      location: 'Paris Place',
      pickupDate: window.pickup,
      pickupHour: '11',
      pickupMinute: '15',
      dropoffDate: window.dropoff,
      dropoffHour: '11',
      dropoffMinute: '15',
      category: 'Large',
    });

    await itineraryBanner.expectStepCarsActive();
    await expect(itineraryBanner.pickupLocationName).toHaveText('Paris Place');
    await expect(itineraryBanner.dropoffLocationName).toHaveText('Paris Place');

    const count = await itineraryBanner.vehicleCards.count();
    expect(count).toBeGreaterThan(0);

    // Every card must have a category label; otherwise the loop below would check nothing
    const categoryLabels = itineraryBanner.vehicleCards.locator('span.vrc-car-category');
    await expect(categoryLabels).toHaveCount(count);

    const categories = await categoryLabels.allInnerTexts();
    for (const categoryText of categories) {
      expect(categoryText.trim().toLowerCase()).toBe('large');
    }

    await itineraryBanner.clickChangeDates();
    await expect(page).toHaveURL(/\/search\//);
    await expect(searchLocationPage.pickupLocationSelect).toBeVisible();
  });
});
