# MediCore HMS v3.4.1 — QA report (current execution)

## Scope

Source archive: `medicore-hms-v3.4.1-final.zip` supplied in this conversation. The project was extracted into a fresh working directory and tested without substituting a different source tree.

## Passed

- `npm test`: **59 passed, 0 failed, 0 skipped** (Node test runner; completed in approximately 0.6 seconds).
- Existing regression suite includes OPD and IPD service workflows, emergency identity merge, insurance allocation, GST calculation, expense ledger posting, validation, role guards, archive behavior, shared-store/BroadcastChannel service behavior, procurement stock receipt, nurse early-warning flags, keyboard shortcut wiring, responsive breakpoint source checks and print-style source checks.
- The existing test suite is retained.

## Failed / blocked

- `npm run build`: **failed**. Workspace script invoked `vite build`, but the extracted `node_modules` does not contain a usable Vite executable (`vite: Permission denied`; `.bin/vite` and `node_modules/vite/bin/vite.js` are absent in the extracted tree).
- `npm ci --offline --ignore-scripts`: **failed** with `ENOTCACHED` because the required `yaml-2.9.1.tgz` package is not present in the local npm cache.
- Network-backed `npm ci --no-audit --no-fund`: **timed out after 35 seconds**; dependency installation did not complete.
- A clean dependency installation was therefore not completed in this execution environment.

## Not run / not proven

- Playwright is not installed; no browser-level tests were executed.
- No before/after screenshots were captured at 390×844, 820×1180 or 1440×900.
- The nine end-to-end workflows have not been completed through real UI clicks.
- No browser console, keyboard-only, Escape, Ctrl+K, horizontal overflow, clipped text, touch target, language completeness, print preview or two-tab synchronization acceptance was performed.
- Clinical workflow completeness for all specialist roles has not been established.
- No certification, clinical validation or production security assessment has been performed.

## Important implementation observations

- Role entry points for Doctor, Nurse, Staff and Patient delegate to a shared `PortalWorkspace` component in `packages/ui`.
- Several specialist role screens are record-oriented summaries; the presence of service-layer transitions does not prove that each role has all requested create/approve/dispense controls.
- The admin application includes an existing sidebar and topbar; the current topbar still contains breadcrumb-style branding and does not establish full requested profile/language controls.
- The Patient workspace has appointment, report, prescription and bill views, but the requested complete report interpretation, payment, reminder, family and QR acceptance remains unverified.
- The project uses LocalStorage and BroadcastChannel. This is a local demo architecture, not a multi-user server database.

## Release decision

**Not client-demo acceptance complete.** The 59-test service/source regression suite passes, but the build is blocked and browser acceptance remains untested. Do not describe this archive as fully finished or production-ready.
