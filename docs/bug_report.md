# Group G12 — Consolidated Defect List (VikRentCar Demo)

Single list of the defects found by the automated suite. Module documents refer to these IDs.

**Application:** `https://vikwp.com/demo/vikrentcar/`  
**Basis for expected results:** the opening hours printed in the site footer:

```text
Monday - Friday: 08:30 - 21:00
Saturday - Sunday: 08:30 - 22:00
```

**Assumption:** the footer gives one general schedule and no branch exceptions, so we assume it applies to all three offices. This was not confirmed with the site owner.

**BUG-02 and BUG-03:** both were first seen when earlier runs of TC15 and TC05 used weekend dates. These tests now use Monday - Friday dates only and pass; the bugs are reproduced manually with the steps below.

## Summary

| ID | Title | Location / day | Severity | Found by (test) | Reported by | Earlier notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | Displayed weekday office hours are not enforced | All locations, Mon–Fri | Medium | TC10-C, TC10-D | Eren | Eren BUG-01 |
| **BUG-02** | Florence Airport Saturday hours (07:00–12:00) contradict the footer | Florence Airport, Saturday | Medium | TC15 [DD3], exploratory (TC10 design) | Meriç, Eren | Meriç F1, Eren BUG-02 |
| **BUG-03** | Paris Place is closed on Sundays, not shown in the displayed hours | Paris Place, Sunday | Low | TC15 [DD2], TC05 | Meriç | Meriç F2 |

All three are the same kind of problem: the opening hours that the search actually enforces do not match the hours shown to the customer. BUG-01 is *more permissive* than the displayed rule. BUG-02 and BUG-03 are *more restrictive* than the displayed rule.

---

## BUG-01 — Displayed weekday office hours are not enforced

| Field | Detail |
| :--- | :--- |
| **Found by** | TC10-C and TC10-D (`tests/datetime-validation.spec.ts`), office-hours boundary table |
| **Steps to reproduce** | 1. Open the entry page.<br>2. Florence Airport; pick-up on a weekday (Mon–Thu) at `08:15`; drop-off the next weekday at `08:15`.<br>3. Search. Repeat with `21:15`. |
| **Actual result** | The search is accepted, vehicles are listed with the normal price; no warning and no out-of-hours fee. Times far outside the hours (`06:45`, `23:45`) are accepted too. Same at Paris Place and London Airport. |
| **Expected result** | `08:15` and `21:15` are outside `Monday - Friday: 08:30 - 21:00`, so the search should be rejected with an office-hours message. |
| **Valid boundaries** | `08:30` and `21:00` are accepted (TC10-A, TC10-B pass). |
| **Test handling** | TC10-C and TC10-D keep the expected rule and are marked with Playwright `test.fail()`, so the suite stays green while the defect exists. `test.fail()` is set only after the search has finished, so other problems are still reported as failures. |

## BUG-02 — Florence Airport Saturday hours contradict the footer

| Field | Detail |
| :--- | :--- |
| **Found by** | TC15 [DD3] (Florence Airport, Suv, `14:15`) failed when the pick-up fell on a Saturday; confirmed during TC10 exploration at `21:00` |
| **Steps to reproduce** | Florence Airport; pick-up **Saturday** at `14:15` (or `21:00`), drop-off a later weekday → Search. Also reproducible with a weekday pick-up and a **Saturday drop-off**. |
| **Actual result** | Rejected with `The agency Florence Airport is open from 07:00 to 12:00`; no vehicles listed. |
| **Expected result** | Footer says `Saturday - Sunday: 08:30 - 22:00`, so `14:15` and `21:00` on Saturday should be accepted. |
| **Scope checked** | Saturday `11:45` at Florence Airport → accepted. Sunday `14:15` at Florence Airport → accepted. Saturday `11:30` at Paris Place → accepted. The restriction is specific to Florence Airport on Saturdays. |
| **Test handling** | Tests that are not about opening hours use weekday-only dates (`getFutureRentalWindow()` and `findWeekdayOffset()` in `utils/dateUtils.ts`). |

## BUG-03 — Paris Place is closed on Sundays, not shown in the displayed hours

| Field | Detail |
| :--- | :--- |
| **Found by** | TC15 [DD2] (Paris Place, Large) timed out when the drop-off fell on a Sunday; the same affected TC05 |
| **Steps to reproduce** | Paris Place; pick-up Thursday 07/01/2027 `11:30`, drop-off **Sunday 10/01/2027** `11:30`. |
| **Actual result** | The Sunday cannot be selected in the calendar; submitting it directly returns `Error, the location Paris Place is closed on the 10/01/2027. Please select a different date`. Confirmed for Sundays 03/01, 10/01 and 17/01/2027. |
| **Expected result** | Footer says `Saturday - Sunday: 08:30 - 22:00` and gives no notice that Paris Place is closed on Sundays. |
| **Severity note** | Low: the calendar blocks the day, so no invalid booking is possible, but the displayed information is wrong. |
| **Test handling** | Covered by the same weekday-only date windows as BUG-02. |
