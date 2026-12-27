import { test, expect } from '../fixtures/testFixtures';
import { VehicleResultsPage } from '../pages/VehicleResultsPage';
import {
  type CarCategoryName,
  type LocationName,
  type SearchLocationPage,
} from '../pages/SearchLocationPage';
import { type CalendarDate, getFutureRentalWindow } from '../utils/dateUtils';
import scenarios from '../test-data/searchScenarios.json';

/**
 * Module 3: Vehicle availability, filtering & selection (TC11-TC15)
 * Author: Meriç Araç (220302510)
 *
 * Safety rule: no test clicks "Book now" on the Options step.
 * Tests stop after a vehicle is selected (Stop before submitting a booking).
 */

interface SearchScenario {
  id: string;
  description: string;
  location: LocationName;
  category: CarCategoryName;
  startOffsetDays: number;
  durationDays: number;
  pickupHour: string;
  pickupMinute: string;
  dropoffHour: string;
  dropoffMinute: string;
  expectedDurationLabel: string;
}

const searchScenarios = scenarios as SearchScenario[];

/**
 * Locations have their own weekend rules that differ from the footer ("Sat-Sun 08:30-22:00"):
 *  - F1: Florence Airport is open only 07:00-12:00 on Saturdays (pickup and drop-off).
 *  - F2: Paris Place is closed on Sundays (the day cannot be picked in the calendar).
 * TC15 tests the category filter, not opening hours, so its dates are moved forward
 * until both pickup and drop-off fall on Monday-Friday. This keeps the result the
 * same whatever day the suite is run.
 */
function isWeekend(date: CalendarDate): boolean {
  const weekday = new Date(date.year, date.monthIndex, date.day, 12).getDay();
  return weekday === 0 || weekday === 6;
}

function getWeekdayRentalWindow(startOffsetDays: number, durationDays: number) {
  for (let shift = 0; shift < 7; shift++) {
    const window = getFutureRentalWindow(startOffsetDays + shift, durationDays);
    if (!isWeekend(window.pickup) && !isWeekend(window.dropoff)) {
      return window;
    }
  }
  throw new Error(
    `No weekday-only window found for a ${durationDays}-day rental starting at today + ${startOffsetDays}`
  );
}

test.describe('Module 3: Vehicle Listing, Filtering & Selection (TC11-TC15)', () => {
  // The shared public demo can be slow (single tests have taken ~30 s), so this module
  // uses a 90 s per-test timeout instead of the 30 s default. Assertions keep their own timeouts.
  test.describe.configure({ timeout: 90_000 });

  let results: VehicleResultsPage;

  test.beforeEach(async ({ page }) => {
    results = new VehicleResultsPage(page);
  });

  // Default search used by TC11-TC14: Florence Airport, 3 days, 10:00 (inside office hours)
  async function searchFlorenceThreeDays(
    searchLocationPage: SearchLocationPage,
    startOffsetDays: number
  ) {
    const window = getFutureRentalWindow(startOffsetDays, 3);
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
    return window;
  }

  test('TC11 @smoke - Selecting the first available vehicle opens the Options step for that vehicle', async ({
    searchLocationPage,
    page,
  }) => {
    await searchFlorenceThreeDays(searchLocationPage, 10);
    await expect(results.vehicleCards.first()).toBeVisible();

    const selectedCarName = await results.selectVehicle(0);
    expect(selectedCarName.length).toBeGreaterThan(0);

    await results.expectStepOptionsActive();
    // The Options step shows a heading like "Rental Toyota RV4 for 3 Days"
    await expect(page.locator('body')).toContainText(`Rental ${selectedCarName}`);
    await expect(page.locator('body')).toContainText(/for 3 Days/i);

    // Stop here: "Book now" is NOT clicked (no booking is submitted)
  });

  test('TC12 - "Cars Found" counter matches the number of vehicle cards and every card shows a positive euro price', async ({
    searchLocationPage,
  }) => {
    await searchFlorenceThreeDays(searchLocationPage, 11);

    const carsFound = await results.getCarsFoundCount();
    expect(carsFound).toBeGreaterThan(0);
    await expect(results.vehicleCards).toHaveCount(carsFound);

    for (let i = 0; i < carsFound; i++) {
      const card = results.card(i);
      const name = (await results.carName(card).innerText()).trim();

      await expect(results.carPrice(card), `price of ${name}`).toBeVisible();
      const costText = await results.carCost(card).innerText();
      expect(costText, `currency symbol for ${name}`).toContain('€');

      const price = VehicleResultsPage.parsePrice(await results.carPrice(card).innerText());
      expect(price, `price value for ${name}`).toBeGreaterThan(0);
    }
  });

  test('TC13 - A characteristic filter hides non-matching vehicles and unchecking it restores the full list', async ({
    searchLocationPage,
  }) => {
    await searchFlorenceThreeDays(searchLocationPage, 12);

    const totalCars = await results.getCarsFoundCount();
    await expect(results.visibleVehicleCards).toHaveCount(totalCars);

    // Pick a filter that matches some, but not all, vehicles so hiding can be observed
    const filters = await results.getFiltersSortedByCount();
    expect(filters.length).toBeGreaterThan(0);
    const filter = filters.find((f) => f.count > 0 && f.count < totalCars);
    expect(filter, 'a filter matching only part of the fleet').toBeDefined();

    await results.checkFilter(filter!.index);
    await expect(results.visibleVehicleCards).toHaveCount(filter!.count);
    await expect(results.carsFoundText).toContainText(`${filter!.count}`);
    // Non-matching cards are hidden, not removed from the page
    await expect(results.vehicleCards).toHaveCount(totalCars);

    await results.uncheckFilter(filter!.index);
    await expect(results.visibleVehicleCards).toHaveCount(totalCars);
    await expect(results.carsFoundText).toContainText(`${totalCars}`);
  });

  test('TC14 - Combining incompatible characteristic filters shows 0 vehicles without breaking the page', async ({
    searchLocationPage,
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await searchFlorenceThreeDays(searchLocationPage, 13);
    const totalCars = await results.getCarsFoundCount();

    // Filters work with AND logic: try the rarest filter pairs until no vehicle matches both
    const filters = (await results.getFiltersSortedByCount()).filter((f) => f.count > 0);
    expect(
      filters.length,
      'TC14 precondition: the results page must offer at least two filters that match a vehicle'
    ).toBeGreaterThan(1);

    let emptyPair: [number, number] | undefined;
    outer: for (let a = 0; a < filters.length; a++) {
      for (let b = a + 1; b < filters.length; b++) {
        await results.checkFilter(filters[a].index);
        await expect(results.visibleVehicleCards).toHaveCount(filters[a].count);
        await results.checkFilter(filters[b].index);

        if ((await results.getCarsFoundCount()) === 0) {
          emptyPair = [filters[a].index, filters[b].index];
          break outer;
        }
        await results.uncheckFilter(filters[b].index);
        await results.uncheckFilter(filters[a].index);
      }
    }

    expect(
      emptyPair,
      `TC14 precondition: demo data must contain two filters that no vehicle has together (tried all pairs of ${filters.length} filters)`
    ).toBeDefined();

    // Restrictive result: 0 visible cards, counter shows 0, page still usable
    await expect(results.visibleVehicleCards).toHaveCount(0);
    await expect(results.carsFoundText).toContainText('0');
    await expect(results.stepBar).toBeVisible();
    await expect(results.activeStep).toContainText('Cars');
    expect(pageErrors, 'no JavaScript errors while filtering').toEqual([]);

    // Removing the filters brings the full list back
    await results.uncheckFilter(emptyPair![1]);
    await results.uncheckFilter(emptyPair![0]);
    await expect(results.visibleVehicleCards).toHaveCount(totalCars);
  });

  // TC15 - Data-driven: one test per row in test-data/searchScenarios.json
  for (const scenario of searchScenarios) {
    test(`TC15 [${scenario.id}] - Data-driven search: ${scenario.description} returns only ${scenario.category} vehicles`, async ({
      searchLocationPage,
      itineraryBanner,
    }) => {
      const window = getWeekdayRentalWindow(scenario.startOffsetDays, scenario.durationDays);

      await searchLocationPage.performSearch({
        location: scenario.location,
        pickupDate: window.pickup,
        pickupHour: scenario.pickupHour,
        pickupMinute: scenario.pickupMinute,
        dropoffDate: window.dropoff,
        dropoffHour: scenario.dropoffHour,
        dropoffMinute: scenario.dropoffMinute,
        category: scenario.category,
      });

      await results.expectResultsLoaded();
      await expect(itineraryBanner.pickupLocationName).toHaveText(scenario.location);
      await expect(itineraryBanner.dropoffLocationName).toHaveText(scenario.location);
      await expect(itineraryBanner.pickupDateDay).toHaveText(window.pickup.formatted);
      await expect(itineraryBanner.dropoffDateDay).toHaveText(window.dropoff.formatted);
      await expect(itineraryBanner.durationLabel).toContainText(scenario.expectedDurationLabel);

      const carsFound = await results.getCarsFoundCount();
      expect(carsFound, `vehicles found for ${scenario.id}`).toBeGreaterThan(0);
      await expect(results.visibleVehicleCards).toHaveCount(carsFound);

      const categories = await results.getVisibleCategories();
      // One label per visible card; otherwise the loop below would check nothing
      expect(categories, `category labels for ${scenario.id}`).toHaveLength(carsFound);
      for (const category of categories) {
        expect(category).toBe(scenario.category.toLowerCase());
      }
    });
  }
});
