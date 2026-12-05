# SE302 Course Project — Group G12 (VikRentCar)

**Course:** SE302 Software Testing and Maintenance (International University of Sarajevo)  
**Group:** G12  
**Assigned Application:** VikRentCar Demo (`https://vikwp.com/demo/vikrentcar/`)  
**Category & Environment:** Reservations and appointments — Public Demo  

---

## 1. Project Scope, Entry Rules & Testing Limits

- **Entry URL:** `https://vikwp.com/demo/vikrentcar/` (public frontend; no login required).
- **Permitted Scope:**
  1. Rental locations (Pick-up & Drop-off location selection and synchronization rules)
  2. Pick-up & Drop-off dates/times and displayed office-hours rules (`Mon–Fri: 08:30–21:00`, `Sat–Sun: 08:30–22:00`)
  3. Vehicle search, category filtering, availability checks, and vehicle selection
  4. Rate selection, optional extras, and rental price summary calculation
- **Strict Exclusions & Safety Limits:**
  - **Stop before submitting a booking:** Automated and manual tests must **never** submit the final customer booking form, send emails/messages, or trigger payments.
  - Load, stress, security, and penetration testing are out of scope.
  - Because tests stop before reservation submission, no persistent booking records are created on the shared demo server, ensuring independent test execution across runs.

---

## 2. Repository Structure

```text
├── .github/workflows/playwright.yml   # GitHub Actions CI (runs Chromium @smoke suite & uploads HTML report)
├── docs/                              # Test case tables & scope/design documentation
├── fixtures/                          # Custom Playwright fixtures (reusable POM setup)
├── pages/                             # Page Object Model (POM) classes & UI components
├── test-data/                         # Parameterized / data-driven test inputs
├── tests/                             # Playwright TypeScript test specifications
├── utils/                             # Date calculation helpers (dynamic future dates)
├── .env.example                       # Optional environment variable template
├── playwright.config.ts               # Chromium, Firefox, and WebKit configuration
├── package.json
└── tsconfig.json
```

---

## 3. Setup Instructions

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

4. **(Optional) Environment variables:**
   ```bash
   cp .env.example .env
   ```

---

## 4. Exact Execution Commands

- **Run complete automated test suite (Chromium):**
  ```bash
  npm test
  ```

- **Run 5-case Smoke Suite in Chromium (`@smoke`):**
  ```bash
  npm run test:smoke
  ```

- **Run Smoke Suite in Firefox (second browser):**
  ```bash
  npm run test:smoke:firefox
  ```

- **Run Smoke Suite in WebKit:**
  ```bash
  npm run test:smoke:webkit
  ```

- **View Playwright HTML Report:**
  ```bash
  npm run report
  ```
