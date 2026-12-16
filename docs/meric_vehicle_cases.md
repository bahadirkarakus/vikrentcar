# Group G12 — Module 3 Test Cases (`TC11`–`TC15`): Vehicle Listing, Filtering & Data-Driven Search

*Prepared by: Meriç Araç (220302510)*

---

## 1. Module Scope

- **Workflow stage covered:** Stage 3, *Vehicle Availability & Fleet Selection* (the **Cars** step of the step bar).
- **Page under test:** the search results page reached after a valid search on `https://vikwp.com/demo/vikrentcar/`.
- **Automation artifacts:**
  - Page Object: `pages/VehicleResultsPage.ts`
  - Test spec: `tests/vehicle-selection.spec.ts`
  - Data-driven input: `test-data/searchScenarios.json` (3 rows)
- **Safety limit:** tests stop on the **Options** step. The `Book now` button is never clicked, so no booking is created on the shared demo.
- **Observed UI behaviour used as the basis for expected results:**
  - The `Cars Found: X` counter (`p.vrcarsfound`) reflects the number of listed vehicles and updates live when filters change.
  - Characteristic filters (`.vrc-searchfilter-characteristic`) show a `(N)` counter for each characteristic. They use **AND** logic: a vehicle stays visible only if it has every checked characteristic. Non-matching cards are hidden, not removed from the page.
  - Clicking `Continue` on a card moves the step bar to `Options` and shows the heading `Rental <car name> for <N> Days`.
  - Prices are printed with a `€` sign and a thousands separator, for example `€ 1,800.00`.

---

## 2. Test Cases

| Test ID | Feature / Objective | Category | Preconditions | Test Data | Steps | Expected Result & Basis | Automated |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC11** | Select the first available vehicle and reach the Options step | Positive / **Smoke** | Entry page loaded | Location: `Florence Airport`; Pickup: `Today + 10d` `10:00`; Drop Off: `Today + 13d` `10:00`; Category: `Any` | 1. Perform the search.<br>2. Read the name of the first vehicle card (`h4.vrc-car-name`).<br>3. Click its `Continue` button (`input.booknow`).<br>4. **Stop** (do not click `Book now`). | Active step in `ol.vrc-stepbar` becomes `Options`; the page shows `Rental <selected car name>` and `for 3 Days`. *(Displayed workflow step & selected vehicle)* | Yes (`@smoke`) |
| **TC12** | Consistency between the `Cars Found` counter, the vehicle cards and their prices | Positive / Data consistency | Entry page loaded | Location: `Florence Airport`; `Today + 11d` → `Today + 14d`, `10:00` | 1. Perform the search.<br>2. Read `Cars Found: X`.<br>3. Count `.car_result` cards.<br>4. For each card, read `.car_cost .vrc_price`. | `X > 0` and the number of cards equals `X`; every card shows a price containing `€` whose value is `> 0` (`€ 1,800.00` is read as 1800). *(Displayed counter & price labels)* | Yes |
| **TC13** | One characteristic filter hides non-matching vehicles; unchecking restores the list | Positive / Extra interaction | Results page with all vehicles listed | Location: `Florence Airport`; `Today + 12d` → `Today + 15d`, `10:00`; a filter whose `(N)` is between 1 and total − 1 | 1. Perform the search and note the total.<br>2. Check the filter.<br>3. Count visible cards and read `Cars Found`.<br>4. Uncheck the filter. | After checking: exactly `N` cards are visible and `Cars Found` shows `N`; hidden cards stay in the DOM. After unchecking: all cards are visible again and `Cars Found` returns to the total. *(Filter counter `(N)` shown next to each filter)* | Yes |
| **TC14** | Incompatible characteristic filters leave 0 vehicles without breaking the page | **Negative** / Restrictive | Results page with all vehicles listed | Location: `Florence Airport`; `Today + 13d` → `Today + 16d`, `10:00`; the two rarest filters that no single vehicle has together (on the demo: two `(1)` filters) | 1. Perform the search.<br>2. Check the first filter (its `N` cards remain).<br>3. Check the second filter.<br>4. Uncheck both. | With both filters checked: 0 visible cards, `Cars Found: 0`, the step bar is still shown with `Cars` active, and there are no JavaScript errors. After unchecking: the full list returns. *(AND logic of the filters)* | Yes |
| **TC15** | Data-driven search: location, duration and category filter for several inputs | Positive / **Data-driven** (parameterised) | Entry page loaded | `test-data/searchScenarios.json`:<br>DD1 `Florence Airport` + `City Car`, 2 days, `09:00`<br>DD2 `Paris Place` + `Large`, 3 days, `11:30`<br>DD3 `Florence Airport` + `Suv`, 5 days, `14:15` | For each row:<br>1. Perform the search with the row's location, dates, times and category.<br>2. Check the itinerary banner.<br>3. Check every visible vehicle's category. | For each row: pickup and drop-off location equal the row's location; dates are shown as `DD/MM/YYYY`; duration shows the row's `N days`; `Cars Found > 0` and equals the visible cards; every visible card's category equals the selected category. *(Search form & category filter rules)* | Yes (3 runs) |

---

## 3. How to Run

```bash
npx playwright test tests/vehicle-selection.spec.ts --project=chromium   # all Module 3 tests
npm run test:smoke                                                        # includes TC11
npx playwright test tests/vehicle-selection.spec.ts --project=firefox    # second browser
```
