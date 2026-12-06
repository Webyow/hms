import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedData } from '../packages/data/src/seed.js';
import { runJourneyStep } from '../packages/data/src/workflow.js';
import {
  bookAppointment, recordVitals, createConsultation, createClinicalOrder,
  updateOrderStatus, createPrescription, dispenseMedicine, admitPatient,
  createSurgeryCase, updateSurgeryChecklist, issueBloodUnit,
  createInvoiceForVisit, dischargePatient, completeBedCleaning
} from '../packages/data/src/operations.js';
import { createInsuranceClaim, settleInsuranceClaim, postPatientPayment, toPaise, invoiceOutstanding } from '../packages/data/src/billing.js';

test('multi-workspace IPD journey keeps one invoice, exact bed and reconciled insurer/patient balances', () => {
  let d = createSeedData();
  const patientId = 'MC-1031';
  const patient = d.patients.find(x => x.id === patientId);
  const doctor = d.doctors[0];
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate()+1);
  const date = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth()+1).padStart(2,'0')}-${String(tomorrow.getDate()).padStart(2,'0')}`;

  bookAppointment(d, { patientId, doctor:doctor.name, date, time:'11:00', actor:'Patient' });
  d = runJourneyStep(d, 'booking', patientId, 'Receptionist');
  const visitId = d.patients.find(x=>x.id===patientId).currentVisitId;
  d = runJourneyStep(d, 'token', patientId, 'Receptionist');
  d = runJourneyStep(d, 'checkin', patientId, 'Receptionist');
  recordVitals(d, { patientId, bp:'122/80', pulse:78, temperature:36.8, spo2:98, respiratoryRate:16, recordedBy:'Nurse' });
  createConsultation(d, { patientId, doctor:doctor.name, diagnosis:'Demo diagnosis', icd10:'R50.9', notes:'Demo clinical note', actor:'Doctor' });
  const lab = createClinicalOrder(d, { kind:'lab', patientId, name:'Complete Blood Count', orderedBy:doctor.name });
  updateOrderStatus(d, { kind:'lab', orderId:lab.id, status:'Sample collected', actor:'Lab Technician' });
  updateOrderStatus(d, { kind:'lab', orderId:lab.id, status:'Processing', actor:'Lab Technician' });
  updateOrderStatus(d, { kind:'lab', orderId:lab.id, status:'Verified', result:'Demo report verified', actor:'Lab Technician' });
  const medicine = d.medicines.find(x => x.stock > 5);
  const rx = createPrescription(d, { patientId, medicineId:medicine.id, dosage:'1 tablet', frequency:'Twice daily', duration:'3 days', quantity:3, doctor:doctor.name });
  dispenseMedicine(d, { patientId, medicineId:medicine.id, prescriptionId:rx.id, quantity:3, actor:'Pharmacist' });
  const admission = admitPatient(d, { patientId, ward:'General A', doctor:doctor.name, actor:'Doctor' });
  const bed = d.beds.find(x => x.id === admission.bedId);
  const surgery = createSurgeryCase(d, { patientId, procedure:'Demo procedure', date, theatre:'OT-2', surgeon:doctor.name });
  for (const item of ['Identity confirmed','Consent verified','Site marked','Anaesthesia review']) updateSurgeryChecklist(d, { caseId:surgery.id, item, checked:true, actor:'OT Coordinator' });
  const bloodUnit = d.bloodUnits.find(x => x.group === patient.blood && x.units > 0);
  issueBloodUnit(d, { unitId:bloodUnit.id, patientId, actor:'Blood Bank Officer' });

  const invoice = createInvoiceForVisit(d, { patientId, visitId, department:'IPD', actor:'Billing / Cashier', lines:[{description:'IPD package',quantity:1,unitPricePaise:toPaise(12500),gstRateBps:500}] });
  assert.equal(d.bills.filter(x => x.visitId === d.patients.find(x=>x.id===patientId).currentVisitId).length, 1, 'all visit charges consolidate to one invoice');
  const postedCharges = d.ledgerEntries.filter(x => x.sourceId === invoice.id && x.direction === 'income').reduce((sum,x)=>sum+x.amountPaise,0);
  assert.equal(postedCharges, invoice.totalPaise, 'GST-inclusive invoice charges equal linked income ledger postings');
  const claim = createInsuranceClaim(d, { invoiceId:invoice.id, requestedPaise:toPaise(10000), approvedPaise:toPaise(10000) });
  postPatientPayment(d, { invoiceId:invoice.id, amountPaise:invoice.patientBalancePaise, method:'UPI (simulated)' });
  settleInsuranceClaim(d, claim.id, claim.approvedPaise);
  assert.equal(invoiceOutstanding(invoice), 0);

  const discharged = dischargePatient(d, { admissionId:admission.id, actor:'Doctor', summary:'Demo discharge summary' });
  assert.equal(discharged.bed.id, bed.id);
  assert.equal(bed.status,'Cleaning');
  completeBedCleaning(d, { taskId:discharged.cleaningTask.id, actor:'Housekeeping' });
  assert.equal(bed.status,'Available');
  assert.equal(bed.patientId,null);
  d = runJourneyStep(d, 'summary', patientId, 'Patient');
  assert.equal(d.visits.find(x=>x.id===d.patients.find(x=>x.id===patientId).currentVisitId).status,'Closed');
  assert.ok(d.journeyEvents.some(x=>x.patientId===patientId&&x.stepId==='lab-approve'));
  assert.ok(d.journeyEvents.some(x=>x.patientId===patientId&&x.stepId==='surgery'));
});
