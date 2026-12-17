# Module 2: Date, Time & Office-Hours Rules — Boundary & Negative Cases (`TC06`–`TC10`)

**Project:** VikRentCar (Group G12)  
**Test file:** `tests/datetime-validation.spec.ts`  
**Component object:** `pages/DateTimeComponent.ts`  
**Browser:** Chromium  
**Result:** 8 tests passed (6 passing checks + 2 known-bug checks reported as *expected to fail*)

---

## 1. Rules Under Test

| Rule | Source (basis for expected result) |
| :--- | :--- |
| Past days cannot be selected in the calendar | Displayed UI: `td.ui-state-disabled` cells in `#ui-datepicker-div` |
| Drop-off date cannot be before the pick-up date | Displayed UI: drop-off calendar disables days before pick-up |
| Drop-off date/time must be after pick-up date/time | Displayed error `p.err`: *"Drop Off Date previous to Pickup"* |
| Times are chosen in 15-minute steps (`00 / 15 / 30 / 45`) | Minute selects `pickupm` / `releasem` |
| Weekday office hours `Monday - Friday: 08:30 - 21:00` | Text printed in the site footer |

## 2. Boundary Values Used

All dates are relative to the day the suite runs (`buildCalendarDate(daysFromToday)` from `utils/dateUtils.ts`), so the tests never fall into the past. `findWeekdayOffset()` moves a date forward to the next weekday when a weekday-only rule is tested.

| Boundary | Invalid side | Valid side(s) |
| :--- | :--- | :--- |
| Earliest pick-up day | Yesterday (`Today − 1`) | Today |
| Earliest drop-off day (pick-up = `Today + 10`) | `Today + 9` | `Today + 10` (same day), `Today + 11` |
| Minimum rental duration (same day, 10:00 pick-up) | 0 min (`10:00 → 10:00`), negative (`15:00 → 10:00`) | +15 min (`10:00 → 10:15`) → billed as `1 day` |
| Minimum full-day rental | — | `08:30 → 08:30` next day → `1 day` |
| Weekday opening time | `08:15` | `08:30` |
| Weekday closing time | `21:15` | `21:00` |

## 3. Test Cases

| Test ID | Objective | Category | Test data | Steps | Expected result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC06** `@smoke` | 1-day rental at the weekday opening-time boundary | Positive / Boundary | Florence Airport; pick-up first weekday ≥ `Today + 7` at `08:30`; drop-off next day `08:30` | 1. Choose dates/times.<br>2. Search. | Cars step opens, no `p.err`, banner shows both dates and `08:30`, duration `.vrc-itinerary-duration` = `1 day`, cars are listed. | Passed |
| **TC07** | Calendar minimum-date boundaries | Boundary | Yesterday, Today, `Today + 9/10/11` | 1. Open pick-up calendar.<br>2. Check yesterday and today.<br>3. Pick `Today + 10`.<br>4. Open drop-off calendar and check `+9`, `+10`, `+11`.<br>5. Choose `+10`. | Yesterday is `ui-state-disabled` (no link); today is selectable. In the drop-off calendar `Today + 9` is disabled, `Today + 10` and `Today + 11` are selectable; `Today + 10` can be set as drop-off. | Passed |
| **TC08** | Same day, drop-off time earlier than pick-up time | Negative | Weekday ≥ `Today + 10`; `15:00 → 10:00` same day | 1. Choose the same date twice.<br>2. Set times.<br>3. Search. | Search is rejected with `p.err` = *"Drop Off Date previous to Pickup"*; 0 `.car_result`; no itinerary summary. | Passed |
| **TC09** | 0 min vs. +15 min minimum duration | Boundary & Negative | Weekday ≥ `Today + 10`; `10:00 → 10:00`, then `10:00 → 10:15` | 1. Check minute options.<br>2. Search with 0 min.<br>3. Reload, search with +15 min. | Minute options are `00, 15, 30, 45`. 0 min is rejected with *"Drop Off Date previous to Pickup"* and 0 cars. +15 min is accepted: times `10:00 / 10:15`, duration `1 day`, cars listed. | Passed |
| **TC10-A** | Opening time `08:30` (valid boundary) | Boundary | Mon–Thu ≥ `Today + 10`; `08:30 → 08:30` next day | Search. | Accepted, `1 day`, cars listed. | Passed |
| **TC10-B** | Closing time `21:00` (valid boundary) | Boundary | Mon–Thu ≥ `Today + 10`; `21:00 → 21:00` next day | Search. | Accepted, `1 day`, cars listed. | Passed |
| **TC10-C** | `08:15` (15 min before opening) | Boundary / Negative | Mon–Thu ≥ `Today + 10`; `08:15 → 08:15` next day | Search. | **Expected:** rejected with an office-hours message (`p.err`), 0 cars. **Actual:** accepted, no warning, no surcharge → **BUG-01**. | Expected to fail (`test.fail`) |
| **TC10-D** | `21:15` (15 min after closing) | Boundary / Negative | Mon–Thu ≥ `Today + 10`; `21:15 → 21:15` next day | Search. | **Expected:** rejected with an office-hours message, 0 cars. **Actual:** accepted → **BUG-01**. | Expected to fail (`test.fail`) |

> TC10-C and TC10-D keep the rule printed on the site as the expected result. They are marked with Playwright's `test.fail()`, so the suite stays green while the bug exists and the tests will report a change as soon as the application starts enforcing the rule.

## 4. Defects Found

### BUG-01 — Displayed weekday office hours are not enforced
- **Severity:** Medium (customers can book pick-ups/returns when the office is closed according to the page)
- **Steps:** Florence Airport, pick-up on a weekday at `08:15` (or `21:15`), drop-off next weekday same time → Search.
- **Expected:** Error or warning that the office is open `08:30 - 21:00` on weekdays (or an out-of-hours fee).
- **Actual:** The search is accepted and vehicles are listed with the normal price. Times far outside the hours (`06:45`, `23:45`) are also accepted. Same result at Paris Place and London Airport.

### BUG-02 — Saturday hours at Florence Airport contradict the footer (observation)
- **Steps:** Florence Airport, pick-up (or drop-off) on a **Saturday** at `21:00`.
- **Expected (footer):** `Saturday - Sunday: 08:30 - 22:00` → `21:00` should be allowed.
- **Actual:** Rejected with *"The agency Florence Airport is open from 07:00 to 12:00"*. The location's real Saturday rule (`07:00 - 12:00`) differs from the hours printed on the page. Not automated; the TC06/TC10 tests avoid Saturdays with `findWeekdayOffset()` for this reason.

## 5. Scope Restrictions

- Tests stop on the search result (Cars) step; no vehicle is booked.
- No customer data is entered and no booking, email or payment is submitted (*Stop before submitting a booking*).
