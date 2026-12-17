# Group G12 — Scope Definition & Module 1 Test Cases (`TC01`–`TC05`)

*Prepared by: Fatih Bahadır Karakuş (220302370)*

---

## 1. Testing Scope, Users, Risks & Exclusions (Report Section 2)

- **Target Application:** VikRentCar Public Demo (`https://vikwp.com/demo/vikrentcar/`)
- **Target Users:** Prospective car-rental customers browsing branch offices, checking vehicle availability across rental dates/times, comparing categories/rates, and reviewing total rental costs prior to booking.
- **Selected Related Workflow Stages (4 Stages):**
  1. **Search & Location Selection:** Choosing Pick-up/Drop-off offices (`Florence Airport`, `Paris Place`, `London Airport`), same-location return enforcement, and category pre-filtering.
  2. **Date/Time & Office-Hours Validation:** Selecting calendar dates (`DD/MM/YYYY`), 15-minute time increments, minimum rental duration, and office-hour boundaries (`Mon–Fri: 08:30–21:00`, `Sat–Sun: 08:30–22:00`).
  3. **Vehicle Availability & Fleet Selection:** Inspecting available vehicles, passenger/characteristic filters, daily vs. total base pricing, and advancing to rate/options configuration.
  4. **Rates, Optional Extras & Price Summary:** Selecting rate plans and optional add-ons (e.g., child seats, GPS/insurance) and verifying computed price totals in the booking summary step.
- **Main Risks:**
  - Out-of-hours or reversed date/time selections allowing invalid search requests or miscalculating rental day counts.
  - Desynchronized Pick-up and Drop-off location controls permitting unsupported one-way branch combinations.
  - Incorrect multi-day or optional-extra price aggregation before customer checkout.
  - Dynamic DOM element IDs on the entry widget (`pickupdatemod<N>`) causing brittle UI automation if ID-based selectors are used instead of semantic/attribute locators.
- **Exclusions:**
  - Final booking submission (`Stop before submitting a booking`), payment gateway processing, customer email/SMS notifications, backend WordPress admin configuration, and load/security/penetration testing.
- **Basis for Expected Results:**
  - **Displayed UI Rules:** Opening hours printed in the site footer (`Mon–Fri: 08:30–21:00`, `Sat–Sun: 08:30–22:00`), disabled calendar past-date states, disabled non-matching Drop-off `<option>` elements, and itemised rate/extra prices displayed on screen.
  - **Project Assignment Rules:** SE302 Websites specification (*"Choose times within displayed office hours. Stop before submitting a booking."*).

---

## 2. Module 1 Test Cases (`TC01`–`TC05`)

| Test ID | Feature / Objective | Category | Preconditions | Test Data | Steps | Expected Result & Basis | Automated |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC01** | Verify entry search form default state, locations, categories, and displayed office hours | Positive / **Smoke** | Entry URL `/` is reachable in fresh browser context | URL: `https://vikwp.com/demo/vikrentcar/` | 1. Open entry URL.<br>2. Inspect Pickup & Drop Off Location dropdowns.<br>3. Inspect Category options and empty date fields.<br>4. Check displayed office hours in footer. | Form renders with `Florence Airport` selected in both location fields, 3 offices (`Florence Airport`, `Paris Place`, `London Airport`), 4 categories (`Any`, `City Car`, `Suv`, `Large`), empty date inputs, and `08:30 - 21:00` weekday office hours. *(Displayed UI defaults & footer rules)* | Yes (`@smoke`) |
| **TC02** | Execute valid 3-day search at `Florence Airport` within office hours | Positive / **Smoke** | Entry page `/` loaded; dates shifted forward to nearest `Mon–Fri` window (see [`docs/bug_report.md`](bug_report.md) `BUG-02`) | Location: `Florence Airport`; Pickup & Drop Off: 3-day weekday window ≥ `Today + 10d` (`getFutureRentalWindow(10, 3)`) at `10:00`; Category: `Any` | 1. Keep `Florence Airport`.<br>2. Pick weekday Pickup (`≥ Today + 10d`) at `10:00` via calendar & time dropdowns.<br>3. Pick weekday Drop Off (`+3 days`) at `10:00`.<br>4. Submit search. | Step bar advances to `Cars`; itinerary banner shows `Florence Airport` for both Pickup & Drop Off, exact `DD/MM/YYYY` dates, `10:00`, `3 days` duration, and `Cars Found >= 1` with visible vehicle cards. *(Displayed workflow & date math)* | Yes (`@smoke`) |
| **TC03** | Verify Pickup Location change enforces same-office Drop Off synchronization | Constraint / Validation | Entry page `/` loaded | Pickup Locations: `Paris Place`, then `London Airport` | 1. Select `Paris Place` in Pickup Location.<br>2. Inspect Drop Off Location value and option disabled states.<br>3. Select `London Airport` in Pickup Location and re-check Drop Off options. | Selecting `Paris Place` sets Drop Off to `Paris Place` and disables `Florence Airport` & `London Airport`; selecting `London Airport` sets Drop Off to `London Airport` and disables the other two offices. *(Displayed UI branch constraint)* | Yes |
| **TC04** | Reject search submission when Pickup and Drop Off dates are omitted | **Negative** / Validation | Entry page `/` loaded with empty date inputs | Location: `Florence Airport`; Pickup Date: *(empty)*; Drop Off Date: *(empty)* | 1. Leave Pickup Date and Drop Off Date empty.<br>2. Click the Search submit button. | Application rejects the empty search, displays inline error `Please select Pickup and Drop Off Date` (`p.err`), and renders `0` vehicle cards. *(Required-field validation rule)* | Yes |
| **TC05** | Filter `Paris Place` fleet by `Large` category and return via `Change Dates` | Positive / Workflow | Entry page `/` loaded; dates shifted forward to nearest `Mon–Fri` window so Drop Off never hits `Paris Place` Sunday closure (see [`docs/bug_report.md`](bug_report.md) `BUG-03`) | Location: `Paris Place`; Pickup & Drop Off: 3-day weekday window ≥ `Today + 14d` (`getFutureRentalWindow(14, 3)`) at `11:15`; Category: `Large` | 1. Select `Paris Place`, weekday dates (`11:15`), and Category `Large`.<br>2. Submit search and inspect returned vehicle categories.<br>3. Click `Change Dates`. | All displayed vehicle cards belong to category `Large` under `Paris Place` itinerary; clicking `Change Dates` navigates back to `/search/` with editable search controls. *(Category filter & step navigation rule)* | Yes |

> **Weekday Window & Defect Note:** Because `Florence Airport` restricts Saturday hours to `07:00–12:00` (**`BUG-02`**) and `Paris Place` disables all Sundays in the calendar (**`BUG-03`**) despite the footer displaying `Saturday - Sunday: 08:30 - 22:00`, `getFutureRentalWindow()` in `utils/dateUtils.ts` shifts non-office-hour tests (`TC02`, `TC05`) to the nearest `Monday–Friday` pickup and drop-off window. Full defect details are consolidated in [`docs/bug_report.md`](bug_report.md).
