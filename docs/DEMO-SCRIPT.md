# MediCore 10-minute demo guide

## Demo boundary

Use fictional data only. The role selector and OTP are demo conveniences, not authentication. Data is browser-local and synchronizes only between tabs on the same origin. Do not use real patient records or treat this as clinically validated or production-secure software.

## Start

From the repository root:

```bash
npm ci
npm test
npm run build
npm run dev
```

Open the Vite URL printed in the terminal. Use the role selector. The demo OTP is `123456`.

If `npm ci` cannot reach the npm registry, the project cannot be built from a clean install in that environment. Do not represent the build as passed.

## Suggested walkthrough

| Time | Role | Demonstration |
|---|---|---|
| 0:00–1:00 | Reception | Open today's queue, locate a patient, check in and issue a token. |
| 1:00–2:00 | Nurse | Open ward assignments, review patient context and record observations where the UI action is available. |
| 2:00–4:00 | Doctor | Open the patient chart, review allergy and vitals context, complete a consultation and create orders where the UI action is available. |
| 4:00–5:00 | Laboratory | Locate a linked order, record/verify a result where the UI action is available. |
| 5:00–6:00 | Pharmacy | Review prescriptions and demonstrate dispensing/stock actions where available. |
| 6:00–7:00 | Billing | Open the invoice, record a payment and inspect the receipt/ledger. |
| 7:00–8:00 | Housekeeping | Review discharged-bed cleaning state and verify the bed lifecycle. |
| 8:00–9:00 | Accounts / Admin | Review collections, expenses, ledger and operational metrics. |
| 9:00–10:00 | Patient | Open patient view and inspect appointment, reports, medicines and bills. |

## Demo login identities

Use the role selector and the matching email listed in `README.md`. OTP: `123456`.

## Reset

Use the reset demo data control only after confirming that the current demo session can be discarded. Resetting browser-local data affects the current browser profile.

## Acceptance note

The service-level workflow tests are not a substitute for the click-through sequence above. The current release has not passed the requested Playwright UI acceptance suite. Treat any workflow step that does not expose a working control in the selected role as not demonstrated, and record it in the QA report.
