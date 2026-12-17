import { type Locator, type Page, expect } from '@playwright/test';
import { type CalendarDate, buildCalendarDate } from '../utils/dateUtils';

/**
 * Component object for the date/time part of the VikRentCar search form.
 * Covers the jQuery UI calendar (#ui-datepicker-div), selectable vs. disabled
 * day cells, the pick-up / drop-off hour and minute selects, and the
 * date/time validation message (p.err).
 *
 * Author: Eren (TC06-TC10)
 *
 * Safety: this component never submits a booking; it only drives the search form.
 */
export type CalendarField = 'pickup' | 'dropoff';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Returns the first day offset >= minOffset whose weekday is in allowedWeekdays
 * (0 = Sunday ... 6 = Saturday). Used so weekday-only rules are tested on a
 * weekday whatever day the suite is run on.
 */
export function findWeekdayOffset(minOffset: number, allowedWeekdays: number[] = [1, 2, 3, 4, 5]): number {
  for (let offset = minOffset; offset < minOffset + 7; offset++) {
    const target = new Date();
    target.setHours(12, 0, 0, 0);
    target.setDate(target.getDate() + offset);
    if (allowedWeekdays.includes(target.getDay())) {
      return offset;
    }
  }
  throw new Error(`No day matching weekdays [${allowedWeekdays}] within 7 days of +${minOffset}`);
}

export class DateTimeComponent {
  readonly page: Page;
  readonly pickupDateInput: Locator;
  readonly dropoffDateInput: Locator;
  readonly pickupHourSelect: Locator;
  readonly pickupMinuteSelect: Locator;
  readonly dropoffHourSelect: Locator;
  readonly dropoffMinuteSelect: Locator;
  readonly datepickerPopup: Locator;
  readonly datepickerTitle: Locator;
  readonly datepickerNextButton: Locator;
  readonly datepickerPrevButton: Locator;
  readonly selectableDays: Locator;
  readonly disabledDays: Locator;
  readonly dateErrorMessage: Locator;
  readonly officeHoursText: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pickupDateInput = page.locator('input[name="pickupdate"]');
    this.dropoffDateInput = page.locator('input[name="releasedate"]');
    this.pickupHourSelect = page.locator('select[name="pickuph"]');
    this.pickupMinuteSelect = page.locator('select[name="pickupm"]');
    this.dropoffHourSelect = page.locator('select[name="releaseh"]');
    this.dropoffMinuteSelect = page.locator('select[name="releasem"]');
    this.datepickerPopup = page.locator('#ui-datepicker-div');
    this.datepickerTitle = this.datepickerPopup.locator('.ui-datepicker-title');
    this.datepickerNextButton = this.datepickerPopup.locator('a.ui-datepicker-next');
    this.datepickerPrevButton = this.datepickerPopup.locator('a.ui-datepicker-prev');
    // Day cells of the displayed month only (padding cells of other months are excluded)
    this.selectableDays = this.datepickerPopup.locator('td[data-handler="selectDay"]');
    this.disabledDays = this.datepickerPopup.locator(
      'td.ui-state-disabled:not(.ui-datepicker-other-month)'
    );
    this.dateErrorMessage = page.locator('p.err');
    this.officeHoursText = page.locator('body').getByText(/Monday - Friday:\s*08:30 - 21:00/).first();
  }

  // ---------- calendar ----------

  dateInput(field: CalendarField): Locator {
    return field === 'pickup' ? this.pickupDateInput : this.dropoffDateInput;
  }

  async openCalendar(field: CalendarField): Promise<void> {
    await this.dateInput(field).click();
    await expect(this.datepickerPopup).toBeVisible();
  }

  async closeCalendar(): Promise<void> {
    // jQuery UI closes the datepicker on a mousedown outside of it (Escape is ignored here)
    await this.page.mouse.click(5, 5);
    await expect(this.datepickerPopup).toBeHidden();
  }

  /** Month currently shown in the open calendar, as { monthIndex, year }. */
  async getDisplayedMonth(): Promise<{ monthIndex: number; year: number }> {
    const title = (await this.datepickerTitle.innerText()).replace(/\s+/g, ' ').trim();
    const [monthName, year] = title.split(' ');
    const monthIndex = MONTH_NAMES.indexOf(monthName);
    if (monthIndex < 0 || !year) {
      throw new Error(`Unexpected calendar title "${title}"`);
    }
    return { monthIndex, year: Number(year) };
  }

  /**
   * Moves the open calendar to the month of the target date.
   * Returns false if that month cannot be reached because the "Prev" arrow is
   * disabled (the whole month lies before the calendar's minimum date).
   */
  async navigateToMonth(target: CalendarDate): Promise<boolean> {
    const targetKey = target.year * 12 + target.monthIndex;
    for (let step = 0; step < 24; step++) {
      const shown = await this.getDisplayedMonth();
      const shownKey = shown.year * 12 + shown.monthIndex;
      if (shownKey === targetKey) {
        return true;
      }
      if (shownKey < targetKey) {
        await this.datepickerNextButton.click();
      } else {
        if (await this.isPrevMonthDisabled()) {
          return false;
        }
        await this.datepickerPrevButton.click();
      }
    }
    throw new Error(`Could not reach ${target.formatted} in the calendar`);
  }

  async isPrevMonthDisabled(): Promise<boolean> {
    const classes = (await this.datepickerPrevButton.getAttribute('class')) ?? '';
    return classes.includes('ui-state-disabled');
  }

  /** The <td> cell of the given day in the currently displayed month. */
  dayCell(target: CalendarDate): Locator {
    return this.datepickerPopup
      .locator('td:not(.ui-datepicker-other-month)')
      .filter({ hasText: new RegExp(`^\\s*${target.day}\\s*$`) });
  }

  /** Asserts that a day is greyed out (ui-state-disabled) and cannot be clicked. */
  async expectDayDisabled(target: CalendarDate): Promise<void> {
    const reachable = await this.navigateToMonth(target);
    if (!reachable) {
      // The whole month is before the minimum date, so the day is not selectable either.
      expect(await this.isPrevMonthDisabled()).toBe(true);
      return;
    }
    const cell = this.dayCell(target);
    await expect(cell).toHaveCount(1);
    await expect(cell).toHaveClass(/ui-state-disabled/);
    await expect(cell).not.toHaveAttribute('data-handler', 'selectDay');
    await expect(cell.locator('a')).toHaveCount(0);
  }

  /** Asserts that a day is active and can be selected. */
  async expectDaySelectable(target: CalendarDate): Promise<void> {
    expect(await this.navigateToMonth(target), `month of ${target.formatted} reachable`).toBe(true);
    const cell = this.dayCell(target);
    await expect(cell).toHaveCount(1);
    await expect(cell).not.toHaveClass(/ui-state-disabled/);
    await expect(cell).toHaveAttribute('data-handler', 'selectDay');
    await expect(cell.locator(`a.ui-state-default[data-date="${target.day}"]`)).toBeVisible();
  }

  /** Opens the calendar of a field and clicks the given day. */
  async selectDate(field: CalendarField, target: CalendarDate): Promise<void> {
    await this.openCalendar(field);
    expect(await this.navigateToMonth(target)).toBe(true);
    await this.dayCell(target).locator(`a[data-date="${target.day}"]`).click();
    await expect(this.dateInput(field)).toHaveValue(target.formatted);
  }

  // ---------- time ----------

  async selectPickupTime(hour: string, minute: string): Promise<void> {
    await this.pickupHourSelect.selectOption({ label: hour });
    await this.pickupMinuteSelect.selectOption({ label: minute });
  }

  async selectDropoffTime(hour: string, minute: string): Promise<void> {
    await this.dropoffHourSelect.selectOption({ label: hour });
    await this.dropoffMinuteSelect.selectOption({ label: minute });
  }

  async getMinuteOptions(): Promise<string[]> {
    return (await this.pickupMinuteSelect.locator('option').allInnerTexts()).map((t) => t.trim());
  }

  // ---------- validation ----------

  async expectDateError(message: string | RegExp): Promise<void> {
    await expect(this.dateErrorMessage).toBeVisible();
    await expect(this.dateErrorMessage).toContainText(message);
  }

  /** Convenience: today + N days as a calendar date. */
  static day(daysFromToday: number): CalendarDate {
    return buildCalendarDate(daysFromToday);
  }
}
