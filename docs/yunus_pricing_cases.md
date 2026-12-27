# Module 4: Options & Pricing Test Cases

**Project:** VikRentCar  
**Test file:** `tests/options-pricing.spec.ts`  
**Page Objects:** `pages/OptionsPage.ts`, `pages/BookingSummaryPage.ts`  
**Browser:** Chromium  
**Automation Framework:** Playwright with TypeScript

## Module Scope

- **Workflow stage:** Vehicle Options and Booking Summary.
- **Application:** VikRentCar Demo.
- **Pickup location:** Florence Airport.
- **Rental duration:** 3 days.
- **Pickup / drop-off time:** 10:00.
- **Vehicle selection:** First available vehicle.
- **Main coverage:** Default rate selection, alternative rate plans, optional extras, individual extra pricing, coupon validation, and changes to selected extras.
- **Validation basis:** Values displayed on the Options page are compared with corresponding values in the Booking Summary where applicable. Total-price checks use the displayed vehicle and option totals.
- **Safety limit:** Tests stop at the booking summary page. No customer information is entered and no booking is submitted.

## Test Cases

| Test ID | Feature / Objective | Category | Preconditions | Test Data | Steps | Expected Result & Basis | Automated |
|---|---|---|---|---|---|---|---|
| TC16 | Verify the default rate and rental duration in the booking summary. | Functional / UI | A vehicle search is completed and the first available vehicle is selected. | Florence Airport; 3 days; the rate that is selected by default. | 1. Search for a vehicle. 2. Select the first available vehicle. 3. Read the name and price of the rate selected by default. 4. Open the booking summary. | The summary must show the same rate name and price as the Options page, and the rental duration must be **3 days**. Basis: the selected rate on the Options page and the rental dates entered in the search. | Yes |
| TC17 | Verify that selecting an alternative rate plan updates the summary vehicle price. | Functional / Pricing | The vehicle Options page is open and an alternative rate is available. | An available rate other than the currently selected rate. | 1. Identify an alternative rate. 2. Select it. 3. Open the booking summary. | The summary must display the selected rate name, and the vehicle total must match the price displayed for that rate on the Options page. Basis: direct comparison of the selected rate's displayed price and the summary vehicle price. | Yes |
| TC18-A | Verify the booking summary when no optional extras are selected. | Functional / Pricing | The vehicle Options page is open. | No manually selected optional extras. | 1. Leave optional extras unselected. 2. Open the booking summary. | No manually selected optional extras must appear. The mandatory Option row must remain present. The total must equal the vehicle total plus the displayed option-row totals. Basis: selected extras and the individual amounts displayed in the summary. | Yes |
| TC18-B | Verify that selecting one optional extra adds the correct item and price to the summary. | Functional / Pricing | The vehicle Options page is open and Snow Chain is available. | Snow Chain. | 1. Read the Snow Chain price on the Options page. 2. Select Snow Chain. 3. Open the booking summary. | Snow Chain must appear exactly once. Its summary price must match its Options page price. Basis: direct comparison of the Snow Chain price displayed on both pages. | Yes |
| TC18-C | Verify that selecting all tested optional extras adds each item with its correct price. | Functional / Pricing | The vehicle Options page is open and all three tested extras are available. | Snow Chain, Child Seat, Driver. | 1. Read each extra's displayed price. 2. Select all three extras. 3. Open the booking summary. 4. Compare each summary row with its captured Options page price. | All three extras must appear in the summary. Each individual summary price must match its corresponding Options page price. The total must equal the vehicle total plus all displayed option-row totals. Basis: individual price comparisons and the summary total calculation. | Yes |
| TC19 | Verify invalid coupon handling without changing the booking total. | Negative / Validation | The booking summary is open. | Coupon code: `INVALID999`. | 1. Record the original total. 2. Enter the invalid coupon code. 3. Apply the coupon. 4. Read the total again. | The message **Error, Coupon not found** must appear. The total must remain unchanged. Basis: the application’s invalid-coupon response and comparison of the total before and after applying the code. | Yes |
| TC20 | Verify that changing optional extras updates the booking summary. | Functional / State Management | The vehicle Options page is open. | First select Snow Chain; then replace it with Child Seat. | 1. Select Snow Chain. 2. Open the summary. 3. Return to Options. 4. Unselect Snow Chain. 5. Select Child Seat. 6. Open the summary again. | Snow Chain must no longer appear, and Child Seat must appear. Child Seat's summary price must match its Options page price. The total must reflect the currently selected options. Basis: the final checkbox selections, individual Child Seat price comparison, and summary totals. | Yes |

## Test Execution Summary

| Test Case | Description | Result |
|---|---|---|
| TC16 | Default rate and rental duration | Passed |
| TC17 | Alternative rate plan | Passed |
| TC18-A | No optional extras | Passed |
| TC18-B | One optional extra | Passed |
| TC18-C | All tested optional extras | Passed |
| TC19 | Invalid coupon validation | Passed |
| TC20 | Changing optional extras | Passed |

**Total:** 7 tests passed.

## How to Run

Run all Module 4 pricing tests in Chromium:

```powershell
npx playwright test tests/options-pricing.spec.ts --project=chromium
```

Run the complete Chromium test suite:

```powershell
npx playwright test --project=chromium
```

Run TypeScript type checking:

```powershell
npx tsc --noEmit
```

Open the Playwright HTML report:

```powershell
npx playwright show-report
```

## Scope Restrictions

- Tests stop at the booking summary page.
- No customer information is entered.
- The final **CONFIRM ORDER** button is not clicked.
- No booking is completed or submitted.
- Tests cover only the selected rate and the optional extras specified in this module.
