# SDLC acceptance traceability

The acceptance scenarios below follow the supplied *MediCore HMS SDLC and Build Plan* test table.

| ID | Scenario | Current automated evidence | Result / limitation |
|---|---|---|---|
| T01 | OPD only: book, consult, pharmacy, pay | `sdlc-t01-t15.test.mjs` runs an OPD visit without admission, surgery or radiology | Pass at service level |
| T02 | IPD: admit, treat, discharge, clean | Checks exact admission bed transitions Occupied → Cleaning → Available | Pass at service level |
| T03 | Emergency unknown patient, later identity merge | `registerEmergencyArrival` + `mergeEmergencyIdentity` test | Pass at service level |
| T04 | Second visit preserves first history | Starts and closes one visit, then opens another and checks old records remain | Pass at service level |
| T05 | ₹12,500 insured bill with ₹10,000 approved | Checks ₹2,500 patient responsibility, insurer settlement and patient payment | Pass at service level |
| T06 | Manual and automatic invoice GST match | Both invoice input shapes call the shared integer-paise calculator | Pass at service level |
| T07 | Expense approval posts to ledger and profit report | Pending expense approval creates vendor-linked expense ledger entry and owner metrics | Pass at service level |
| T08 | Invalid age, phone, past date and double booking | Validation tests reject all four invalid inputs | Pass at service level |
| T09 | Cross-role page/action denial | Role permission tests check forbidden and allowed page/write combinations | Pass for client-side guards only; not security |
| T10 | Delete/cancel linked patient without orphan records | Archive test retains linked appointments and cancels open appointments | Pass for tested links; broader relationship audit still required |
| T11 | Empty list remains empty after reload | Store migration test checks intentionally empty patient/lab/bill arrays | Pass at service level |
| T12 | One app action updates other open apps | Shared store uses LocalStorage, storage events and BroadcastChannel; service test checks shared records/ledger | Partial: 47 service tests pass; no two-tab browser test executed |
| T13 | Ctrl+K, Escape, keyboard only | Static source test checks shortcut and Escape handlers; full keyboard-only browser run still pending | Partial: no real keyboard-only browser test |
| T14 | 360px phone, tablet, desktop | Static CSS test checks responsive breakpoints and touch target styles | Partial: no browser viewport screenshot/overflow test |
| T15 | Print prescription, report, invoice, discharge summary | Print centre provides four document templates and print CSS | Partial: no physical/PDF print output inspection |

## Usability rules tracked

- Role home and role-specific tabs: implemented in the shared portal component; role app shells remain one-origin route modules.
- Common tasks within three clicks: simplified tab/quick-action structure; still needs moderated usability testing.
- Global search: command palette includes routes, patients, invoices and lab orders; still needs browser interaction QA.
- Advanced features shown to relevant roles: client-side role filtering is implemented; backend authorization is absent.
- Plain labels, validation, undo: existing forms and undo-delete retained; some advanced screens use purpose-built forms.
- 14px base text and 44px touch controls: base styles and key controls updated; a complete component-by-component audit remains.
- English/Tamil/Hindi: patient app selector and bundled Tamil/Hindi fonts exist; translations do not yet cover every label and content on every screen.

## Release gates

1. Run `npm install` and `npm run build` from repository root.
2. Run Playwright browser tests against the built app.
3. Manually verify 360px, tablet and desktop, keyboard navigation and printed output.
4. Run local Vite build and browser tests; complete branch-specific data isolation and full patient-app translations; test linked audit/ledger behavior in browser.
5. Keep phase 8 (backend, database, security, integrations, data migration, support and clinical review) separate from this frontend demo. The supplied SDLC document explicitly distinguishes the demo phases from production readiness.
