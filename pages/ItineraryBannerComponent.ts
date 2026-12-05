import { type Locator, type Page, expect } from '@playwright/test';

export class ItineraryBannerComponent {
  readonly page: Page;
  readonly stepBar: Locator;
  readonly activeStep: Locator;
  readonly summaryBox: Locator;
  readonly pickupLocationName: Locator;
  readonly dropoffLocationName: Locator;
  readonly pickupDateDay: Locator;
  readonly pickupDateTime: Locator;
  readonly dropoffDateDay: Locator;
  readonly dropoffDateTime: Locator;
  readonly durationLabel: Locator;
  readonly changeDatesLink: Locator;
  readonly carsFoundText: Locator;
  readonly vehicleCards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.stepBar = page.locator('ol.vrc-stepbar');
    this.activeStep = this.stepBar.locator('li.vrc-step-current');
    this.summaryBox = page.locator('.vrc-itinerary-summary');
    this.pickupLocationName = this.summaryBox.locator('.vrc-itinerary-pickup-locname');
    this.dropoffLocationName = this.summaryBox.locator('.vrc-itinerary-dropoff-locname');
    this.pickupDateDay = this.summaryBox.locator('.vrc-itinerary-pickup-date-day');
    this.pickupDateTime = this.summaryBox.locator('.vrc-itinerary-pickup-date-time');
    this.dropoffDateDay = this.summaryBox.locator('.vrc-itinerary-dropoff-date-day');
    this.dropoffDateTime = this.summaryBox.locator('.vrc-itinerary-dropoff-date-time');
    this.durationLabel = this.summaryBox.locator('.vrc-itinerary-duration');
    this.changeDatesLink = page.locator('.goback a', { hasText: 'Change Dates' });
    this.carsFoundText = page.locator('p.vrcarsfound');
    this.vehicleCards = page.locator('.vrc-search-results-block .car_result');
  }

  async expectStepCarsActive(): Promise<void> {
    await expect(this.activeStep).toContainText('Cars');
  }

  async clickChangeDates(): Promise<void> {
    await expect(this.changeDatesLink).toBeVisible();
    await this.changeDatesLink.click();
  }
}
