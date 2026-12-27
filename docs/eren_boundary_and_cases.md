# Module 2: Date, Time & Office-Hours Rules — Boundary & Negative Cases (`TC06`–`TC10`)

**Project:** VikRentCar (Group G12)  
**Test file:** `tests/datetime-validation.spec.ts`  
**Component object:** `pages/DateTimeComponent.ts`  
**Browser:** Chromium  
**Result:** 8 tests passed (6 passing checks + 2 known-bug checks reported as *expected to fail*; run of 23/12/2026)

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

All dates are relative to the day the suite runs (`buildCalendarDate(daysFromToday)` from `utils/dateUtils.ts`), so the tests never fall into the past. `findWeekdayOffset()` (also in `utils/dateUtils.ts`) moves a date forward to the next weekday when a weekday-only rule is tested.

| Boundary | Invalid side | Valid side(s) |
| :--- | :--- | :--- |
| Earliest pick-up day | Yesterday (`Today − 1`) | Today |
| Earliest drop-off day (pick-up = `Today + 10`) | `Today + 9` | `Today + 10` (same day), `Today + 11` |
| Minimum rental duration (same day, 10:00 pick-up) | 0 min (`10:00 → 10:00`), negative (`15:00 → 10:00`) | +15 min (`10:00 → 10:15`) → billed as `1 day` |
| Full-day rental (24 h) | — | `10:00 → 10:00` next day → `1 day` (TC06) |
| Weekday opening time | `08:15` | `08:30` |
| Weekday closing time | `21:15` | `21:00` |

## 3. Test Cases

| Test ID | Objective | Category | Test data | Steps | Expected result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC06** `@smoke` | Full-day (24 h) rental at London Airport | Positive / Boundary (duration) | London Airport; pick-up first Mon–Thu ≥ `Today + 7` at `10:00`; drop-off next day `10:00` | 1. Choose location, dates and times.<br>2. Search. | Cars step opens, no `p.err`, banner shows `London Airport` for both offices, both dates and `10:00`, duration `.vrc-itinerary-duration` = `1 day`, cars are listed. | Passed |
| **TC07** | Calendar minimum-date boundaries | Boundary | Yesterday, Today, `Today + 9/10/11` | 1. Open pick-up calendar.<br>2. Check yesterday and today.<br>3. Pick `Today + 10`.<br>4. Open drop-off calendar and check `+9`, `+10`, `+11`.<br>5. Choose `+10`. | Yesterday is `ui-state-disabled` (no link); today is selectable. In the drop-off calendar `Today + 9` is disabled, `Today + 10` and `Today + 11` are selectable; `Today + 10` can be set as drop-off. | Passed |
| **TC08** | Same day, drop-off time earlier than pick-up time | Negative | Weekday ≥ `Today + 10`; `15:00 → 10:00` same day | 1. Choose the same date twice.<br>2. Set times.<br>3. Search. | Search is rejected with `p.err` = *"Drop Off Date previous to Pickup"*; 0 `.car_result`; no itinerary summary. | Passed |
| **TC09** | 0 min vs. +15 min minimum duration | Boundary & Negative | Weekday ≥ `Today + 10`; `10:00 → 10:00`, then `10:00 → 10:15` | 1. Check minute options.<br>2. Search with 0 min.<br>3. Reload, search with +15 min. | Minute options are `00, 15, 30, 45`. 0 min is rejected with *"Drop Off Date previous to Pickup"* and 0 cars. +15 min is accepted: times `10:00 / 10:15`, duration `1 day`, cars listed. | Passed |
| **TC10-A** | Opening time `08:30` (valid boundary) | Boundary | Mon–Thu ≥ `Today + 10`; `08:30 → 08:30` next day | Search. | Accepted, `1 day`, cars listed. | Passed |
| **TC10-B** | Closing time `21:00` (valid boundary) | Boundary | Mon–Thu ≥ `Today + 10`; `21:00 → 21:00` next day | Search. | Accepted, `1 day`, cars listed. | Passed |
| **TC10-C** | `08:15` (15 min before opening) | Boundary / Negative | Mon–Thu ≥ `Today + 10`; `08:15 → 08:15` next day | Search. | **Expected:** rejected with an office-hours message (`p.err`), 0 cars. **Actual:** accepted, no warning, no surcharge → **BUG-01**. | Expected to fail (`test.fail`) |
| **TC10-D** | `21:15` (15 min after closing) | Boundary / Negative | Mon–Thu ≥ `Today + 10`; `21:15 → 21:15` next day | Search. | **Expected:** rejected with an office-hours message, 0 cars. **Actual:** accepted → **BUG-01**. | Expected to fail (`test.fail`) |

> TC10-C and TC10-D keep the rule printed on the site as the expected result. They are marked with Playwright's `test.fail()` after the search has finished, so the suite stays green while the bug exists and the tests will report a change as soon as the application starts enforcing the rule.

## 4. Defects Found

Full reports are in the team's consolidated list, [`docs/bug_report.md`](bug_report.md). The defects related to this module:

| ID | Title | Link to this module |
| :--- | :--- | :--- |
| **BUG-01** | Displayed weekday office hours are not enforced | Found by TC10-C and TC10-D (`08:15` / `21:15` accepted on a weekday) |
| **BUG-02** | Florence Airport Saturday hours (07:00–12:00) contradict the footer | Also reported by Meriç as F1. Confirmed here at `21:00`. TC06, TC08–TC10 use `findWeekdayOffset()` so they never run on a Saturday |

## 5. Scope Restrictions

- Tests stop on the search result (Cars) step; no vehicle is booked.
- No customer data is entered and no booking, email or payment is submitted (*Stop before submitting a booking*).
