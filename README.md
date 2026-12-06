# MediCore HMS — Integrated Hospital Demo (v3.4.1)

MediCore is a fictional Indian hospital management demo built on the supplied v3.1 React project. It retains the MediCore brand, teal clinical palette, dark/light theme, React 18, Vite, React Router, Lucide, Recharts, Tailwind CSS, npm workspaces, LocalStorage and BroadcastChannel.

> **Demo-only boundary:** records are fictional and stored in the current browser profile. Demo OTP, UPI, QR/ABDM, teleconsultation, insurance submission, AI assistance and external integrations are simulated. This application is not production-secure, clinically validated or certified. Do not enter real patient data.

## Run on Windows

Open PowerShell in the repository root — the folder containing this README and root `package.json`.

```powershell
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173/`.

```powershell
npm test
npm run build
npm run preview
```

`npm install` must complete before the Vite build can run. Do not run the old `medicore-hms-react` folder; the obsolete root `src` copy has been removed and this monorepo's Vite root is `apps/admin`.

## Demo login

Select a role from the clearly labelled **DEMO MODE** identity selector and use OTP `123456`.

| Role | Demo email |
|---|---|
| Super Admin | `admin@medicore.demo` |
| Hospital Admin | `hospital@medicore.demo` |
| Doctor | `doctor@medicore.demo` |
| Nurse | `nurse@medicore.demo` |
| Receptionist | `reception@medicore.demo` |
| Lab Technician | `lab@medicore.demo` |
| Radiologist | `radiology@medicore.demo` |
| Pharmacist | `pharmacy@medicore.demo` |
| Billing / Cashier | `billing@medicore.demo` |
| Accountant | `accounts@medicore.demo` |
| Insurance Desk | `insurance@medicore.demo` |
| HR Manager | `hr@medicore.demo` |
| Inventory Manager | `inventory@medicore.demo` |
| OT Coordinator | `ot@medicore.demo` |
| Emergency Staff | `emergency@medicore.demo` |
| Blood Bank Officer | `bloodbank@medicore.demo` |
| Ambulance Driver | `driver@medicore.demo` |
| Housekeeping | `housekeeping@medicore.demo` |
| Patient | `patient@medicore.demo` |

The selector is a demo convenience, not authentication. Client-side role checks can be changed through browser tools and must never be treated as a security boundary.

## Project documentation

- `docs/DESIGN-SYSTEM.md` — current visual baseline and target design contract.
- `docs/DIAGRAMS.md` — OPD, IPD, emergency, insurance, procurement, shared-state and money diagrams.
- `docs/DEMO-SCRIPT.md` — guided 10-minute walkthrough and demo boundary.
- `CHECKLIST.md` — implementation and acceptance evidence tracker.
- `QA-REPORT.md` — passed, failed, blocked and untested items.

## Current verification status

The retained automated suite currently passes **58/58**. The production build has **not** passed in this environment: the extracted dependency tree is incomplete and an offline clean install reports an uncached package. Playwright browser acceptance and the requested viewport screenshots have not been run. See `QA-REPORT.md`; do not treat service tests as proof of every role's interface workflow.

## Applications and routes (one origin)

- `/` — Admin ERP (Super Admin has full visibility; Hospital Admin has operational scope)
- `/patient` — Patient PWA workspace
- `/doctor` — Doctor workspace
- `/nurse` — Nurse station
- `/staff` — Staff workspace
- `/launcher` — Demo launcher
- `/journey` — Visit-based connected patient journey
- `/command-centre` — Operational overview
- `/finance` — Collections, claims, expenses, cash book, vendor payments, payroll and ledger
- `/procurement` — Purchase orders and stock receiving
- `/maintenance` — Asset maintenance and repair tasks
- `/pharmacy-pos` — Patient-linked dispensing with batch/expiry checks
- `/documents` — Printable prescription, lab report, GST invoice and discharge summary templates

All apps use the same `medicore-hms-v3` LocalStorage store. BroadcastChannel and browser storage events synchronize updates between open tabs on the same origin. Storage is local to the browser; it is not a shared hospital database.

## Role-first experience (v3.4)

The portal home is designed around the job being done rather than a generic collection of forms. Role apps and the admin app now have desktop navigation, tablet-friendly layouts, phone bottom navigation with safe-area support and a More sheet. Admin search collapses to an icon and expands on tap:

- Patient: personal appointments, follow-up reminder, reports and scans, prescriptions and bills. Results are filtered by the signed-in demo patient's `patientId`.
- Doctor: today's appointment queue, patient name, department and OPD/IPD location, with a compact consultation action linked to the visit and timeline.
- Nurse: assigned patients, ward/bed, shift duties, latest observations, attendance and salary details. The nurse landing page is read-only.
- Reception: today's queue, patient search, check-in and queue-token issuance. Check-in links the appointment, patient and visit.
- HR: employee directory, attendance, salary statements and compliance status.
- Billing/cashier: patient invoices, receipts and patient balances. Accountant: hospital ledger, expenses and reconciliation. Insurance desk: claims and pre-authorisations.
- Inventory/purchase: low-stock attention and purchase-order tracking.
- Super Admin: the only role with full hospital-wide navigation and CEO-level visibility. Hospital Admin is limited to clinical/operational coordination.

New demo employee fields, attendance, payroll and nurse assignments are ID-linked. Existing v3.3 patient and employee records are enriched with missing profile fields during load without overwriting saved values or re-seeding intentionally empty collections. See `docs/UX-REDESIGN-v3.4.md`.

## Connected workflows

Visits are not forced through a fixed list of 19 steps. The workflow graph enforces prerequisites only for steps actually chosen. An OPD visit can close without IPD, surgery, radiology or blood bank. IPD admission reserves a specific bed; discharge moves that bed to Cleaning; housekeeping completion frees that exact bed.

Core demo data includes 60 patients, 15 doctors, 120 beds, 100 medicines, appointments, lab/radiology orders, admissions, emergency cases, blood units, bills and staff. New operational collections include expenses, purchase orders, asset records, maintenance tasks, payroll, doctor payouts, vendor payments, refunds, advances, cash-book entries, ambulance trips, blood issues, cleaning tasks and linked audit events.

## Finance model

All money in services is stored as integer paise. Invoice line calculation is centralized. Insurance approval allocates patient responsibility; patient payments and insurer settlements reconcile against the same invoice. Clinical orders and pharmacy dispensing create linked invoice charges and ledger entries. Approved expenses and received purchase orders post vendor-linked expenses. The finance screen distinguishes billed revenue from cash settlement.

GST configuration and all accounting values are illustrative. Confirm applicable tax treatment with a qualified accountant before using any real invoice process.

## Tests and verification

```powershell
npm test
```

The Node test suite contains 58 passing checks and covers the supplied SDLC acceptance scenarios T01–T15 at service or static-source level. T13–T15 are source/CSS assertions, not full browser keyboard, device viewport or printed-page QA. Browser-level Playwright runs have not been completed in this delivery.

See `CHECKLIST.md`, `docs/BUILD-STATUS.md`, `docs/AUDIT.md` and `docs/SDLC-TRACEABILITY.md` for per-screen status, exact results and known limitations.

## Workspace structure

```text
apps/admin       Vite host, admin ERP, routes, dashboard and workspace screens
apps/patient     Patient application entry module
apps/doctor      Doctor application entry module
apps/nurse       Nurse application entry module
apps/staff       Staff application entry module
apps/launcher    Demo launcher entry module
packages/ui      Shared role workspace and UI components
packages/data    Seed data, permissions, LocalStorage store, billing and workflow services
tests            Node regression and SDLC acceptance tests
docs             Audit, build status, traceability and client demo guide
CHECKLIST.md     Screen, workflow and release-gate tracking
QA-REPORT.md     Passed, failed and untested evidence
qa/screenshots   Screenshot evidence status
```

## Production boundary

This is a frontend demo, not a hospital information system ready for real patient care. Production requires a backend API, transactional relational database, server-side RBAC, secure identity and session management, audit immutability, backups, privacy/security review, clinical validation, device integration testing, data migration, incident response and independent regulatory/legal review.
