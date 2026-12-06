import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedData } from '../packages/data/src/seed.js';
import {
  admitPatient, dischargePatient, completeBedCleaning, createConsultation,
  createSurgeryCase, updateSurgeryChecklist, issueBloodUnit,
  createPurchaseOrder, receivePurchaseOrder, payVendorDue,
  createRefund, approveRefund, createPayrollEntry, approvePayroll, payPayroll,
  createDoctorPayout, approveDoctorPayout, payDoctorPayout,
  createPatientAdvance, applyPatientAdvance
} from '../packages/data/src/operations.js';
import { invoiceBalance, toPaise } from '../packages/data/src/billing.js';

test('admission, discharge and housekeeping release the exact bed and clear its patient link', () => {
  const d = createSeedData();
  const admission = admitPatient(d, { patientId: 'MC-1030', ward: 'General A', actor: 'Hospital Admin' });
  const bed = d.beds.find(x => x.id === admission.bedId);
  assert.equal(bed.status, 'Occupied');
  assert.equal(bed.patientId, 'MC-1030');
  const discharged = dischargePatient(d, { admissionId: admission.id, actor: 'Doctor' });
  assert.equal(discharged.bed.id, bed.id);
  assert.equal(bed.status, 'Cleaning');
  assert.equal(bed.patientId, 'MC-1030');
  completeBedCleaning(d, { taskId: discharged.cleaningTask.id, actor: 'Housekeeping' });
  assert.equal(bed.status, 'Available');
  assert.equal(bed.patientId, null);
  assert.equal(discharged.cleaningTask.status, 'Completed');
});

test('consultation and OT checklist create linked, auditable records', () => {
  const d = createSeedData();
  const consult = createConsultation(d, { patientId: 'MC-1001', diagnosis: 'Demo diagnosis', notes: 'Demo clinical note', doctor: 'Dr. Meera Nair' });
  assert.equal(consult.patientId, 'MC-1001');
  const surgery = createSurgeryCase(d, { patientId: 'MC-1001', procedure: 'Demo procedure', date: '2027-01-10', theatre: 'OT-1' });
  updateSurgeryChecklist(d, { caseId: surgery.id, item: 'Identity confirmed', checked: true });
  updateSurgeryChecklist(d, { caseId: surgery.id, item: 'Consent verified', checked: true });
  assert.equal(surgery.status, 'Checklist complete');
  assert.ok(d.eventLog.some(x => x.entityId === surgery.id));
});

test('blood issue checks patient blood group and stock', () => {
  const d = createSeedData();
  const patient = d.patients[0];
  const unit = d.bloodUnits.find(x => x.group === patient.blood && x.units > 0);
  const before = unit.units;
  const issue = issueBloodUnit(d, { unitId: unit.id, patientId: patient.id });
  assert.equal(issue.units, 1);
  assert.equal(unit.units, before - 1);
  assert.throws(() => issueBloodUnit(d, { unitId: unit.id, patientId: 'MC-1002' }), /Blood group does not match/);
});

test('vendor due is paid partially and then fully without duplicate expense posting', () => {
  const d = createSeedData();
  const po = createPurchaseOrder(d, { vendor: 'Demo vendor', actor: 'Inventory Manager', items: [{ name: 'Demo gloves', sku: 'DEMO-GLOVE', quantity: 10, unitPrice: 20 }] });
  receivePurchaseOrder(d, po.id, 'Inventory Manager');
  const due = d.vendorDues.find(x => x.purchaseOrderId === po.id);
  payVendorDue(d, { dueId: due.id, amountRupees: 100, actor: 'Accountant' });
  assert.equal(due.status, 'Partially paid');
  payVendorDue(d, { dueId: due.id, amountRupees: 100, actor: 'Accountant' });
  assert.equal(due.status, 'Paid');
  assert.throws(() => payVendorDue(d, { dueId: due.id, amountRupees: 1 }), /cannot exceed/);
  assert.equal(d.ledgerEntries.filter(x => x.sourceType === 'purchase-order' && x.sourceId === po.id).length, 1);
});

test('refund approval reduces patient payment and restores invoice balance', () => {
  const d = createSeedData();
  const invoice = d.bills.find(x => x.patientPaidPaise > 0);
  const paidBefore = invoice.patientPaidPaise;
  const refund = createRefund(d, { invoiceId: invoice.id, amountRupees: 50, reason: 'Duplicate demo payment' });
  assert.throws(() => createRefund(d, { invoiceId: invoice.id, amountRupees: paidBefore / 100, reason: 'Too much' }), /cannot exceed/);
  approveRefund(d, { refundId: refund.id, actor: 'Accountant' });
  assert.equal(invoice.patientPaidPaise, paidBefore - toPaise(50));
  assert.equal(invoiceBalance(invoice), toPaise(50));
  assert.ok(d.ledgerEntries.some(x => x.sourceType === 'patient-refund' && x.sourceId === refund.id));
});

test('patient advance is applied only to that patient invoice and only once', () => {
  const d = createSeedData();
  const invoice = d.bills.find(x => x.patientId === 'MC-1001' && invoiceBalance(x) > 0);
  const advance = createPatientAdvance(d, { patientId: 'MC-1001', amountRupees: 100 });
  applyPatientAdvance(d, { advanceId: advance.id, invoiceId: invoice.id, amountRupees: 75 });
  assert.equal(advance.balancePaise, toPaise(25));
  assert.throws(() => applyPatientAdvance(d, { advanceId: advance.id, invoiceId: d.bills.find(x => x.patientId !== 'MC-1001').id, amountRupees: 1 }), /same patient/);
});

test('payroll and doctor payout require approval before posting expense', () => {
  const d = createSeedData();
  const payroll = createPayrollEntry(d, { employeeId: d.staff[0].id, period: '2026-12', grossRupees: 30000, deductionsRupees: 1000 });
  assert.throws(() => payPayroll(d, { payrollId: payroll.id }), /Only approved/);
  approvePayroll(d, { payrollId: payroll.id });
  payPayroll(d, { payrollId: payroll.id });
  assert.equal(payroll.status, 'Paid');
  assert.ok(d.ledgerEntries.some(x => x.sourceType === 'payroll' && x.sourceId === payroll.id));

  const payout = createDoctorPayout(d, { doctorId: d.doctors[0].id, period: '2026-12', consultationCount: 24, amountRupees: 12000 });
  approveDoctorPayout(d, { payoutId: payout.id });
  payDoctorPayout(d, { payoutId: payout.id });
  assert.equal(payout.status, 'Paid');
  assert.ok(d.ledgerEntries.some(x => x.sourceType === 'doctor-payout' && x.sourceId === payout.id));
});

test('doctor e-prescription is linked and pharmacy dispensing consumes its remaining quantity', async () => {
  const d = createSeedData();
  const { createPrescription, dispenseMedicine } = await import('../packages/data/src/operations.js');
  const medicine = d.medicines.find(x => x.stock >= 3);
  const rx = createPrescription(d, { patientId: 'MC-1001', medicineId: medicine.id, dosage: '1 tablet', frequency: 'Twice daily', duration: '3 days', quantity: 3, doctor: 'Dr. Meera Nair' });
  dispenseMedicine(d, { patientId: 'MC-1001', medicineId: medicine.id, prescriptionId: rx.id, quantity: 2, actor: 'Pharmacist' });
  assert.equal(rx.status, 'Partially dispensed');
  assert.equal(rx.dispensedQuantity, 2);
  assert.throws(() => dispenseMedicine(d, { patientId: 'MC-1001', medicineId: medicine.id, prescriptionId: rx.id, quantity: 2, actor: 'Pharmacist' }), /exceeds the active prescription/);
  dispenseMedicine(d, { patientId: 'MC-1001', medicineId: medicine.id, prescriptionId: rx.id, quantity: 1, actor: 'Pharmacist' });
  assert.equal(rx.status, 'Dispensed');
  assert.equal(d.dispensations.filter(x => x.prescriptionId === rx.id).length, 2);
});

test('patient registration rejects duplicate mobile and creates a linked audit record', async () => {
  const d = createSeedData();
  const { registerPatient } = await import('../packages/data/src/operations.js');
  const row = registerPatient(d, { name:'Demo New Patient', age:'31', sex:'Female', phone:'9876501234', blood:'A+', department:'General Medicine' }, 'Receptionist');
  assert.match(row.id, /^MC-/);
  assert.equal(row.status, 'Active');
  assert.ok(d.eventLog.some(x => x.entityId === row.id && x.action === 'registered'));
  assert.throws(() => registerPatient(d, { name:'Duplicate', age:'30', sex:'Male', phone:'9876501234' }), /already registered/);
});

test('ambulance trip state transitions are controlled and auditable', async () => {
  const d = createSeedData();
  const { createAmbulanceTrip, updateAmbulanceTripStatus } = await import('../packages/data/src/operations.js');
  const trip = createAmbulanceTrip(d, { callerName:'Demo caller', phone:'9876500000', pickup:'Demo Street', destination:'MediCore Hospital', actor:'Ambulance Desk' });
  assert.throws(() => updateAmbulanceTripStatus(d, { tripId:trip.id, status:'Completed' }), /Cannot move/);
  updateAmbulanceTripStatus(d, { tripId:trip.id, status:'Dispatched' });
  updateAmbulanceTripStatus(d, { tripId:trip.id, status:'On scene' });
  updateAmbulanceTripStatus(d, { tripId:trip.id, status:'Transporting' });
  updateAmbulanceTripStatus(d, { tripId:trip.id, status:'Completed' });
  assert.equal(trip.status, 'Completed');
});

test('approved expense payment appears in cash book without duplicate expense posting', async () => {
  const d = createSeedData();
  const { postExpense, approveExpense, payExpense } = await import('../packages/data/src/operations.js');
  const expense = postExpense(d, { description:'Demo generator fuel', department:'Facilities', amountRupees:2500, actor:'HR Manager' });
  approveExpense(d, expense.id, 'Hospital Admin');
  const ledgerCount = d.ledgerEntries.filter(x => x.sourceId === expense.id).length;
  payExpense(d, { expenseId:expense.id, actor:'Accountant', method:'UPI' });
  assert.equal(expense.status, 'Paid');
  assert.equal(d.ledgerEntries.filter(x => x.sourceId === expense.id).length, ledgerCount);
  assert.ok(d.cashBook.some(x => x.sourceId === expense.id && x.direction === 'Payment'));
});

test('clinical consultation and blood component issue post GST-inclusive patient charges', () => {
  const d = createSeedData();
  const patient = d.patients[0];
  const consult = createConsultation(d, { patientId:patient.id, doctor:patient.doctor, diagnosis:'Demo diagnosis', notes:'Clinical note' });
  const bloodUnit = d.bloodUnits.find(x=>x.group===patient.blood&&x.units>0);
  const issue = issueBloodUnit(d, { unitId:bloodUnit.id, patientId:patient.id });
  const invoices = d.bills.filter(x=>x.patientId===patient.id);
  assert.ok(invoices.length >= 1);
  assert.ok(invoices.some(x=>x.lines.some(line=>line.description.includes('Consultation'))));
  assert.ok(invoices.some(x=>x.lines.some(line=>line.description.includes('Blood bank'))));
  assert.ok(d.ledgerEntries.some(x=>x.sourceType==='clinical-charge'&&x.patientId===patient.id));
  assert.equal(issue.patientId, consult.patientId);
});

test('inventory receive demo action creates purchase order, stock receipt and linked vendor expense', async () => {
  const d = createSeedData();
  const { runPortalAction } = await import('../packages/data/src/workflow.js');
  const next = runPortalAction(d, 'inventory-receive', 'MC-1001', 'Inventory Manager');
  assert.equal(next.purchaseOrders[0].status, 'Received');
  assert.ok(next.vendorDues.some(x=>x.purchaseOrderId===next.purchaseOrders[0].id));
  assert.ok(next.ledgerEntries.some(x=>x.sourceType==='purchase-order'&&x.sourceId===next.purchaseOrders[0].id));
});

test('nurse medication administration requires a dispensed patient prescription', async () => {
  const d = createSeedData();
  const { createPrescription, dispenseMedicine, recordMedicationAdministration } = await import('../packages/data/src/operations.js');
  const medicine = d.medicines.find(x=>x.stock>0);
  const rx = createPrescription(d,{patientId:'MC-1001',medicineId:medicine.id,dosage:'1 tablet',frequency:'Daily',duration:'2 days',quantity:2});
  assert.throws(()=>recordMedicationAdministration(d,{prescriptionId:rx.id,patientId:'MC-1001',dose:'1 tablet'}),/must be dispensed/);
  dispenseMedicine(d,{patientId:'MC-1001',medicineId:medicine.id,prescriptionId:rx.id,quantity:2,actor:'Pharmacist'});
  const row=recordMedicationAdministration(d,{prescriptionId:rx.id,patientId:'MC-1001',dose:'1 tablet',actor:'Nurse'});
  assert.equal(row.status,'Administered');
  assert.ok(d.eventLog.some(x=>x.entityId===row.id&&x.action==='administered'));
});

test('insurance pre-authorisation validates identity, amount and approval decision', async () => {
  const d = createSeedData();
  const { createInsurancePreauth, decideInsurancePreauth } = await import('../packages/data/src/operations.js');
  const row = createInsurancePreauth(d, { patientId:'MC-1001', insurer:'Demo Health Cover', policyNumber:'POL-DEMO-001', diagnosis:'Demo admission', requestedRupees:50000, actor:'Insurance Desk' });
  assert.equal(row.status,'Submitted');
  assert.throws(()=>decideInsurancePreauth(d,{preauthId:row.id,decision:'Approved',approvedRupees:1000}),/do not match/);
  decideInsurancePreauth(d,{preauthId:row.id,decision:'Partially approved',approvedRupees:25000,actor:'Insurance Desk'});
  assert.equal(row.status,'Partially approved');
  assert.equal(row.approvedPaise,toPaise(25000));
});

test('pharmacy purchase receipt updates medicine batch and expiry before dispensing', () => {
  const d = createSeedData();
  const medicine = d.medicines[0];
  const before = medicine.stock;
  const po = createPurchaseOrder(d, { vendor:'Demo Pharma Supplier', actor:'Inventory Manager', items:[{ medicineId:medicine.id, quantity:20, unitPrice:medicine.price, batch:'NEW-DEMO-BATCH', expiry:'2028-12-31' }] });
  receivePurchaseOrder(d, po.id, 'Inventory Manager');
  assert.equal(medicine.stock, before+20);
  assert.equal(medicine.batch,'NEW-DEMO-BATCH');
  assert.equal(medicine.expiry,'2028-12-31');
});

test('insurance claim must reference an approved pre-authorisation for the same patient', async () => {
  const d = createSeedData();
  const { createInsurancePreauth, decideInsurancePreauth } = await import('../packages/data/src/operations.js');
  const { createInvoiceForVisit, createInsuranceClaim } = await import('../packages/data/src/index.js');
  const invoice = createInvoiceForVisit(d,{patientId:'MC-1001',department:'IPD',actor:'Billing',lines:[{description:'Demo IPD charge',quantity:1,unitPricePaise:toPaise(20000),gstRateBps:500}]});
  const preauth = createInsurancePreauth(d,{patientId:'MC-1001',insurer:'Demo Cover',policyNumber:'POL-1001',diagnosis:'Demo diagnosis',requestedRupees:10000});
  decideInsurancePreauth(d,{preauthId:preauth.id,decision:'Approved',approvedRupees:10000});
  const claim = createInsuranceClaim(d,{invoiceId:invoice.id,preauthId:preauth.id,requestedPaise:toPaise(10000),approvedPaise:toPaise(10000)});
  assert.equal(claim.preauthId,preauth.id);
  assert.throws(()=>createInsuranceClaim(d,{invoiceId:invoice.id,preauthId:preauth.id,requestedPaise:toPaise(15000),approvedPaise:toPaise(10000)}),/cannot exceed|active insurance claim/);
});
