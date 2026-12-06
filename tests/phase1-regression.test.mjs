import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedData } from '../packages/data/src/seed.js';
import { loadStore, STORAGE_KEY } from '../packages/data/src/store.js';
import { calculateInvoice, createInsuranceClaim, invoiceBalance, postPatientPayment, settleInsuranceClaim, toPaise } from '../packages/data/src/billing.js';
import { runJourneyStep } from '../packages/data/src/workflow.js';
import { validatePatientInput, validateAppointmentInput } from '../packages/data/src/validation.js';

const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.has(key) ? storage.get(key) : null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key) };

test('intentionally empty lists remain empty after reload', () => {
  const data = createSeedData();
  data.consultations = [];
  data.notifications = [];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  const loaded = loadStore();
  assert.deepEqual(loaded.consultations, []);
  assert.deepEqual(loaded.notifications, []);
});

test('GST uses integer paise and is consistent', () => {
  const result = calculateInvoice({ lines: [{ description: 'Test', quantity: 1, unitPricePaise: toPaise(1000), gstRateBps: 500 }] });
  assert.equal(result.taxablePaise, 100000);
  assert.equal(result.taxPaise, 5000);
  assert.equal(result.cgstPaise + result.sgstPaise, result.taxPaise);
  assert.equal(result.totalPaise, 105000);
});

test('insurance allocation and patient payment reconcile to the invoice', () => {
  const data = createSeedData();
  const paymentCount = data.payments.length;
  const ledgerCount = data.ledgerEntries.length;
  const totals = calculateInvoice({ lines: [{ description: 'Hospital services', quantity: 1, unitPricePaise: toPaise(12500), gstRateBps: 0 }] });
  const invoice = { id: 'INV-T05', patientId: 'MC-1001', totalPaise: totals.totalPaise, totalAmount: totals.totalAmount, patientPaidPaise: 0, insurerApprovedPaise: 0, insurerSettledPaise: 0, advanceAppliedPaise: 0 };
  data.bills.unshift(invoice);
  const claim = createInsuranceClaim(data, { invoiceId: invoice.id, requestedPaise: toPaise(10000), approvedPaise: toPaise(10000) });
  assert.equal(invoiceBalance(invoice), toPaise(2500));
  postPatientPayment(data, { invoiceId: invoice.id, amountPaise: toPaise(2500), method: 'UPI (simulated)' });
  assert.equal(invoiceBalance(invoice), 0);
  assert.equal(data.payments.length, paymentCount + 1);
  assert.equal(data.ledgerEntries.length, ledgerCount + 1);
  settleInsuranceClaim(data, claim.id, toPaise(10000));
  assert.equal(invoice.status, 'Paid');
  assert.equal(invoice.outstandingPaise, 0);
  assert.equal(data.ledgerEntries.length, ledgerCount + 2);
});

test('discharge keeps the exact bed in cleaning until housekeeping completes it', () => {
  let data = createSeedData();
  for (const [step, actor] of [['booking','Patient'],['token','Receptionist'],['checkin','Receptionist'],['vitals','Nurse'],['consult','Doctor'],['admit','Doctor']]) data = runJourneyStep(data, step, 'MC-1001', actor);
  const admission = data.admissions.find((item) => item.visitId === data.patients[0].currentVisitId && item.status === 'Admitted');
  data = runJourneyStep(data, 'discharge', 'MC-1001', 'Doctor');
  const cleaningBed = data.beds.find((item) => item.id === admission.bedId);
  assert.equal(cleaningBed.status, 'Cleaning');
  assert.equal(cleaningBed.patientId, 'MC-1001');
  assert.equal(data.cleaningTasks[0].status, 'Pending');
  data = runJourneyStep(data, 'clean', 'MC-1001', 'Housekeeping');
  const freedBed = data.beds.find((item) => item.id === admission.bedId);
  assert.equal(freedBed.status, 'Available');
  assert.equal(freedBed.patientId, null);
  assert.equal(data.cleaningTasks[0].status, 'Completed');
});

test('patient and appointment validation rejects invalid data', () => {
  assert.throws(() => validatePatientInput({ name: 'Invalid', age: 999, phone: '123' }), /Age/);
  assert.throws(() => validatePatientInput({ name: 'Invalid', age: 30, phone: '123' }), /10-digit/);
  assert.throws(() => validateAppointmentInput({ patientId: 'MC-1001', doctor: 'Dr A', date: '2020-01-01', time: '10:00' }, [], null, new Date('2026-12-05T10:00:00')), /Past/);
  const booked = [{ id: 'APT-1', patientId: 'MC-1001', doctor: 'Dr A', date: '2026-12-06', time: '10:00', status: 'Confirmed' }];
  assert.throws(() => validateAppointmentInput({ patientId: 'MC-1002', doctor: 'Dr A', date: '2026-12-06', time: '10:00' }, booked, null, new Date('2026-12-05T10:00:00')), /already has/);
});


test('OPD-only visit can complete without admission, surgery or radiology', () => {
  let data = createSeedData();
  for (const [step, actor] of [['booking','Patient'],['token','Receptionist'],['checkin','Receptionist'],['vitals','Nurse'],['consult','Doctor'],['bill','Billing / Cashier'],['summary','Patient']]) data = runJourneyStep(data, step, 'MC-1001', actor);
  const visit = data.visits.find((item) => item.id === data.patients[0].currentVisitId);
  assert.equal(visit.type, 'OPD');
  assert.equal(data.admissions.filter((item) => item.visitId === visit.id).length, 0);
  assert.equal(data.surgeryCases.filter((item) => item.visitId === visit.id).length, 0);
  assert.equal(data.radiologyOrders.filter((item) => item.visitId === visit.id).length, 0);
  assert.equal(data.payments.filter((item) => item.invoiceId === data.bills.find((bill) => bill.visitId === visit.id)?.id).length, 1);
});


test('a patient can start a second visit without losing the first visit history', () => {
  let data = createSeedData();
  for (const [step, actor] of [['booking','Patient'],['token','Receptionist'],['checkin','Receptionist'],['vitals','Nurse'],['consult','Doctor'],['bill','Billing / Cashier'],['summary','Patient']]) data = runJourneyStep(data, step, 'MC-1001', actor);
  const firstVisitId = data.patients[0].currentVisitId;
  assert.equal(data.visits.find((visit) => visit.id === firstVisitId).status, 'Closed');
  data = runJourneyStep(data, 'booking', 'MC-1001', 'Patient');
  assert.equal(data.visits.length, 2);
  assert.notEqual(data.patients[0].currentVisitId, firstVisitId);
  assert.ok(data.journeyEvents.some((event) => event.visitId === firstVisitId && event.stepId === 'consult'));
});

test('existing v3.3 employee and patient records gain new profile fields without reseeding empty payroll', () => {
  const seed = createSeedData();
  const old = structuredClone(seed);
  old.staff = old.staff.map(({ salaryPaise, complianceStatus, ...row }) => row);
  old.patients = old.patients.map(({ nextCheckupDate, ...row }) => row);
  old.payroll = [];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(old));
  const loaded = loadStore();
  assert.ok(loaded.staff.every(row => Number.isInteger(row.salaryPaise) && row.salaryPaise > 0));
  assert.ok(loaded.staff.every(row => row.complianceStatus));
  assert.ok(loaded.patients.every(row => row.nextCheckupDate));
  assert.deepEqual(loaded.payroll, []);
});
