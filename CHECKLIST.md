# MediCore HMS v3.4 final-demo checklist

This checklist tracks the supplied v3.4 archive and the final UX hardening pass. A checked item has automated evidence or was directly verified in source. `Partial` means service/static evidence exists but the requested browser-level acceptance has not been run. `Blocked` means the required browser/build toolchain could not be installed in this environment.

## Source and architecture

- [x] Preserve React 18, Vite, React Router, npm workspaces, Tailwind, Lucide, Recharts and MediCore identity.
- [x] Keep shared `packages/ui` and `packages/data`; role app entry points remain under `apps/`.
- [x] Remove the obsolete root `src/` copy.
- [x] Keep all operational data in the shared browser store; LocalStorage and BroadcastChannel synchronization services remain in place.
- [x] Keep visit-based workflows; optional radiology, admission, surgery and blood-bank steps are not mandatory for OPD closure.
- [x] Keep money values in integer paise in shared billing services.
- [x] Keep event/audit logging in service workflows.
- [x] Seed 60 distinct patient names and 15 distinct doctor names; spread seeded appointment and invoice dates across an 89-day window (within the requested 90 days).
- [x] Add this checklist and update the build/audit records.

## Navigation and role homes

- [x] Patient: Home, Book, Reports, Bills, More.
- [x] Doctor: Today, Patients, Rounds, Alerts, More.
- [x] Nurse: Ward, Tasks, Medicines, Vitals, More.
- [x] Reception: Queue, Register, Appointments, Admit, More.
- [x] Laboratory: Worklist, Samples, Reports, Alerts, More.
- [x] Radiology: Schedule, Worklist, Reports, Alerts, More.
- [x] Pharmacy: Prescriptions, Sell, Stock, Orders, More.
- [x] Billing/cashier: Bills, Payments, Claims, Reports, More.
- [x] Accounts: Expenses, Cash book, Ledger, Reports, More.
- [x] Insurance: Claims, Pre-auth, Queries, Payments, More.
- [x] HR: People, Attendance, Leave, Payroll, More.
- [x] Inventory: Stock, Purchases, Vendors, Assets, More.
- [x] OT, emergency, blood bank, ambulance and housekeeping have role-specific task navigation.
- [x] Phone bottom navigation, safe-area padding and More sheet added to shared role workspace and admin app.
- [x] Tablet icon rail and desktop grouped side navigation added to shared role workspace; admin retains its desktop sidebar.
- [x] Admin phone search collapses to an icon and expands on tap; role name is hidden on narrow screens.
- [x] Non-action KPI cards render as static cards rather than disabled/faded buttons.
- [x] Patient report and bill lists filter by the patient foreign key.
- [ ] Browser-verify all role routes at 390x844, 820x1180 and 1440x900.
- [ ] Browser-verify back navigation, filter/scroll restoration, badges and every menu action.

## Screen inventory and first-job visibility

| App / role | Screens in the demo | Main information first | Status |
|---|---|---|---|
| Launcher | Demo home and role entry | Choose a demo identity/application | Existing |
| Patient | Home, Book, Reports, Bills, More | Next appointment, follow-up, personal reports/scans, prescriptions and bills | Improved; browser QA pending |
| Doctor | Today, Patients, Rounds, Alerts, More | Today's queue, patient and ward location, allergy/vitals context | Existing role home + navigation |
| Nurse | Ward, Tasks, Medicines, Vitals, More | Assigned beds/patients, duties and medication/vital context | Existing read-only role home + navigation |
| Reception | Queue, Register, Appointments, Admit, More | Arrivals, tokens, patient lookup and registration | Existing role home + navigation |
| Laboratory | Worklist, Samples, Reports, Alerts, More | Ordered tests and sample/result status | Service and admin workflow exists; role tab lists records |
| Radiology | Schedule, Worklist, Reports, Alerts, More | Ordered imaging and report status | Service and admin workflow exists; role tab lists records |
| Pharmacy | Prescriptions, Sell, Stock, Orders, More | Prescriptions, batch/expiry and stock context | POS workflow exists; role tab lists records |
| Billing | Bills, Payments, Claims, Reports, More | Invoice balance, patient/insurer share and receipts | Finance screen exists; role tab lists records |
| Accounts | Expenses, Cash book, Ledger, Reports, More | Pending approvals, settlements and ledger activity | Finance screen exists; role tab lists records |
| HR | People, Attendance, Leave, Payroll, More | Employee roster, attendance and pay statement | Existing role home + navigation |
| Inventory | Stock, Purchases, Vendors, Assets, More | Low stock, purchase order and vendor status | Procurement screen exists; role tab lists records |
| OT | Today, Schedule, Checklist, Patients, More | Today's theatre cases and safety checklist | Service/admin workflow exists; role tab lists records |
| Emergency | Triage, Queue, Patients, Ambulance, More | Triage priority and waiting patients | Service/admin workflow exists; role tab lists records |
| Blood bank | Requests, Stock, Cross-match, Issues, More | Available units, compatibility and issues | Service/admin workflow exists; role tab lists records |
| Ambulance | Dispatch, My trips, Vehicle, More | Assigned trips and dispatch status | Service/admin workflow exists; role tab lists records |
| Housekeeping | My tasks, Beds, Rooms, More | Beds awaiting cleaning and assigned tasks | Service/admin workflow exists; role tab lists records |
| Admin / Super Admin | Dashboard, command centre, patients, beds, money, clinical and operational modules | Hospital-wide activity and source records; Super Admin has full access | Existing admin app; browser QA pending |

## Connected workflows

- [x] OPD booking, token/check-in, vitals, consultation, orders, result transitions, dispensing and payment services are present and service-tested.
- [x] IPD admission reserves a specific bed; discharge retains that bed in Cleaning; housekeeping frees the exact bed.
- [x] Emergency unknown-patient registration and later identity merge are service-tested.
- [x] Insurance pre-authorisation, claim approval and settlement reconcile patient/insurer responsibility at service level.
- [x] Central GST calculation and paise-based invoice/ledger posting are service-tested.
- [x] Purchase order receipt updates stock and creates linked vendor expense entries.
- [x] Expense approval, payroll approval, doctor payout and vendor payment services are covered by regression tests.
- [x] Blood issue checks blood group/stock and posts a patient charge.
- [x] Nurse medication administration requires an eligible dispensed prescription.
- [x] Patient history retains earlier visits and linked records on archive rather than leaving tested orphan references.
- [ ] Click through all nine end-to-end journeys in a real browser and verify every inter-app state transition.
- [ ] Inspect printable token, prescription, lab report, GST invoice, receipt, discharge summary and payslip output in browser print preview.

## SDLC acceptance tests T01-T15

| ID | Scenario | Automated result | Browser result |
|---|---|---|---|
| T01 | OPD-only journey | Pass | Not run |
| T02 | IPD admission/discharge/cleaning | Pass | Not run |
| T03 | Emergency unknown patient and merge | Pass | Not run |
| T04 | Second visit preserves history | Pass | Not run |
| T05 | Insurance and patient balance reconcile | Pass | Not run |
| T06 | GST calculation is consistent | Pass | Not run |
| T07 | Expense approval posts to ledger | Pass | Not run |
| T08 | Invalid age, phone, past date, duplicate booking rejected | Pass | Not run |
| T09 | Role access guards | Pass at client-side logic level only | Not run; not security |
| T10 | Archive patient without tested orphan links | Pass | Not run |
| T11 | Empty collections remain empty after reload | Pass | Not run |
| T12 | Shared records/BroadcastChannel | Pass at service/store level | Not run in two browser tabs |
| T13 | Ctrl+K and Escape | Static-source test pass | Keyboard browser run not run |
| T14 | Responsive breakpoints | Static CSS test pass | 3 viewport screenshot run not run |
| T15 | Printable documents and print CSS | Static-source test pass | Print preview not run |

## Automated checks executed in this delivery

- [x] `npm test`: 59 passed, 0 failed.
- [x] TypeScript JSX transpile/syntax check: 23 JSX files, 0 diagnostics.
- [ ] `npm run build`: blocked because Vite is absent from the extracted `node_modules` and npm registry DNS was unavailable (`EAI_AGAIN`).
- [ ] Playwright: not run; Playwright package is not installed and registry access is unavailable.
- [ ] Before/after screenshots: not captured because the app could not be served without Vite. No fabricated screenshots are included.

## Release limitations

- The role navigation and data modules are a front-end demo. Client-side role checks are not server-side authorization.
- Several specialist role tabs currently provide focused record lists while their deeper create/approve/dispense actions remain in the admin clinical/finance/procurement screens. Do not describe every specialist role tab as a complete standalone department application.
- OTP, QR/ABDM Scan and Share, UPI, teleconsultation, insurer communication, ambulance dispatch and AI features are simulations.
- LocalStorage/BroadcastChannel is not a transactional multi-user hospital database.
- Browser-level interaction, screenshot, viewport, accessibility and print QA remain release gates.

## Expanded acceptance scope from the latest client brief

Items below are intentionally **unchecked** until a real browser test proves them. Service-layer tests and static source inspection do not count as browser proof.

### Design system and navigation
- [ ] Documented clinical palette, Manrope display font, Inter UI font, 8px grid, 12/14/16/20/28/36 type scale, 12px radius, shadows and 200ms motion are implemented consistently.
- [ ] Every role has a role-specific home with greeting, next best action, urgent items, no more than four key metrics and a short work list.
- [ ] Shared sheet, drawer, stepper, responsive data list, filter chips, segmented control, undo toast, skeleton and empty-state components are used consistently.
- [ ] Reduced-motion preference, AA contrast, visible focus, 44px targets and 16px phone inputs pass browser checks.
- [ ] Phone bottom bar, tablet icon rail and desktop grouped sidebar work for every role.
- [ ] Profile menu includes profile, language, theme, reset demo and sign out.
- [ ] Every tab and record has its own URL; browser Back restores scroll and filters.
- [ ] Ctrl+K opens search; Escape closes every sheet and dialog.

### Role screens and actions
- [ ] Patient: book next free slot, QR token, reports with result/range/plain-language note, download, medicines/reminders, bills/payment, family profiles and timeline.
- [ ] Doctor: queue, patient chart, allergy banner, vitals/history, complaint, examination, diagnosis, prescription, lab/scan orders, advice, follow-up, admit, rounds, alerts, sign and print.
- [ ] Nurse: ward beds, vitals and early-warning score, give/hold/refuse medication with reason, tasks and handover.
- [ ] Reception: queue, check-in/token print, duplicate-checked registration sheet, booking and admission wizard.
- [ ] Lab: worklist, barcode/sample collection, result entry, range flags, verification, approval and print.
- [ ] Radiology: scheduling, worklist, report and print.
- [ ] Pharmacy: prescription queue, batch/expiry dispensing, counter sale, stock, expiry alerts and purchase order.
- [ ] Billing: invoice, cash/card/UPI/advance payment, receipt, claim stages and refund.
- [ ] Accounts: ledger, expense approval, payroll, doctor payout, department profit and cash closing.
- [ ] Admin: dashboard drill-through, patients, beds, money, staff, stock, reports, permissions, audit log and settings.
- [ ] OT, Emergency, Blood Bank, Ambulance, Housekeeping, HR and Inventory have 3–5 working task screens each.

### Data, workflow and money
- [ ] First-open data contains 25–40 current-day appointments in mixed states, 12–20 inpatients, 6–10 pending lab orders, 5–10 prescriptions and 3 critical alerts.
- [ ] Historical data spans 90 days and uses distinct realistic Indian names.
- [ ] No available appointment slot is earlier than the current local time.
- [ ] Every dashboard amount equals its ledger entries for the same date and accounting basis.
- [ ] OPD full UI click-through passes from booking to patient-visible receipt.
- [ ] IPD full UI click-through passes through discharge, cleaning and freeing the exact same bed.
- [ ] Emergency UI click-through passes from temporary identity to confirmed merge.
- [ ] Ambulance UI click-through passes request, assignment, trip and close.
- [ ] Insurance UI click-through passes pre-auth, claim, query, approval and balance reconciliation.
- [ ] Procurement UI click-through passes low stock, purchase order, approval, goods receipt and vendor payment.
- [ ] Accounts UI click-through passes expense approval, doctor payout, payroll, cash closing and department profit.
- [ ] HR UI click-through passes roster, attendance, leave, tasks and handover.
- [ ] Blood bank, radiology, assets and housekeeping UI click-throughs pass.
- [ ] Changes made in one role appear in another role without refresh, including two open browser tabs.

### Responsive, language and print QA
- [ ] Every role and route is checked at 390×844, 820×1180 and 1440×900.
- [ ] No sideways overflow, clipped text, hidden action, dead button, faded interactive control or console error.
- [ ] Phone worklists show 5–8 rows before View all; long forms use steps; filter controls use a sheet.
- [ ] Long phone pages are split into task-focused tabs or steps.
- [ ] Tamil translation covers all menus, buttons, forms, empty states and alerts.
- [ ] Hindi translation covers all menus, buttons, forms, empty states and alerts.
- [ ] Print preview is checked for token, prescription, lab report, invoice, receipt, discharge summary and payslip.
- [ ] A 10-minute demo script is executed start to finish in a browser.
- [ ] After screenshots are reviewed critically and any clutter is corrected and re-tested.

### Latest browser acceptance
- [ ] Playwright suite passes the nine user workflows through real UI clicks.
- [ ] Keyboard-only navigation passes.
- [ ] Two-tab BroadcastChannel synchronization passes in a real browser.
- [ ] Before and after screenshot sets exist for every role and route at all three viewports.
