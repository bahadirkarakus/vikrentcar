import { test as base } from '@playwright/test';
import { SearchLocationPage } from '../pages/SearchLocationPage';
import { ItineraryBannerComponent } from '../pages/ItineraryBannerComponent';

type VikRentCarFixtures = {
  searchLocationPage: SearchLocationPage;
  itineraryBanner: ItineraryBannerComponent;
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
});

export { expect } from '@playwright/test';
