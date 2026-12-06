import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeedData } from '../packages/data/src/seed.js';
import { runJourneyStep } from '../packages/data/src/workflow.js';
import { calculateInvoice, createInsuranceClaim, invoiceBalance, postPatientPayment, settleInsuranceClaim, toPaise } from '../packages/data/src/billing.js';
import { validatePatientInput, validateAppointmentInput } from '../packages/data/src/validation.js';
import { canAccess, canCreate } from '../packages/data/src/permissions.js';
import { loadStore, saveStore, subscribeStore, STORAGE_KEY } from '../packages/data/src/store.js';
import { recordVitals, createClinicalOrder, updateOrderStatus, dispenseMedicine, postExpense, approveExpense, createPurchaseOrder, receivePurchaseOrder, registerEmergencyArrival, mergeEmergencyIdentity, archivePatient, getOwnerMetrics, postPatientCharge } from '../packages/data/src/operations.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const actors = { booking:'Patient', token:'Receptionist', checkin:'Receptionist', vitals:'Nurse', consult:'Doctor', 'lab-order':'Doctor', 'lab-collect':'Lab Technician', 'lab-approve':'Lab Technician', 'radiology-order':'Doctor', 'radiology-report':'Radiologist', dispense:'Pharmacist', admit:'Doctor', surgery:'OT Coordinator', 'blood-issue':'Blood Bank Officer', bill:'Billing / Cashier', claim:'Insurance Desk', discharge:'Doctor', clean:'Housekeeping', summary:'Patient' };
function run(data, ids, patientId='MC-1001') { return ids.reduce((state, step) => runJourneyStep(state, step, patientId, actors[step]), data); }

test('T01 OPD only: booking, consult, pharmacy, payment without IPD/surgery/radiology', () => {
  let d = createSeedData();
  d = run(d, ['booking','token','checkin','vitals','consult','dispense','bill','summary']);
  assert.equal(d.visits[0].status, 'Closed');
  assert.equal(d.admissions.some(x => x.visitId === d.visits[0].id), false);
  assert.equal(d.surgeryCases.some(x => x.visitId === d.visits[0].id), false);
  assert.ok(d.payments.some(x => x.patientId === 'MC-1001'));
});

test('T02 IPD: admission, discharge and cleaning free the exact assigned bed', () => {
  let d = run(createSeedData(), ['booking','token','checkin','vitals','consult','admit','discharge','clean']);
  const admission = d.admissions.find(x => x.visitId === d.visits[0].id);
  const bed = d.beds.find(x => x.id === admission.bedId);
  assert.equal(admission.status, 'Discharged'); assert.equal(bed.status, 'Available'); assert.equal(bed.patientId, null);
});

test('T03 unknown emergency arrival can later merge to a registered identity', () => {
  const d = createSeedData();
  const er = registerEmergencyArrival(d, { name:'Unknown patient · Demo', age:42, complaint:'Road traffic injury', triage:'Red' });
  assert.equal(er.temporaryIdentity, true);
  mergeEmergencyIdentity(d, er.id, 'MC-1001');
  assert.equal(er.patientId, 'MC-1001'); assert.equal(er.temporaryIdentity, false);
});

test('T04 second visit creates a new visit and preserves prior history', () => {
  let d = run(createSeedData(), ['booking','token','checkin','vitals','consult','bill','summary']);
  const first = d.visits[0].id; const firstConsult = d.consultations[0].id;
  d = runJourneyStep(d, 'booking', 'MC-1001', 'Patient');
  assert.notEqual(d.visits[0].id, first); assert.ok(d.visits.some(x => x.id === first)); assert.ok(d.consultations.some(x => x.id === firstConsult));
});

test('T05 insurance allocation leaves patient responsibility of ₹2,500 on ₹12,500 invoice', () => {
  const d = createSeedData();
  const invoice = { id:'INV-T05', patientId:'MC-1001', totalPaise:toPaise(12500), patientPaidPaise:0, insurerApprovedPaise:0, insurerSettledPaise:0, advanceAppliedPaise:0 };
  d.bills.unshift(invoice); const claim = createInsuranceClaim(d, { invoiceId:invoice.id, requestedPaise:toPaise(10000), approvedPaise:toPaise(10000) });
  assert.equal(invoiceBalance(invoice), toPaise(2500)); assert.equal(claim.patientResponsibilityPaise, toPaise(2500));
  settleInsuranceClaim(d, claim.id, toPaise(10000)); postPatientPayment(d, { invoiceId:invoice.id, amountPaise:toPaise(2500) });
  assert.equal(invoice.outstandingPaise, 0);
});

test('T06 manual and automatic invoice lines use the same GST calculator', () => {
  const manual = calculateInvoice({ lines:[{ description:'Consultation', quantity:1, unitPrice:1000, gstRateBps:500 }] });
  const automatic = calculateInvoice({ lines:[{ description:'Consultation', quantity:1, unitPricePaise:toPaise(1000), gstRateBps:500 }] });
  assert.equal(manual.taxPaise, automatic.taxPaise); assert.equal(manual.totalPaise, automatic.totalPaise);
  const d=createSeedData(); const invoice=postPatientCharge(d,{patientId:'MC-1001',description:'Consultation',amountPaise:toPaise(1000),department:'OPD',actor:'Doctor'});
  assert.equal(invoice.taxPaise, manual.taxPaise); assert.equal(invoice.totalPaise, manual.totalPaise);
});

test('T07 expense requires approval and posts to ledger and owner report', () => {
  const d = createSeedData();
  const ledgerBefore = d.ledgerEntries.length;
  const expense = postExpense(d, { description:'Generator diesel', department:'Facilities', amountRupees:2500, actor:'Accounts' });
  assert.equal(d.ledgerEntries.length, ledgerBefore); approveExpense(d, expense.id, 'Hospital Admin');
  assert.equal(d.ledgerEntries.length, ledgerBefore + 1); assert.equal(d.ledgerEntries[0].direction, 'expense'); assert.equal(getOwnerMetrics(d).expensesPaise, toPaise(2500));
});

test('T08 rejects invalid age, phone, past appointment and duplicate booking', () => {
  assert.throws(() => validatePatientInput({ name:'Bad', age:999, phone:'123' }), /Age/);
  assert.throws(() => validatePatientInput({ name:'Bad', age:20, phone:'123' }), /mobile/);
  const d = createSeedData();
  assert.throws(() => validateAppointmentInput({ patientId:'MC-1001', doctor:'Dr. Meera Nair', date:'2020-01-01', time:'10:00' }, [], null, new Date('2026-12-05')), /Past/);
  const existing = [{ id:'A1', patientId:'MC-1001', doctor:'Dr. Meera Nair', date:'2026-12-06', time:'10:00', status:'Confirmed' }];
  assert.throws(() => validateAppointmentInput({ patientId:'MC-1002', doctor:'Dr. Meera Nair', date:'2026-12-06', time:'10:00' }, existing, null, new Date('2026-12-05')), /already/);
});

test('T09 role permissions deny cross-role page and write actions', () => {
  assert.equal(canAccess('Pharmacist','hr'), false); assert.equal(canCreate('Nurse','billing'), false); assert.equal(canAccess('Doctor','consultation'), true);
});

test('T10 archiving a linked patient retains and cancels related history instead of orphaning it', () => {
  const d = createSeedData(); const before = d.appointments.filter(x => x.patientId === 'MC-1014').length;
  archivePatient(d, 'MC-1014', 'Duplicate registration', 'Hospital Admin');
  assert.equal(d.patients.find(x => x.id === 'MC-1014').status, 'Archived');
  assert.equal(d.appointments.filter(x => x.patientId === 'MC-1014').length, before);
  assert.ok(d.appointments.filter(x => x.patientId === 'MC-1014').every(x => x.status === 'Cancelled'));
});

test('T11 intentionally emptied collections remain empty after reload', () => {
  const storage = new Map([[STORAGE_KEY, JSON.stringify({ ...createSeedData(), patients:[], labOrders:[], bills:[] })]]);
  globalThis.localStorage = { getItem:key=>storage.get(key) ?? null, setItem:(key,value)=>storage.set(key,value) };
  const d = loadStore(); assert.deepEqual(d.patients, []); assert.deepEqual(d.labOrders, []); assert.deepEqual(d.bills, []);
});

test('T12 diagnostic and pharmacy actions update shared records and ledger', () => {
  const d = createSeedData();
  const order = createClinicalOrder(d, { kind:'lab', patientId:'MC-1001', name:'CBC', orderedBy:'Dr. Demo' });
  updateOrderStatus(d, { kind:'lab', orderId:order.id, status:'Sample collected', actor:'Lab Technician' });
  updateOrderStatus(d, { kind:'lab', orderId:order.id, status:'Verified', result:'Within range (demo)', actor:'Lab Technician' });
  const med = d.medicines.find(x => x.stock > 1); const before = med.stock;
  dispenseMedicine(d, { patientId:'MC-1001', medicineId:med.id, quantity:1, actor:'Pharmacist' });
  assert.equal(order.status, 'Verified'); assert.equal(med.stock, before - 1); assert.ok(d.ledgerEntries.some(x => x.sourceType === 'clinical-charge'));
});



test('T12 store subscribers receive BroadcastChannel updates', () => {
  const storage = new Map();
  globalThis.localStorage = { getItem:key=>storage.get(key) ?? null, setItem:(key,value)=>storage.set(key,value) };
  globalThis.window = { dispatchEvent:()=>{}, addEventListener:()=>{}, removeEventListener:()=>{} };
  globalThis.CustomEvent = class { constructor(type, init){ this.type=type; this.detail=init?.detail; } };
  globalThis.BroadcastChannel = class { postMessage(data){ this.onmessage?.({ data }); } };
  const received=[];
  // The module-level channel is created on first subscription and fans messages to listeners.
  const off = subscribeStore(value=>received.push(value));
  saveStore({ ...createSeedData(), syncMarker:'broadcast-test' });
  assert.equal(received.at(-1).syncMarker,'broadcast-test');
  off();
});

test('purchase order receipt updates stock and posts a vendor-linked expense', () => {
  const d = createSeedData();
  const po = createPurchaseOrder(d, { vendor:'Demo Medical Supplier', items:[{ name:'Sterile gloves', sku:'PO-GLV-01', quantity:10, unitPrice:12 }], actor:'Inventory Manager' });
  receivePurchaseOrder(d, po.id, 'Inventory Manager');
  assert.equal(po.status, 'Received');
  assert.ok(d.inventory.some(x => x.sku === 'PO-GLV-01' && x.stock === 10));
  assert.ok(d.ledgerEntries.some(x => x.sourceType === 'purchase-order' && x.vendorId === 'Demo Medical Supplier'));
});

test('nurse vitals store a calculated early-warning flag', () => {
  const d = createSeedData();
  const vital = recordVitals(d, { patientId:'MC-1001', bp:'86/54', pulse:138, temperature:39.4, spo2:88, respiratoryRate:28, recordedBy:'Nurse' });
  assert.ok(vital.earlyWarningScore >= 5); assert.equal(vital.alert, 'Escalate');
});

test('T13 command palette shortcut and Escape handling are wired in the app shell', () => {
  const app = fs.readFileSync(path.join(here, '../apps/admin/src/App.jsx'), 'utf8');
  assert.match(app, /e\.key\.toLowerCase\(\) === 'k'/); assert.match(app, /e\.key === 'Escape'/);
});

test('T14 responsive layout defines mobile and tablet breakpoints', () => {
  const css = fs.readFileSync(path.join(here, '../apps/admin/src/styles.css'), 'utf8');
  assert.match(css, /@media\s*\(max-width:\s*768px\)/); assert.match(css, /@media\s*\(max-width:\s*480px\)/);
});

test('T15 print styles exist for printable clinical and financial documents', () => {
  const css = fs.readFileSync(path.join(here, '../apps/admin/src/styles.css'), 'utf8');
  assert.match(css, /@media\s+print/); assert.match(css, /\.data-table|\.profile-detail/);
});


test('dashboard money figures reconcile exactly to same-day ledger entries', () => {
  const d = createSeedData();
  const baseline = getOwnerMetrics(d);
  const at = new Date().toISOString();
  d.ledgerEntries ||= [];
  d.ledgerEntries.push(
    { id: 'QA-LED-INCOME', direction: 'income', amountPaise: 125000, at },
    { id: 'QA-LED-SETTLEMENT', direction: 'settlement', amountPaise: 85000, at },
    { id: 'QA-LED-EXPENSE', direction: 'expense', amountPaise: 30000, at }
  );
  const metrics = getOwnerMetrics(d);
  assert.equal(metrics.revenuePaise, baseline.revenuePaise + 125000);
  assert.equal(metrics.collectionPaise, baseline.collectionPaise + 85000);
  assert.equal(metrics.expensesPaise, baseline.expensesPaise + 30000);
  assert.equal(metrics.profitPaise, metrics.revenuePaise - metrics.expensesPaise);
  assert.equal(metrics.cashNetPaise, metrics.collectionPaise - metrics.expensesPaise);
});
