# MediCore HMS v3.4.0 — build and QA status

## Verified in this workspace

- Node regression suite: **52 passed, 0 failed** (`npm test`).
- JSX syntax parsing: **23 JSX files, 0 syntax diagnostics**, using the installed TypeScript transpiler.
- Existing v3.3 workflow regressions T01–T15: passed in Node tests.
- New role-experience tests: Super Admin is the only full-access role; employee attendance/payroll use employee IDs; nurse assignments reference existing admission/patient/bed records; patient report lists are patient-ID scoped.
- Existing-record migration test: v3.3 patient and employee records receive new missing profile fields while an intentionally empty payroll collection remains empty.
- Integrated IPD demo journey and finance reconciliation: passed in service tests.

## Not verified / release gates

- **Vite production build: NOT VERIFIED.** Dependency installation timed out in this execution environment; `node_modules` is not available. Do not interpret JSX syntax parsing as a successful Vite build.
- **Playwright browser suite: NOT RUN.** No browser automation package/browser is installed in this execution environment.
- Actual browser interaction, mobile viewport inspection, print output and multi-tab browser behavior still require local validation.

## Required local verification on Windows

From the extracted project root (same folder as root `package.json`):

```powershell
npm install
npm test
npm run build
npm run dev
```

## Demo-only boundary

All records are fictional and browser-local. OTP, payments, QR/ABDM, insurance, ambulance dispatch and AI integrations are simulations. This project is not production-secure, clinically validated or certified.

## Known limitations

- Branch selector does not partition records into isolated branch databases.
- LocalStorage plus BroadcastChannel is single-browser-demo synchronization, not a multi-user transactional database.
- Some advanced department operations still open the detailed admin workspace rather than being completed entirely inside the staff landing page.
- HR compliance fields are demo status flags, not statutory filing or verified compliance records.
- Role-specific doctor and employee identities are seeded demo identities; production requires real user-to-doctor/employee mapping.

## v3.4.1 final UX hardening

- `npm test`: **58 passed, 0 failed**.
- JSX syntax check: **23 JSX files, 0 diagnostics** using the globally available TypeScript transpiler.
- Added distinct role navigation, phone bottom bars/More sheets for role portals and admin, tablet icon rail, collapsible mobile search, patient-ID scoping on patient reports/bills, static non-action KPI cards, unique Indian seed names, and 90-day appointment/invoice date spread.
- Removed the obsolete root `src/` folder.
- `npm run build`: **failed to execute** because `vite` is absent from the extracted `node_modules` (`vite: not found`). `npm install` could not reach npm registry (`EAI_AGAIN` DNS error); no successful install was possible in this environment.
- Playwright and requested viewport screenshots: **not run** because Playwright is not installed and dependency registry access is unavailable. Chromium is present, but without the Vite runtime the React app cannot be served for meaningful screenshots.
- Do not report this delivery as a browser-verified production build. Follow the local Windows commands in README after installing dependencies.
