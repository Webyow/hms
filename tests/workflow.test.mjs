
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedData } from '../packages/data/src/seed.js';
import { journeySteps, runJourneyStep, runPortalAction } from '../packages/data/src/workflow.js';

const storage = new Map();
globalThis.localStorage = { getItem:k=>storage.get(k)||null, setItem:(k,v)=>storage.set(k,v), removeItem:k=>storage.delete(k) };
globalThis.window = { dispatchEvent:()=>{}, addEventListener:()=>{}, removeEventListener:()=>{}, location:{reload:()=>{}} };
globalThis.CustomEvent = class { constructor(type, init){this.type=type;this.detail=init?.detail;} };
globalThis.BroadcastChannel = class { postMessage(){}; set onmessage(value){} };

test('seed contains the required demo master records',()=>{
  const d=createSeedData();
  assert.equal(d.patients.length,60);
  assert.equal(d.doctors.length,15);
  assert.equal(d.beds.length,120);
  assert.equal(d.medicines.length,100);
  assert.ok(d.labOrders.length>0);
  assert.ok(d.bills.length>0);
});

test('the complete connected patient journey updates linked records',()=>{
  let d=createSeedData();
  const actors={booking:'Patient',token:'Receptionist',checkin:'Receptionist',vitals:'Nurse',consult:'Doctor','lab-order':'Doctor','lab-collect':'Lab Technician','lab-approve':'Lab Technician','radiology-order':'Doctor','radiology-report':'Radiologist',dispense:'Pharmacist',admit:'Doctor',surgery:'OT Coordinator','blood-issue':'Blood Bank Officer',bill:'Billing / Cashier',claim:'Insurance Desk',discharge:'Doctor',clean:'Housekeeping',summary:'Patient'};
  for(const step of journeySteps) d=runJourneyStep(d,step.id,'MC-1001',actors[step.id]);
  assert.equal(d.journeyEvents.filter(x=>x.patientId==='MC-1001'&&x.stepId).length,journeySteps.length);
  assert.ok(d.appointments.some(x=>x.patientId==='MC-1001'&&x.token));
  assert.ok(d.vitals.some(x=>x.patientId==='MC-1001'));
  assert.ok(d.consultations.some(x=>x.patientId==='MC-1001'));
  assert.ok(d.labOrders.some(x=>x.patientId==='MC-1001'&&x.status==='Verified'));
  assert.ok(d.radiologyOrders.some(x=>x.patientId==='MC-1001'&&x.status==='Reported'));
  assert.ok(d.prescriptions.some(x=>x.patientId==='MC-1001'));
  assert.ok(d.admissions.some(x=>x.patientId==='MC-1001'));
  assert.ok(d.claims.some(x=>x.patientId==='MC-1001'));
  assert.ok(d.cleaningTasks.some(x=>x.patientId==='MC-1001'));
  assert.equal(d.patients[0].status,'Active');
});

test('workflow enforces order and role permissions',()=>{
  const d=createSeedData();
  assert.throws(()=>runJourneyStep(d,'checkin','MC-1001','Receptionist'),/Complete/);
  assert.throws(()=>runJourneyStep(d,'booking','MC-1001','Pharmacist'),/does not have permission/);
});

test('patient demo actions create simulation records',()=>{
  let d=createSeedData();
  d=runPortalAction(d,'teleconsult','MC-1001','Patient');
  d=runPortalAction(d,'ambulance-sos','MC-1001','Patient');
  d=runPortalAction(d,'family-profile','MC-1001','Patient');
  assert.equal(d.teleconsults.length,1);
  assert.equal(d.ambulanceTrips.length,1);
  assert.equal(d.familyProfiles.length,1);
});
