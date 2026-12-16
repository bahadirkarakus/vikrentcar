# Module 4: Options & Pricing Test Cases

**Project:** VikRentCar  
**Test file:** `tests/options-pricing.spec.ts`  
**Page Object:** `pages/BookingSummaryPage.ts`  
**Browser:** Chromium  
**Test status:** 7 passed

## Test Environment

- Application: VikRentCar Demo
- Pickup location: Florence Airport
- Rental duration: 3 days
- Pickup time: 10:00
- Drop-off time: 10:00
- Vehicle: First available vehicle
- Automation framework: Playwright with TypeScript

## TC16 – Default Rate and No Manually Selected Extras

**Objective:** Verify that the booking summary displays the default rate and correct pricing when no optional extras are manually selected.

**Steps:**
1. Search for a vehicle at Florence Airport.
2. Set the rental period to 3 days.
3. Select the first available vehicle.
4. Keep the default rate selected.
5. Do not select optional extras.
6. Navigate to the booking summary.

**Expected Results:**
- The default rate is displayed as "No Refundable".
- The rental duration is displayed as 3 days.
- No manually selected optional extras appear.
- The total price equals the vehicle total plus any mandatory option charges.

## TC17 – Selecting an Alternative Rate Plan

**Objective:** Verify that selecting an alternative rate plan updates the booking summary.

**Steps:**
1. Open the vehicle options page.
2. Identify an available rate plan other than the currently selected one.
3. Select the alternative rate plan.
4. Navigate to the booking summary.

**Expected Results:**
- The selected alternative rate is displayed.
- The vehicle price in the summary matches the selected rate price.
- The booking summary reflects the updated selection.

## TC18 – Optional Extras and Pricing

### Scenario A: No Optional Extras

**Objective:** Verify the summary when no optional extras are selected.

**Steps:**
1. Open the vehicle options page.
2. Leave all optional extras unselected.
3. Navigate to the booking summary.

**Expected Results:**
- No optional extras are displayed.
- Any mandatory option remains included.
- The total price calculation is correct.

### Scenario B: One Optional Extra

**Objective:** Verify that selecting one optional extra updates the summary.

**Steps:**
1. Open the vehicle options page.
2. Select Snow Chain.
3. Navigate to the booking summary.

**Expected Results:**
- Snow Chain appears in the booking summary.
- Its price is included in the extras total.
- The overall total is calculated correctly.

### Scenario C: All Available Optional Extras

**Objective:** Verify that selecting all available optional extras updates the summary and total price.

**Steps:**
1. Open the vehicle options page.
2. Select Snow Chain, Child Seat, and Driver.
3. Navigate to the booking summary.

**Expected Results:**
- All three selected extras appear in the summary.
- Their prices are included in the total.
- The overall total is calculated correctly.

## TC19 – Invalid Coupon Validation

**Objective:** Verify that an invalid coupon code displays an error and does not reduce the booking total.

**Steps:**
1. Navigate to the booking summary.
2. Record the original total price.
3. Enter the coupon code `INVALID999`.
4. Apply the coupon.

**Expected Results:**
- The error message "Error, Coupon not found" is displayed.
- The coupon is not applied.
- The total price remains unchanged.

## TC20 – Changing Optional Extras

**Objective:** Verify that changing selected extras removes the previously selected extra from the booking summary.

**Steps:**
1. Open the vehicle options page.
2. Select Snow Chain.
3. Navigate to the booking summary.
4. Return to the Options page.
5. Unselect Snow Chain.
6. Select Child Seat.
7. Navigate to the booking summary again.

**Expected Results:**
- Snow Chain is no longer displayed.
- Child Seat appears in the summary.
- The total price reflects the updated selection.
- Previously removed extras are not retained.

## Test Execution Summary

| Test Case | Description | Result |
|---|---|---|
| TC16 | Default rate and no manually selected extras | Passed |
| TC17 | Alternative rate plan | Passed |
| TC18-A | No optional extras | Passed |
| TC18-B | One optional extra | Passed |
| TC18-C | All available optional extras | Passed |
| TC19 | Invalid coupon validation | Passed |
| TC20 | Changing optional extras | Passed |

**Total:** 7 tests passed.

## Scope Restrictions

- Tests stop at the booking summary page.
- No customer information is entered.
- The final "CONFIRM ORDER" button is not clicked.
- No booking is completed or submitted.