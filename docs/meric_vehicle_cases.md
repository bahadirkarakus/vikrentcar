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
| **TC11** | Select the first available vehicle and reach the Options step | Positive / **Smoke** | Entry page loaded | Location: `Florence Airport`; Pickup & Drop Off: 3-day weekday window ≥ `Today + 10d` (`getFutureRentalWindow(10, 3)`) at `10:00`; Category: `Any` | 1. Perform the search.<br>2. Read the name of the first vehicle card (`h4.vrc-car-name`).<br>3. Click its `Continue` button (`input.booknow`).<br>4. **Stop** (do not click `Book now`). | Active step in `ol.vrc-stepbar` becomes `Options`; the page shows `Rental <selected car name>` and `for 3 Days`. *(Displayed workflow step & selected vehicle)* | Yes (`@smoke`) |
| **TC12** | Consistency between the `Cars Found` counter, the vehicle cards and their prices | Positive / Data consistency | Entry page loaded | Location: `Florence Airport`; 3-day weekday window ≥ `Today + 11d` (`getFutureRentalWindow(11, 3)`) at `10:00` | 1. Perform the search.<br>2. Read `Cars Found: X`.<br>3. Count `.car_result` cards.<br>4. For each card, read `.car_cost .vrc_price`. | `X > 0` and the number of cards equals `X`; every card shows a price containing `€` whose value is `> 0` (`€ 1,800.00` is read as 1800). *(Displayed counter & price labels)* | Yes |
| **TC13** | One characteristic filter hides non-matching vehicles; unchecking restores the list | Positive / Extra interaction | Results page with all vehicles listed | Location: `Florence Airport`; 3-day weekday window ≥ `Today + 12d` (`getFutureRentalWindow(12, 3)`) at `10:00`; a filter whose `(N)` is between 1 and total − 1 | 1. Perform the search and note the total.<br>2. Check the filter.<br>3. Count visible cards and read `Cars Found`.<br>4. Uncheck the filter. | After checking: exactly `N` cards are visible and `Cars Found` shows `N`; hidden cards stay in the DOM. After unchecking: all cards are visible again and `Cars Found` returns to the total. *(Filter counter `(N)` shown next to each filter)* | Yes |
| **TC14** | Incompatible characteristic filters leave 0 vehicles without breaking the page | **Negative** / Restrictive | Results page with all vehicles listed | Location: `Florence Airport`; 3-day weekday window ≥ `Today + 13d` (`getFutureRentalWindow(13, 3)`) at `10:00`; the two rarest filters that no single vehicle has together (on the demo: two `(1)` filters) | 1. Perform the search.<br>2. Check the first filter (its `N` cards remain).<br>3. Check the second filter.<br>4. Uncheck both. | With both filters checked: 0 visible cards, `Cars Found: 0`, the step bar is still shown with `Cars` active, and there are no JavaScript errors. After unchecking: the full list returns. *(AND logic of the filters)* | Yes |
| **TC15** | Data-driven search: location, duration and category filter for several inputs | Positive / **Data-driven** (parameterised) | Entry page loaded; pickup and drop-off dates are moved forward so both fall on Monday–Friday (see Finding F1) | `test-data/searchScenarios.json`:<br>DD1 `Florence Airport` + `City Car`, 2 days, `09:00`<br>DD2 `Paris Place` + `Large`, 3 days, `11:30`<br>DD3 `Florence Airport` + `Suv`, 5 days, `14:15` | For each row:<br>1. Perform the search with the row's location, dates, times and category.<br>2. Check the itinerary banner.<br>3. Check every visible vehicle's category. | For each row: pickup and drop-off location equal the row's location; dates are shown as `DD/MM/YYYY`; duration shows the row's `N days`; `Cars Found > 0` and equals the visible cards; every visible card's category equals the selected category. *(Search form & category filter rules)* | Yes (3 runs) |

---

## 3. Findings

Team-wide defect IDs are listed in [`docs/bug_report.md`](bug_report.md): F1 = **BUG-02**, F2 = **BUG-03**.

### F1 (= BUG-02) — Florence Airport Saturday hours contradict the footer

| Field | Detail |
| :--- | :--- |
| **Found by** | TC15 [DD3] (Florence Airport, Suv, 5 days, `14:15`) failed when the run date put the pickup on a Saturday |
| **Steps to reproduce** | Search Florence Airport with pickup **Saturday 09/01/2027 14:15** and drop-off Thursday 14/01/2027 14:15. Also reproducible with a weekday pickup and a **Saturday drop-off** at `14:15` (e.g. 04/01/2027 → 09/01/2027) |
| **Actual result** | The search is rejected with the message `The agency Florence Airport is open from 07:00 to 12:00` and no vehicles are listed |
| **Expected result (per displayed UI)** | The site footer states `Saturday - Sunday: 08:30 - 22:00`, so a `14:15` Saturday pickup/drop-off should be accepted |
| **Scope checked** | Saturday `11:45` at Florence Airport → accepted. Sunday `14:15` at Florence Airport → accepted. Saturday `11:30` at Paris Place → accepted. So the restriction is specific to **Florence Airport on Saturdays** |
| **Classification** | Inconsistency between the displayed opening hours and the location-specific hours enforced by the search (documentation/UI defect, or a missing per-location hours notice on the search form) |
| **Test impact & fix** | The defect made TC15 date-dependent (it failed only on days where `today + 22` or its drop-off was a Saturday). TC15 tests the category filter, not opening hours, so `getWeekdayRentalWindow()` in the spec now shifts the dates until pickup and drop-off are both weekdays. Simulated over every run date for one year: 0 weekend dates selected |

### F2 (= BUG-03) — Paris Place is closed on Sundays, not shown in the displayed opening hours

| Field | Detail |
| :--- | :--- |
| **Found by** | TC15 [DD2] (Paris Place, Large, 3 days) timed out on 17/12/2026: the drop-off date `today + 24` = **Sunday 10/01/2027** could not be clicked in the calendar |
| **Steps to reproduce** | Search Paris Place with pickup Thursday 07/01/2027 11:30 and drop-off **Sunday 10/01/2027** 11:30 |
| **Actual result** | The Sunday is not selectable in the date picker; submitting it directly returns `Error, the location Paris Place is closed on the 10/01/2027. Please select a different date` |
| **Expected result (per displayed UI)** | The footer states `Saturday - Sunday: 08:30 - 22:00` and gives no notice that Paris Place is closed on Sundays |
| **Classification** | Same class as F1: location-specific closing days are enforced but not shown in the displayed opening hours |
| **Test impact & fix** | Covered by the same weekday-only date window used for F1 |

> **Note for Module 1 (resolved):** F2 also affected TC05 (Paris Place, `today + 14` → `today + 17`) whenever its drop-off fell on a Sunday (e.g. a run on 17/12/2026 gave Sunday 03/01/2027). This was fixed on 17/12/2026: `getFutureRentalWindow()` in `utils/dateUtils.ts` now moves every rental window to Monday–Friday, so TC05 no longer depends on the run date.

### Test stability note

On 17/12/2026 the public demo responded slowly and single tests took about 30 s, which hit Playwright's default 30 s test timeout (TC14 timed out). Module 3 now uses a 90 s per-test timeout (`test.describe.configure({ timeout: 90_000 })`); assertion timeouts are unchanged.

---

## 4. How to Run

```bash
npx playwright test tests/vehicle-selection.spec.ts --project=chromium   # all Module 3 tests
npm run test:smoke                                                        # includes TC11
npx playwright test tests/vehicle-selection.spec.ts --project=firefox    # second browser
```
