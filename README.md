# SE302 Course Project — Group G12 (VikRentCar)

**Course:** SE302 Software Testing and Maintenance (International University of Sarajevo)  
**Group:** G12  
**Assigned Application:** VikRentCar Demo (`https://vikwp.com/demo/vikrentcar/`)  
**Category & Environment:** Reservations and appointments — Public Demo  

---

## 1. Team Members & Module Ownership (`TC01`–`TC20`)

| Module | Owner | GitHub | Test IDs | Workflow Stage & Automation Files |
| :--- | :--- | :--- | :--- | :--- |
| **Module 1** | Fatih Bahadır Karakuş (220302370) | `@bahadirkarakus` | `TC01`–`TC05` | **Entry Search Form, Rental Locations & CI Setup**<br>`pages/SearchLocationPage.ts`, `pages/ItineraryBannerComponent.ts`, `fixtures/testFixtures.ts`, `utils/dateUtils.ts`, `tests/location-search.spec.ts` |
| **Module 2** | Eren Çapar (220302606) | `@Erennns1` | `TC06`–`TC10` | **Calendar Boundaries, Time Steps & Office-Hours Rules**<br>`pages/DateTimeComponent.ts`, `tests/datetime-validation.spec.ts` |
| **Module 3** | Meriç Araç (220302510) | `@mericaracc` | `TC11`–`TC15` | **Vehicle Availability, Characteristic Filters & Data-Driven Search**<br>`pages/VehicleResultsPage.ts`, `test-data/searchScenarios.json`, `tests/vehicle-selection.spec.ts` |
| **Module 4** | Yunus Yedek (220302382) | `@compitator` | `TC16`–`TC20` | **Rate Plans, Optional Extras, Coupon Validation & Summary Totals**<br>`pages/OptionsPage.ts`, `pages/BookingSummaryPage.ts`, `tests/options-pricing.spec.ts` |

- **5-Case Smoke Suite (`@smoke`):** `TC01`, `TC02`, `TC06`, `TC11`, `TC16` (covers all four workflow stages from initial search to final price summary).

---

## 2. Project Scope, Entry Rules & Testing Limits

- **Entry URL:** `https://vikwp.com/demo/vikrentcar/` (public frontend; no login or credentials required).
- **Permitted Scope:**
  1. Rental locations (Pick-up & Drop-off location selection and same-office synchronization rules)
  2. Pick-up & Drop-off dates/times, minimum duration steps (`15 min`), and displayed office-hours rules (`Mon–Fri: 08:30–21:00`, `Sat–Sun: 08:30–22:00`)
  3. Vehicle search, category & characteristic filtering, availability checks, and vehicle selection
  4. Rate plan selection, optional extras, coupon validation, and rental price summary calculation
- **Strict Exclusions & Safety Limits:**
  - **Stop before submitting a booking:** Automated and manual tests **never** fill customer checkout details or click the final order confirmation button, and never send emails/messages or trigger payments.
  - Load, stress, security, and penetration testing are out of scope.
  - **Independent Execution & Demo Stability:** Because no reservation is submitted, no persistent booking records pollute the shared demo server. Future dates are computed dynamically relative to the execution date and aligned to weekdays (`Mon–Fri`) in `utils/dateUtils.ts` so non-office-hour tests never break due to weekend branch closures. A `90s` per-test timeout (`playwright.config.ts`) protects multi-step flows against transient public demo latency.

---

## 3. Repository Structure

```text
├── .github/workflows/playwright.yml   # GitHub Actions CI (runs Chromium & Firefox @smoke suites & uploads HTML reports)
├── docs/                              # Per-module test case tables, boundary analyses & defect notes
├── fixtures/                          # Custom Playwright fixtures (reusable POM setup)
├── pages/                             # Page Object Model (POM) classes & UI components
├── test-data/                         # Parameterized / data-driven test inputs (searchScenarios.json)
├── tests/                             # Playwright TypeScript test specifications (TC01–TC20)
├── utils/                             # Dynamic weekday & calendar date calculation helpers
├── .env.example                       # Optional environment variable template
├── playwright.config.ts               # Chromium, Firefox, and WebKit configuration (90s test timeout)
├── package.json
└── tsconfig.json
```

---

## 4. Confirmed Application Defects & Findings (`BUG-01`–`BUG-03`)

**Assumption:** the footer shows one general schedule and no branch exceptions, so we assume it applies to all three offices. This was not confirmed with the site owner. The observations below are reproducible differences between the displayed and the enforced hours.

| Bug ID | Title | Affected Area | Displayed Rule (Expected) | Actual Demo Behaviour | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | Displayed weekday office hours (`08:30–21:00`) are not enforced | Search Date/Time Validation (`TC10-C`, `TC10-D`) | Footer states `Monday - Friday: 08:30 - 21:00`; weekday times outside this range (`08:15`, `21:15`) should be rejected. | Out-of-hours weekday searches (`08:15`, `21:15`, `06:45`, `23:45`) are accepted without error or surcharge across all offices. Tracked via `test.fail()` in `datetime-validation.spec.ts`. | Medium |
| **BUG-02** | `Florence Airport` Saturday closing time contradicts displayed weekend hours | Search Validation (`Florence Airport` on Saturdays) | Footer states `Saturday - Sunday: 08:30 - 22:00`; a Saturday afternoon pickup/drop-off (e.g., `14:15` or `21:00`) should be accepted. | Rejected with `The agency Florence Airport is open from 07:00 to 12:00` (undocumented per-branch half-day Saturday rule). | Medium |
| **BUG-03** | `Paris Place` Sunday closure is omitted from displayed opening hours | Calendar & Search (`Paris Place` on Sundays) | Footer states `Saturday - Sunday: 08:30 - 22:00` with no branch exception notice. | All Sundays are disabled in the datepicker for `Paris Place` (`Error, the location Paris Place is closed on the <date>`). | Low |

---

## 5. Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone https://github.com/bahadirkarakus/vikrentcar.git
   cd vikrentcar
   ```

2. **Install Node.js dependencies:**
   ```bash
   npm ci
   ```

3. **Install Playwright browsers:**
   ```bash
   npx playwright install
   ```

4. **(Optional) Environment variables:** `playwright.config.ts` loads `.env` with `dotenv`. Without this file the default demo URL is used.
   ```bash
   cp .env.example .env
   ```

---

## 6. Exact Execution Commands

- **Run complete automated test suite (Chromium):**
  ```bash
  npm test
  ```
  The final Chromium run was made with 2 workers, which is the recommended setting on a laptop:
  ```bash
  npm test -- --workers=2
  ```

- **Run 5-case Smoke Suite in Chromium (`@smoke`):**
  ```bash
  npm run test:smoke
  ```

- **Run 5-case Smoke Suite in Firefox (second browser):**
  ```bash
  npm run test:smoke:firefox
  ```

- **Run 5-case Smoke Suite in WebKit:**
  ```bash
  npm run test:smoke:webkit
  ```

- **Open Playwright HTML Report:**
  ```bash
  npm run report
  ```
