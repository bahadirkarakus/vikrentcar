import { test as base } from '@playwright/test';
import { SearchLocationPage } from '../pages/SearchLocationPage';
import { ItineraryBannerComponent } from '../pages/ItineraryBannerComponent';
import { OptionsPage } from '../pages/OptionsPage';

type VikRentCarFixtures = {
  searchLocationPage: SearchLocationPage;
  itineraryBanner: ItineraryBannerComponent;
  optionsPage: OptionsPage;
};

export const test = base.extend<VikRentCarFixtures>({
  searchLocationPage: async ({ page }, use) => {
    const searchLocationPage = new SearchLocationPage(page);
    await searchLocationPage.goto();
    await use(searchLocationPage);
  },
  itineraryBanner: async ({ page }, use) => {
    const itineraryBanner = new ItineraryBannerComponent(page);
    await use(itineraryBanner);
  },
  optionsPage: async ({ page }, use) => {
    await use(new OptionsPage(page));
  },
});

export { expect } from '@playwright/test';
