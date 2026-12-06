import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedData } from '../packages/data/src/seed.js';
import { canAccess, getAllowedPages } from '../packages/data/src/permissions.js';

test('CEO is the only role with full hospital-wide access', () => {
  const all = getAllowedPages('Super Admin');
  const hospitalAdmin = getAllowedPages('Hospital Admin');
  assert.ok(all.includes('finance') && all.includes('users') && all.includes('audit-log') && all.includes('reports'));
  assert.ok(!hospitalAdmin.includes('finance'));
  assert.ok(!hospitalAdmin.includes('users'));
  assert.ok(!hospitalAdmin.includes('audit-log'));
  assert.ok(canAccess('Super Admin', 'command-centre'));
  assert.ok(!canAccess('Hospital Admin', 'command-centre'));
});

test('employee demo records are linked by employee IDs for attendance and payroll', () => {
  const data = createSeedData();
  assert.ok(data.staff.length >= 20);
  assert.ok(data.attendance.length >= data.staff.length);
  assert.ok(data.payroll.length >= data.staff.length);
  for (const row of data.attendance) assert.ok(data.staff.some(employee => employee.id === row.employeeId));
  for (const row of data.payroll) assert.ok(data.staff.some(employee => employee.id === row.employeeId));
});

test('nursing assignments reference real admissions, patients and beds', () => {
  const data = createSeedData();
  assert.ok(data.nurseAssignments.length > 0);
  for (const assignment of data.nurseAssignments) {
    assert.ok(data.admissions.some(row => row.id === assignment.admissionId));
    assert.ok(data.patients.some(row => row.id === assignment.patientId));
    assert.ok(data.beds.some(row => row.id === assignment.bedId));
  }
});

test('patient-facing reports can be scoped strictly by patient foreign key', () => {
  const data = createSeedData();
  const patientId = data.patients[0].id;
  const lab = data.labOrders.filter(row => row.patientId === patientId);
  const scans = data.radiologyOrders.filter(row => row.patientId === patientId);
  assert.ok(lab.length > 0);
  assert.ok(scans.length > 0);
  assert.ok([...lab, ...scans].every(row => row.patientId === patientId));
});
