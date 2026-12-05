import { type Locator, type Page, expect } from '@playwright/test';
import { type CalendarDate } from '../utils/dateUtils';

export type LocationName = 'Florence Airport' | 'Paris Place' | 'London Airport';
export type CarCategoryName = 'Any' | 'City Car' | 'Suv' | 'Large';

export interface SearchCriteria {
  location?: LocationName;
  pickupDate: CalendarDate;
  pickupHour?: string;
  pickupMinute?: string;
  dropoffDate: CalendarDate;
  dropoffHour?: string;
  dropoffMinute?: string;
  category?: CarCategoryName;
}

export class SearchLocationPage {
  readonly page: Page;
  readonly pickupLocationSelect: Locator;
  readonly dropoffLocationSelect: Locator;
  readonly pickupDateInput: Locator;
  readonly dropoffDateInput: Locator;
  readonly pickupHourSelect: Locator;
  readonly pickupMinuteSelect: Locator;
  readonly dropoffHourSelect: Locator;
  readonly dropoffMinuteSelect: Locator;
  readonly categorySelect: Locator;
  readonly searchSubmitButton: Locator;
  readonly datepickerPopup: Locator;
  readonly datepickerNextButton: Locator;
  readonly validationErrorBanner: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pickupLocationSelect = page.locator('select[name="place"]');
    this.dropoffLocationSelect = page.locator('select[name="returnplace"]');
    this.pickupDateInput = page.locator('input[name="pickupdate"]');
    this.dropoffDateInput = page.locator('input[name="releasedate"]');
    this.pickupHourSelect = page.locator('select[name="pickuph"]');
    this.pickupMinuteSelect = page.locator('select[name="pickupm"]');
    this.dropoffHourSelect = page.locator('select[name="releaseh"]');
    this.dropoffMinuteSelect = page.locator('select[name="releasem"]');
    this.categorySelect = page.locator('select[name="categories"]');
    this.searchSubmitButton = page.locator('button.vrcsearch, input.vrc-search-btn').first();
    this.datepickerPopup = page.locator('#ui-datepicker-div');
    this.datepickerNextButton = this.datepickerPopup.locator('a.ui-datepicker-next');
    this.validationErrorBanner = page.locator('p.err');
  }

  async goto(): Promise<void> {
    await this.page.goto('./');
    await expect(this.pickupLocationSelect).toBeVisible();
  }

  async selectPickupLocation(location: LocationName): Promise<void> {
    await this.pickupLocationSelect.selectOption({ label: location });
  }

  async selectCategory(category: CarCategoryName): Promise<void> {
    await this.categorySelect.selectOption({ label: category });
  }

  async selectPickupTime(hour: string, minute: string): Promise<void> {
    await this.pickupHourSelect.selectOption({ label: hour });
    await this.pickupMinuteSelect.selectOption({ label: minute });
  }

  async selectDropoffTime(hour: string, minute: string): Promise<void> {
    await this.dropoffHourSelect.selectOption({ label: hour });
    await this.dropoffMinuteSelect.selectOption({ label: minute });
  }

  async selectDateFromCalendar(which: 'pickup' | 'dropoff', target: CalendarDate): Promise<void> {
    const input = which === 'pickup' ? this.pickupDateInput : this.dropoffDateInput;
    await input.click();
    await expect(this.datepickerPopup).toBeVisible();

    const dayCellSelector =
      `td[data-handler="selectDay"][data-month="${target.monthIndex}"][data-year="${target.year}"] ` +
      `a.ui-state-default[data-date="${target.day}"]`;
    const targetDayLink = this.datepickerPopup.locator(dayCellSelector);

    for (let step = 0; step < 14; step++) {
      if ((await targetDayLink.count()) > 0) {
        break;
      }
      await this.datepickerNextButton.click();
    }

    await expect(targetDayLink).toBeVisible();
    await targetDayLink.click();
    await expect(input).toHaveValue(target.formatted);
  }

  async submitSearch(): Promise<void> {
    await this.searchSubmitButton.click();
  }

  async performSearch(criteria: SearchCriteria): Promise<void> {
    if (criteria.location) {
      await this.selectPickupLocation(criteria.location);
    }

    await this.selectDateFromCalendar('pickup', criteria.pickupDate);
    await this.selectPickupTime(criteria.pickupHour ?? '10', criteria.pickupMinute ?? '00');

    await this.selectDateFromCalendar('dropoff', criteria.dropoffDate);
    await this.selectDropoffTime(criteria.dropoffHour ?? '10', criteria.dropoffMinute ?? '00');

    if (criteria.category) {
      await this.selectCategory(criteria.category);
    }

    await this.submitSearch();
  }

  async isDropoffOptionDisabled(location: LocationName): Promise<boolean> {
    const option = this.dropoffLocationSelect.locator('option', { hasText: location });
    return option.isDisabled();
  }
}
