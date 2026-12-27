import { test, expect } from '../fixtures/testFixtures';
import { DateTimeComponent } from '../pages/DateTimeComponent';
import { buildCalendarDate, findWeekdayOffset } from '../utils/dateUtils';

/**
 * Module 2: Pick-up / Drop-off dates, times & office-hours rules (TC06-TC10)
 * Author: Eren
 *
 * Boundary values and negative validation cases for the date/time part of the
 * search form. All dates are relative to "today" (buildCalendarDate), so the
 * suite never falls into the past whatever day it is run on.
 *
 * Safety rule: no test goes past the vehicle list; no booking is submitted.
 */

const DATE_ORDER_ERROR = 'Drop Off Date previous to Pickup';

test.describe('Module 2: Date, Time & Office-Hours Validation (TC06-TC10)', () => {
  let dateTime: DateTimeComponent;

  test.beforeEach(async ({ page }) => {
    dateTime = new DateTimeComponent(page);
  });

  test('TC06 @smoke - Full-day (24 h) rental at London Airport is accepted and counted as 1 day', async ({
    searchLocationPage,
    itineraryBanner,
  }) => {
    // Mon-Thu pick-up, so the next-day drop-off is also a weekday. 10:00 is inside the
    // displayed office hours: the hours themselves are covered by TC10, not here.
    const startOffset = findWeekdayOffset(7, [1, 2, 3, 4]);
    const pickup = buildCalendarDate(startOffset);
    const dropoff = buildCalendarDate(startOffset + 1);

    await searchLocationPage.performSearch({
      location: 'London Airport',
      pickupDate: pickup,
      pickupHour: '10',
      pickupMinute: '00',
      dropoffDate: dropoff,
      dropoffHour: '10',
      dropoffMinute: '00',
    });

    await itineraryBanner.expectStepCarsActive();
    await expect(dateTime.dateErrorMessage).toHaveCount(0);
    await expect(itineraryBanner.pickupLocationName).toHaveText('London Airport');
    await expect(itineraryBanner.dropoffLocationName).toHaveText('London Airport');
    await expect(itineraryBanner.pickupDateDay).toHaveText(pickup.formatted);
    await expect(itineraryBanner.pickupDateTime).toHaveText('10:00');
    await expect(itineraryBanner.dropoffDateDay).toHaveText(dropoff.formatted);
    await expect(itineraryBanner.dropoffDateTime).toHaveText('10:00');
    await expect(itineraryBanner.durationLabel).toHaveText(/^\s*1 day\s*$/);
    await expect(itineraryBanner.carsFoundText).toContainText(/Cars Found:\s*[1-9]/);
    await expect(itineraryBanner.vehicleCards.first()).toBeVisible();
  });

  test('TC07 - Calendar disables past days and drop-off days before the chosen pick-up date', async ({
    searchLocationPage,
  }) => {
    // The fixture opens the entry page with an empty search form
    await expect(searchLocationPage.pickupDateInput).toHaveValue('');

    const yesterday = buildCalendarDate(-1);
    const today = buildCalendarDate(0);
    const pickup = buildCalendarDate(10);
    const dayBeforePickup = buildCalendarDate(9);
    const dayAfterPickup = buildCalendarDate(11);

    await test.step('Pick-up calendar: yesterday is disabled, today is selectable', async () => {
      await dateTime.openCalendar('pickup');
      await dateTime.expectDayDisabled(yesterday);
      await dateTime.expectDaySelectable(today);
      await dateTime.closeCalendar();
    });

    await test.step('Select pick-up date = today + 10', async () => {
      await dateTime.selectDate('pickup', pickup);
    });

    await test.step('Drop-off calendar: today + 9 disabled, today + 10 and + 11 selectable', async () => {
      await dateTime.openCalendar('dropoff');
      await dateTime.expectDayDisabled(dayBeforePickup);
      await dateTime.expectDaySelectable(pickup);
      await dateTime.expectDaySelectable(dayAfterPickup);
    });

    await test.step('The minimum boundary day (today + 10) can be chosen as drop-off', async () => {
      await dateTime.dayCell(pickup).locator(`a[data-date="${pickup.day}"]`).click();
      await expect(dateTime.dropoffDateInput).toHaveValue(pickup.formatted);
    });
  });

  test('TC08 - Same-day search with drop-off time earlier than pick-up time is rejected', async ({
    searchLocationPage,
    itineraryBanner,
  }) => {
    const day = buildCalendarDate(findWeekdayOffset(10));

    await searchLocationPage.performSearch({
      location: 'Florence Airport',
      pickupDate: day,
      pickupHour: '15',
      pickupMinute: '00',
      dropoffDate: day,
      dropoffHour: '10',
      dropoffMinute: '00',
    });

    await dateTime.expectDateError(DATE_ORDER_ERROR);
    await expect(itineraryBanner.vehicleCards).toHaveCount(0);
    await expect(itineraryBanner.summaryBox).toHaveCount(0);
  });

  test('TC09 - Minimum rental duration: 0 minutes is rejected, +15 minutes is accepted as 1 day', async ({
    searchLocationPage,
    itineraryBanner,
    page,
  }) => {
    const day = buildCalendarDate(findWeekdayOffset(10));

    await test.step('Minute select offers 15-minute steps (smallest positive step = 15 min)', async () => {
      expect(await dateTime.getMinuteOptions()).toEqual(['00', '15', '30', '45']);
    });

    await test.step('Boundary 0 min: 10:00 -> 10:00 on the same day is rejected', async () => {
      await searchLocationPage.performSearch({
        location: 'Florence Airport',
        pickupDate: day,
        pickupHour: '10',
        pickupMinute: '00',
        dropoffDate: day,
        dropoffHour: '10',
        dropoffMinute: '00',
      });

      await dateTime.expectDateError(DATE_ORDER_ERROR);
      await expect(itineraryBanner.vehicleCards).toHaveCount(0);
    });

    await test.step('Boundary +15 min: 10:00 -> 10:15 on the same day is accepted and billed as 1 day', async () => {
      await searchLocationPage.goto();
      await searchLocationPage.performSearch({
        location: 'Florence Airport',
        pickupDate: day,
        pickupHour: '10',
        pickupMinute: '00',
        dropoffDate: day,
        dropoffHour: '10',
        dropoffMinute: '15',
      });

      await itineraryBanner.expectStepCarsActive();
      await expect(page.locator('p.err')).toHaveCount(0);
      await expect(itineraryBanner.pickupDateTime).toHaveText('10:00');
      await expect(itineraryBanner.dropoffDateTime).toHaveText('10:15');
      await expect(itineraryBanner.durationLabel).toHaveText(/^\s*1 day\s*$/);
      await expect(itineraryBanner.vehicleCards.first()).toBeVisible();
    });
  });

  // TC10 - boundary table for the displayed weekday office hours (Monday - Friday: 08:30 - 21:00).
  // Pick-up is on Mon-Thu so the next-day drop-off is also a weekday.
  const officeHourBoundaries = [
    { id: 'TC10-A', hour: '08', minute: '30', label: 'opening time 08:30 (lower valid boundary)', insideHours: true },
    { id: 'TC10-B', hour: '21', minute: '00', label: 'closing time 21:00 (upper valid boundary)', insideHours: true },
    { id: 'TC10-C', hour: '08', minute: '15', label: '08:15, 15 min before opening (lower invalid boundary)', insideHours: false },
    { id: 'TC10-D', hour: '21', minute: '15', label: '21:15, 15 min after closing (upper invalid boundary)', insideHours: false },
  ];

  for (const boundary of officeHourBoundaries) {
    test(`${boundary.id} - Weekday office hours: ${boundary.label} is ${boundary.insideHours ? 'accepted' : 'rejected'}`, async ({
      searchLocationPage,
      itineraryBanner,
      page,
    }) => {
      await expect(dateTime.officeHoursText).toBeVisible();

      const startOffset = findWeekdayOffset(10, [1, 2, 3, 4]);
      const pickup = buildCalendarDate(startOffset);
      const dropoff = buildCalendarDate(startOffset + 1);

      await searchLocationPage.performSearch({
        location: 'Florence Airport',
        pickupDate: pickup,
        pickupHour: boundary.hour,
        pickupMinute: boundary.minute,
        dropoffDate: dropoff,
        dropoffHour: boundary.hour,
        dropoffMinute: boundary.minute,
      });

      if (boundary.insideHours) {
        await itineraryBanner.expectStepCarsActive();
        await expect(page.locator('p.err')).toHaveCount(0);
        await expect(itineraryBanner.pickupDateTime).toHaveText(`${boundary.hour}:${boundary.minute}`);
        await expect(itineraryBanner.dropoffDateTime).toHaveText(`${boundary.hour}:${boundary.minute}`);
        await expect(itineraryBanner.durationLabel).toHaveText(/^\s*1 day\s*$/);
        await expect(itineraryBanner.vehicleCards.first()).toBeVisible();
      } else {
        // First make sure the search really finished: the page shows vehicles or an error.
        // A problem before this point (slow page, broken form) is a normal test failure.
        await expect(itineraryBanner.vehicleCards.or(dateTime.dateErrorMessage).first()).toBeVisible();

        // Known application bug (see docs/eren_boundary_and_cases.md, BUG-01):
        // the demo accepts weekday times outside the displayed 08:30 - 21:00 hours.
        // Only the rule check below is expected to fail until the application is fixed.
        test.fail(true, 'BUG-01: out-of-hours weekday time is accepted by the demo');

        // Expected by the displayed rule: the search is rejected with an error and no vehicles
        await expect(dateTime.dateErrorMessage).toBeVisible({ timeout: 5_000 });
        await expect(itineraryBanner.vehicleCards).toHaveCount(0);
      }
    });
  }
});
