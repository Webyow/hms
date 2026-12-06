import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { seedData } from '../packages/data/src/seed.js';

const source = await readFile(new URL('../packages/ui/src/RoleWorkspace.jsx', import.meta.url), 'utf8');
const css = await readFile(new URL('../apps/admin/src/styles.css', import.meta.url), 'utf8');

test('role portal provides distinct task navigation for each operational role', () => {
  for (const role of ['Patient','Doctor','Nurse','Receptionist','Lab Technician','Radiologist','Pharmacist','Billing / Cashier','Accountant','Insurance Desk','HR Manager','Inventory Manager','OT Coordinator','Emergency Staff','Blood Bank Officer','Ambulance Driver','Housekeeping','Hospital Admin','Super Admin']) {
    assert.match(source, new RegExp(`['\"]?${role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['\"]?:`));
  }
  assert.match(source, /rw-side-nav/);
  assert.match(source, /rw-bottom-nav/);
  assert.match(source, /rw-more-sheet/);
});

test('patient-facing modules scope reports and bills by patient foreign key', () => {
  assert.match(source, /role !== 'Patient' \|\| record\.patientId === patientId/);
  assert.match(source, /patientId=\{patientId\}/);
});

test('mobile navigation has safe-area support and tablet/phone breakpoints', () => {
  assert.match(css, /\.rw-bottom-nav[\s\S]*?env\(safe-area-inset-bottom\)/);
  assert.match(css, /@media \(max-width: 1000px\)/);
  assert.match(css, /@media \(max-width: 700px\)/);
});

test('seed patients and doctors have distinct human-readable names', () => {
  assert.equal(seedData.patients.length, 60);
  assert.equal(new Set(seedData.patients.map(x => x.name)).size, 60);
  assert.equal(seedData.doctors.length, 15);
  assert.equal(new Set(seedData.doctors.map(x => x.name)).size, 15);
});

test('admin application has phone bottom navigation and a collapsible search affordance', async () => {
  const app = await readFile(new URL('../apps/admin/src/App.jsx', import.meta.url), 'utf8');
  const topbar = await readFile(new URL('../apps/admin/src/components/Topbar.jsx', import.meta.url), 'utf8');
  assert.match(app, /className="admin-bottom-nav"/);
  assert.match(app, /admin-more-sheet/);
  assert.match(topbar, /mobileSearchOpen/);
  assert.match(css, /\.admin-bottom-nav[\s\S]*?env\(safe-area-inset-bottom\)/);
});

test('appointments and invoices cover a 90-day demo window', () => {
  for (const rows of [seedData.appointments, seedData.bills]) {
    const timestamps = rows.map(row => Date.parse(`${row.date}T00:00:00`)).sort((a,b)=>a-b);
    assert.ok(timestamps.length > 1);
    assert.ok((timestamps.at(-1) - timestamps[0]) / 86400000 >= 85);
  }
});
