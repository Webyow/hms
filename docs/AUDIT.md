# MediCore HMS source audit and update log

## Supplied source

The supplied archive was `medicore-hms-phase1.zip`, a React 18 + Vite npm-workspaces project. The root package was a workspace shell with `apps/admin` as the Vite host and shared `packages/data` / `packages/ui`. The role apps were mounted on the same origin, but their entry files were wrappers around a shared portal component. Several modules still used generic workspace CRUD rather than complete operational screens.

## Initial re-audit

| Feature | Initial status | Priority | Update in this delivery |
|---|---|---:|---|
| Bed discharge and cleaning | Fixed in phase 1 | P0 | Exact bed remains in Cleaning until matching task is completed; regression tests retained |
| Insurance/patient payment reconciliation | Partial | P0 | Shared paise calculations and patient/insurer settlement services retained; Finance screen added |
| GST consistency | Partial | P0 | Central invoice calculator retained for invoice calculations |
| Consultation list | Fixed in phase 1 | P0 | Workspace uses saved `consultations` collection |
| Role switcher | Partial | P0 | No topbar role switcher; sign-in selector explicitly labelled DEMO MODE; client checks are not security |
| Patient/appointment validation | Partial | P0 | Age/mobile/date/double-booking validation retained and tested |
| Linked patient deletion | Partial | P0 | Archive-with-reason retains history and cancels open linked appointment/diagnostic records |
| Empty lists re-seeded | Fixed in phase 1 | P0 | Missing keys migrate; intentionally empty arrays remain empty |
| Ctrl+K / Escape | Fixed in phase 1 | P1 | Shortcut handler retained; command palette now searches records and routes |
| Pagination | Missing | P1 | Generic workspace pagination added (10 rows per page) |
| Task badge | Hardcoded | P1 | Badge now derives from open tasks and unread notifications |
| Lab / radiology worklists | Partial | P1 | Dedicated order forms, sample/result status transitions and approval screens added |
| Pharmacy | Partial | P1 | Medicine catalogue retained; dedicated POS with patient, stock, batch and expiry checks added |
| Finance / expenses / claims | Partial | P1 | Finance and reconciliation screen added; service layer supports expenses, approval, claims and settlements |
| Procurement / stock | Partial | P1 | Purchase order create/receive screen added; stock and vendor expense updated on receipt |
| Role app navigation | Partial | P1 | Shared portal now has role-specific tabs and record collections; separate entry modules remain mounted by one Vite host |
| Print documents | Partial | P1 | Print centre templates added for prescription, lab report, GST invoice and discharge summary |
| Audit log | Partial | P1 | Generic CRUD and core operational services append event log entries; full immutable audit still requires backend |
| Vite build | Not verified | P0 | Still not verified because dependency install timed out and Vite is unavailable in this environment |

## New service layer

`packages/data/src/operations.js` adds typed service functions for vital recording and early-warning score, clinical order creation/status transitions, batch/expiry-aware dispensing, expense submission/approval, purchase orders and receipt, bed cleaning, invoice charge posting, owner metrics, emergency unknown-patient registration/identity merge and patient archiving.

`packages/data/src/billing.js` remains the shared integer-paise calculation and reconciliation service. Clinical and pharmacy charges are linked to invoices and ledger income; patient and insurer receipts are recorded as settlements; approved expenses and received purchase orders post expenses with source links.

## Known limitations

This update does not claim every module is production-complete. Some modules remain generic CRUD/worklists; payroll runs, doctor payouts, vendor payments, refunds, cash book, report builder, assets/maintenance workflows and ambulance dispatch need further UI/business-rule depth. T12 cross-tab, T13 keyboard, T14 device layout and T15 print acceptance are not full browser-level tests. See `BUILD-STATUS.md` and `SDLC-TRACEABILITY.md`.


## v3.3.0 completion update

- Added role-specific typed portal workflows for patient booking, reception registration, nurse observations, doctor consultation and e-prescription, diagnostic order/result transitions, pharmacy dispensing, emergency arrival, OT scheduling/checklist, blood issue, ambulance dispatch, and housekeeping bed release.
- Added service-backed patient and appointment creation in the admin workspace; linked appointments are validated and can be cancelled without deleting history.
- Added visit-level invoice consolidation so clinical and manual charges share the same invoice and GST calculation; ledger income is posted for the GST-inclusive incremental charge.
- Added patient refunds with approval, patient advances and application, vendor payment, payroll approval/payment, doctor payout approval/payment, expense payment, and a separate cash book.
- Added department P&L, insurance, payroll, vendor and clinical reports; maintenance tasks; patient 360 current location; patient-app Tamil/Hindi translations for core labels and actions.
- Added end-to-end regression test and additional service tests. Current suite: 47 passing.
- Vite build and browser-level tests remain unverified because dependencies/browser tooling were unavailable in the execution environment. Do not represent them as passed.

## v3.4.0 role-first UX update

- Replaced the generic shared portal home with role-specific workspaces: patient, doctor, nurse, reception, HR, cashier, accountant, insurance, purchase/inventory and department worklists.
- Patient view now focuses on their own appointments, suggested follow-up date, lab reports, scans, prescriptions and invoices; patient-facing report queries are scoped by `patientId`.
- Doctor view focuses on today's appointments and patient location; opening a patient reveals allergy, current ward/bed and latest vitals before signing a concise consultation.
- Nurse view is read-only and focuses on assigned patients, admission/bed references, shift duties, observations, attendance and salary details.
- Reception check-in now issues a sequential token and links the appointment, patient and visit.
- HR seed records include employee-linked attendance, salary statements and compliance status. New seed nurse assignments reference existing admissions, patients and beds.
- Super Admin is the only role with full page access. Hospital Admin is limited to operational/clinical coordination; financial, user administration, audit and command-centre access are withheld.
- Added migration of new patient/staff profile fields into saved v3.3 data without overwriting existing values or re-seeding intentionally empty collections.
- QA: 52 Node tests passed; 23 JSX files passed TypeScript JSX syntax parsing. Vite production build and browser automation remain unverified because npm dependencies could not be installed in the execution environment.

## v3.4.1 final UX hardening pass

- Added role-specific navigation to the shared portal: desktop side navigation, tablet icon rail, phone bottom navigation with safe-area padding and a More sheet. Each role receives a distinct task menu. Added the same bottom bar/More sheet pattern to the admin app and collapsible mobile search.
- Added focused role module lists sourced from the shared data collections; patient reports and bills are filtered by the signed-in demo patient ID.
- KPI cards without actions now render as informational cards rather than disabled buttons.
- Replaced numeric-suffixed patient/doctor/staff names with unique, readable Indian demo names. Seed appointment and invoice dates now span approximately 90 days.
- Removed the obsolete root `src/` copy; `apps/admin` remains the Vite host.
- Added six UX/seed regression tests; total Node suite is now 58 passing.
- Build and browser verification remain blocked: npm registry DNS lookup failed (`EAI_AGAIN`), Vite dependencies are missing, and Playwright is not installed. No before/after screenshots were fabricated. See `CHECKLIST.md` for per-screen and T01–T15 status.
