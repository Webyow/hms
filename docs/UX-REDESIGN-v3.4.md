# MediCore v3.4 — role-first experience update

## Product direction

The workspace now opens on a role-specific home rather than exposing the same form-heavy dashboard to every user. The shared data model remains the source of truth across the patient, doctor, nurse, reception and staff routes.

## Role experiences

- **Patient:** personal profile, next booked visit or suggested follow-up date, appointment booking, appointment history, only that patient's laboratory and imaging reports, prescriptions and invoices. Patient data is filtered by `patientId`.
- **Doctor:** today's schedule for the demo doctor, patient names, department, OPD/IPD location and admitted patient list. The compact consultation action writes a consultation, updates appointment status and appends a patient timeline/audit event.
- **Nurse:** ward census, assigned patient/admission/bed references, shift duties, latest observations, attendance and salary information. This view is intentionally read-only so nurses are not asked to perform administrative data entry in their care workspace.
- **Reception:** today's appointment queue, search, check-in and sequential token issuance. Check-in creates/reuses a visit and links the appointment and patient to that visit.
- **Laboratory / radiology / pharmacy / OT / emergency / blood bank / ambulance / housekeeping:** role-specific operational worklists with a direct link to the corresponding detailed admin operation screen.
- **Billing / cashier:** patient invoices, patient balances and receipts.
- **Accountant:** hospital ledger, income, expenses, outstanding amounts, finance approvals and reconciliations.
- **Insurance desk:** claims and pre-authorisation records.
- **HR:** employee directory, attendance, salary statements and compliance status.
- **Inventory / purchase:** store and pharmacy stock, reorder attention and purchase order tracking.
- **Hospital Admin:** clinical and operational coordination. Finance, user administration, audit log and the full command centre are not exposed here.
- **Super Admin:** the only role with full hospital-wide navigation and owner-level operational/financial visibility.

## Relationship model

The experience uses existing foreign-key-like IDs rather than relying on display-name text:

- Appointment → `patientId`, `doctor` and (after check-in) `visitId`.
- Visit → `patientId`, `appointmentId`, doctor and department.
- Admission → `patientId`, `bedId`, visit and doctor.
- Nursing assignment → `admissionId`, `patientId`, `bedId`, `assignedTo` employee ID.
- Lab/radiology report → `patientId` and optional `visitId`.
- Attendance/payroll → `employeeId`.
- Invoice/payment/claim/ledger → invoice, patient and source record IDs.

`loadStore()` migrates newly introduced profile fields into existing v3.3 patient and employee records without overwriting saved values. Empty collections are not re-seeded.

## Interaction principles

- Patient-facing pages show patient information only; no hospital-wide patient directory or internal department worklists.
- Nurses see their assigned care context and staff self-service information; the nurse home is read-only.
- Doctors see the queue and patient location before opening the compact consultation editor.
- Reception check-in issues a token and links a visit, rather than simply changing a display status.
- Finance and HR screens separate their responsibilities.
- Dense tables are reserved for worklists and administrative records; overview pages use clear metrics and focused next actions.

## Demo limitations

This remains a browser-local frontend demonstration. Role restrictions are UI/demo controls, not server security. Data relationships are ID-linked but LocalStorage is not a relational database and cannot enforce database foreign keys or transactional isolation. No real SMS, UPI, ABHA, insurance clearinghouse, laboratory device, radiology PACS, payroll bank or HR statutory filing integration is connected. Clinical decisions must not be made from the fictional records.
