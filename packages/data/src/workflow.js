
import { createInsuranceClaim, toPaise, postPatientPayment } from './billing.js';
import { postPatientCharge, createPurchaseOrder, receivePurchaseOrder } from './operations.js';

export const journeySteps = [
  { id:'booking', label:'Appointment booked', app:'patient', roles:['Patient','Receptionist','Hospital Admin','Super Admin'] },
  { id:'token', label:'QR queue token issued', app:'reception', roles:['Receptionist','Hospital Admin','Super Admin'] },
  { id:'checkin', label:'Reception check-in', app:'reception', roles:['Receptionist','Hospital Admin','Super Admin'] },
  { id:'vitals', label:'Nurse records vitals', app:'nurse', roles:['Nurse','Hospital Admin','Super Admin'] },
  { id:'consult', label:'Doctor consultation', app:'doctor', roles:['Doctor','Hospital Admin','Super Admin'] },
  { id:'lab-order', label:'Laboratory order', app:'doctor', roles:['Doctor','Hospital Admin','Super Admin'] },
  { id:'lab-collect', label:'Sample collected', app:'lab', roles:['Lab Technician','Hospital Admin','Super Admin'] },
  { id:'lab-approve', label:'Lab report approved', app:'lab', roles:['Lab Technician','Hospital Admin','Super Admin'] },
  { id:'radiology-order', label:'Radiology order scheduled', app:'doctor', roles:['Doctor','Hospital Admin','Super Admin'] },
  { id:'radiology-report', label:'Radiology report completed', app:'radiology', roles:['Radiologist','Hospital Admin','Super Admin'] },
  { id:'dispense', label:'Pharmacy dispensed', app:'pharmacy', roles:['Pharmacist','Hospital Admin','Super Admin'] },
  { id:'admit', label:'IPD admission and bed allocated', app:'admin', roles:['Doctor','Receptionist','Hospital Admin','Super Admin'] },
  { id:'surgery', label:'Surgical safety checklist', app:'ot', roles:['OT Coordinator','Doctor','Hospital Admin','Super Admin'] },
  { id:'blood-issue', label:'Blood component issued', app:'blood-bank', roles:['Blood Bank Officer','Hospital Admin','Super Admin'] },
  { id:'bill', label:'GST invoice generated', app:'billing', roles:['Billing / Cashier','Accountant','Hospital Admin','Super Admin'] },
  { id:'claim', label:'Insurance claim submitted', app:'billing', roles:['Insurance Desk','Accountant','Hospital Admin','Super Admin'] },
  { id:'discharge', label:'Discharge summary completed', app:'doctor', roles:['Doctor','Hospital Admin','Super Admin'] },
  { id:'clean', label:'Bed cleaning completed', app:'housekeeping', roles:['Housekeeping','Hospital Admin','Super Admin'] },
  { id:'summary', label:'Patient views summary and pays', app:'patient', roles:['Patient','Billing / Cashier','Hospital Admin','Super Admin'] }
 ];

// A visit is a graph of ordered actions, not a mandatory 19-step conveyor belt.
// Optional diagnostics, pharmacy, IPD, surgery and blood-bank actions are enabled only when ordered.
const prerequisites = {
  token: ['booking'], checkin: ['booking', 'token'], vitals: ['checkin'], consult: ['vitals'],
  'lab-order': ['consult'], 'lab-collect': ['lab-order'], 'lab-approve': ['lab-collect'],
  'radiology-order': ['consult'], 'radiology-report': ['radiology-order'], dispense: ['consult'],
  admit: ['consult'], surgery: ['admit'], 'blood-issue': ['admit'], bill: ['consult'],
  claim: ['bill'], discharge: ['admit'], clean: ['discharge'], summary: ['bill']
};

const makeId = (prefix, list=[]) => `${prefix}-${String(Date.now()).slice(-6)}-${list.length+1}`;
export function runJourneyStep(input, stepId, patientId='MC-1001', actor='Hospital Admin') {
  const data = structuredClone(input);
  const patient = data.patients.find(p => p.id === patientId) || data.patients[0];
  if (!patient) throw new Error('No demo patient is available.');
  const step = journeySteps.find(x => x.id === stepId);
  if (!step) throw new Error('Unknown journey step.');
  if (!step.roles.includes(actor)) throw new Error(`${actor} does not have permission to complete this step.`);
  const activeVisit = (data.visits || []).find((visit) => visit.patientId === patient.id && ['Open', 'Admitted'].includes(visit.status));
  if (stepId === 'booking' && activeVisit) throw new Error('This patient already has an open visit. Close the current visit before booking another.');
  const already = data.journeyEvents.some((event) => event.patientId === patient.id && event.stepId === stepId && (stepId === 'booking' ? event.visitId === activeVisit?.id : (!patient.currentVisitId ? !event.visitId : event.visitId === patient.currentVisitId)));
  if (already) throw new Error('This journey step has already been completed for the current visit.');
  const completedSteps = new Set(data.journeyEvents.filter((e) => e.patientId === patient.id && (!e.visitId || e.visitId === patient.currentVisitId)).map((e) => e.stepId));
  const missing = (prerequisites[stepId] || []).filter((required) => !completedSteps.has(required));
  if (missing.length) {
    const labels = missing.map((id) => journeySteps.find((item) => item.id === id)?.label || id);
    throw new Error(`Complete required action: ${labels.join(', ')}.`);
  }
  const today = new Date().getFullYear() + '-' + String(new Date().getMonth()+1).padStart(2,'0') + '-' + String(new Date().getDate()).padStart(2,'0');
  data.visits ||= [];
  if (stepId === 'booking' || !patient.currentVisitId) {
    if (stepId === 'booking') {
      const visit = { id: makeId('VIS', data.visits), patientId: patient.id, type: 'OPD', status: 'Open', location: 'Reception', startedAt: new Date().toISOString() };
      data.visits.unshift(visit); patient.currentVisitId = visit.id;
    }
  }
  const visitId = patient.currentVisitId || null;
  const doctor = data.doctors.find(d => d.id === patient.doctorId) || data.doctors[0];
  const event = { id: makeId('JRN', data.journeyEvents), patientId:patient.id, visitId, patient:patient.name, stepId, step:step.label, actor, at:today, note:`Completed by ${actor}` };
  if (stepId === 'booking') {
    let row = data.appointments.find(x => x.patientId === patient.id && !x.visitId && x.status !== 'Cancelled' && x.date >= today);
    if (row) { row.visitId = visitId; row.status = 'Confirmed'; }
    else { row={id:makeId('APT',data.appointments),patient:patient.name,patientId:patient.id,visitId,doctor:doctor?.name||'Duty doctor',department:patient.department||'General Medicine',date:today,time:'10:30',type:'Consultation',status:'Confirmed'}; data.appointments.unshift(row); }
    event.recordId=row.id;
  } else if (stepId === 'token') {
    const appt=data.appointments.find(x=>x.patientId===patient.id && (!x.visitId || x.visitId===visitId) && x.status!=='Cancelled');
    if (!appt) throw new Error('No active appointment exists for this visit.');
    appt.token=`Q-${String(data.appointments.indexOf(appt)+1).padStart(3,'0')}`; appt.qrStatus='Issued'; event.recordId=appt.id;
  } else if (stepId === 'checkin') {
    const appt=data.appointments.find(x=>x.patientId===patient.id && (!x.visitId || x.visitId===visitId) && x.status!=='Cancelled');
    if (!appt) throw new Error('No active appointment exists for this visit.');
    appt.status='Checked in';
  } else if (stepId === 'vitals') {
    data.vitals.unshift({id:makeId('VIT',data.vitals),patientId:patient.id,visitId,patient:patient.name,bp:'122/80',pulse:78,temperature:36.8,spo2:98,recordedAt:today,earlyWarningScore:0});
  } else if (stepId === 'consult') {
    data.consultations.unshift({id:makeId('CON',data.consultations),patientId:patient.id,visitId,patient:patient.name,doctor:doctor?.name||'Duty doctor',diagnosis:'Acute viral syndrome (demo)',icd10:'B34.9',notes:'Hydration, rest and review if symptoms worsen.',date:today,status:'Signed'});
    postPatientCharge(data, { patientId:patient.id, visitId, description:`Consultation · ${doctor?.name||'Duty doctor'}`, amountPaise:Number(doctor?.consultationFeePaise||toPaise(500)), department:patient.department||'OPD', actor });
  } else if (stepId === 'lab-order') {
    data.labOrders.unshift({id:makeId('LAB',data.labOrders),patientId:patient.id,visitId,patient:patient.name,test:'Complete Blood Count',priority:'Routine',orderedBy:doctor?.name||'Duty doctor',status:'Ordered',result:''});
    postPatientCharge(data, { patientId:patient.id, visitId, description:'Laboratory: Complete Blood Count', amountPaise:toPaise(350), department:'Laboratory', actor:actor });
  } else if (stepId === 'lab-collect' || stepId === 'lab-approve') {
    const order=data.labOrders.find(x=>x.patientId===patient.id && (!x.visitId || x.visitId===visitId) && !['Verified','Cancelled'].includes(x.status));
    if (!order) throw new Error('No open laboratory order exists for this visit.');
    if (stepId==='lab-approve' && !['Sample collected','Processing'].includes(order.status)) throw new Error('Collect the sample before approving the laboratory report.');
    order.status=stepId==='lab-collect'?'Sample collected':'Verified'; if(stepId==='lab-approve') order.result='Haemogram within demo reference range';
  } else if (stepId === 'radiology-order') {
    data.radiologyOrders.unshift({id:makeId('RAD',data.radiologyOrders),patientId:patient.id,visitId,patient:patient.name,study:'Chest X-ray',date:today,status:'Scheduled'});
    postPatientCharge(data, { patientId:patient.id, visitId, description:'Radiology: Chest X-ray', amountPaise:toPaise(650), department:'Radiology', actor:actor });
  } else if (stepId === 'radiology-report') {
    const order=data.radiologyOrders.find(x=>x.patientId===patient.id && (!x.visitId || x.visitId===visitId) && !['Reported','Cancelled'].includes(x.status)); if(!order) throw new Error('No open radiology order exists for this visit.'); order.status='Reported';order.report='No acute abnormality identified (demo report)';
  } else if (stepId === 'dispense') {
    const medicine=data.medicines.find(x=>x.stock>0 && (!x.expiry || !/^\d{2}-\d{4}$/.test(x.expiry) || (()=>{const [m,y]=x.expiry.split('-').map(Number);return new Date(y,m,0)>=new Date()})()));
    if (!medicine) throw new Error('No unexpired medicine is available in demo stock.');
    medicine.stock=Math.max(0,medicine.stock-1); const rx={id:makeId('RX',data.prescriptions),patientId:patient.id,visitId,patient:patient.name,medicine:medicine.name,quantity:1,status:'Dispensed',date:today}; data.prescriptions.unshift(rx); postPatientCharge(data, { patientId:patient.id, visitId, description:`Pharmacy: ${medicine.name}`, amountPaise:toPaise(medicine.price), department:'Pharmacy', actor });
  } else if (stepId === 'admit') {
    if (data.admissions.some((item) => item.patientId === patient.id && item.status === 'Admitted')) throw new Error('This patient already has an active admission.');
    const bed=data.beds.find(x=>x.status==='Available' && !x.patientId);
    if (!bed) throw new Error('No available demo bed.');
    bed.status='Occupied'; bed.patientId=patient.id;
    data.admissions.unshift({id:makeId('ADM',data.admissions),patientId:patient.id,visitId,patient:patient.name,ward:bed.ward,bed:bed.bed,bedId:bed.id,doctor:doctor?.name||'Duty doctor',date:today,status:'Admitted'});
    patient.status='Admitted';
    const visit=data.visits.find((item)=>item.id===visitId); if(visit){visit.type='IPD';visit.location=`${bed.ward} · ${bed.bed}`;visit.status='Admitted';}
  } else if (stepId === 'surgery') {
    const surgery={id:makeId('OT',data.surgeryCases),patientId:patient.id,visitId,patient:patient.name,procedure:'Diagnostic laparoscopy (simulation)',checklist:['Identity confirmed','Consent verified','Site marked','Anaesthesia review'],status:'Checklist complete',date:today,procedureChargePaise:toPaise(5000),chargePosted:true}; data.surgeryCases.unshift(surgery); postPatientCharge(data, { patientId:patient.id, visitId, description:`Surgery · ${surgery.procedure}`, amountPaise:surgery.procedureChargePaise, department:'OT', actor });
  } else if (stepId === 'blood-issue') {
    const unit=data.bloodUnits.find(x=>x.status==='Available'&&x.group===patient.blood&&Number(x.units)>0); if(!unit) throw new Error(`No available ${patient.blood} demo blood unit. Verify compatibility and stock with the blood bank.`); unit.units=Math.max(0,unit.units-1); if(unit.units===0)unit.status='Issued'; data.bloodIssues ||= []; data.bloodIssues.unshift({id:makeId('BLD-ISS',data.bloodIssues),unitId:unit.id,patientId:patient.id,patient:patient.name,group:unit.group,component:unit.component,units:1,issuedAt:new Date().toISOString(),issuedBy:actor,status:'Issued'}); postPatientCharge(data, { patientId:patient.id, visitId, description:`Blood bank · ${unit.component} ${unit.group}`, amountPaise:Number(unit.chargePaise||toPaise(2500)), department:'Blood Bank', actor });
  } else if (stepId === 'bill') {
    const invoice = postPatientCharge(data, { patientId:patient.id, visitId, description:'Consultation and care services', amountPaise:toPaise(10000), department:visitId && data.visits.find(v=>v.id===visitId)?.type==='IPD'?'IPD':'OPD', actor });
    event.recordId = invoice.id;
  } else if (stepId === 'claim') {
    const invoice = data.bills.find((item) => item.visitId === visitId);
    if (!invoice) throw new Error('Create the visit invoice before submitting an insurance claim.');
    if (data.claims.some((item) => item.invoiceId === invoice.id)) throw new Error('An insurance claim already exists for this invoice.');
    const claim = createInsuranceClaim(data, { invoiceId: invoice.id, requestedPaise: toPaise(10000), approvedPaise: toPaise(10000) });
    invoice.insurerApprovedPaise = claim.approvedPaise;
    invoice.patientResponsibilityPaise = claim.patientResponsibilityPaise;
    event.recordId = claim.id;
  } else if (stepId === 'discharge') {
    const admission=data.admissions.find(x=>x.patientId===patient.id && x.status==='Admitted' && (!visitId || x.visitId===visitId));
    if (!admission) throw new Error('No active admission was found for this patient visit.');
    const bed=data.beds.find(x=>x.id===admission.bedId);
    if (!bed || bed.patientId !== patient.id || bed.status !== 'Occupied') throw new Error('The admission bed assignment is inconsistent; discharge was stopped.');
    admission.status='Discharged'; admission.dischargedAt=new Date().toISOString();
    bed.status='Cleaning'; bed.dischargeVisitId=visitId;
    const task={id:makeId('CLN',data.cleaningTasks),bedId:bed.id,bed:bed.bed,ward:bed.ward,status:'Pending',patientId:patient.id,visitId,admissionId:admission.id,createdAt:new Date().toISOString()};
    data.cleaningTasks.unshift(task); event.recordId=admission.id;
    patient.status='Active';
    const visit=data.visits.find((item)=>item.id===visitId); if(visit){visit.status='Discharged';visit.location='Awaiting bed cleaning';visit.closedAt=new Date().toISOString();}
  } else if (stepId === 'clean') {
    const task=data.cleaningTasks.find(x=>x.patientId===patient.id && x.visitId===visitId && x.status==='Pending');
    if (!task) throw new Error('No pending bed-cleaning task exists for this discharged visit.');
    const bed=data.beds.find(x=>x.id===task.bedId);
    if (!bed || bed.status!=='Cleaning' || bed.patientId!==patient.id) throw new Error('Bed is not in the expected cleaning state.');
    task.status='Completed'; task.completedAt=new Date().toISOString();
    bed.status='Available'; bed.patientId=null; delete bed.dischargeVisitId; event.recordId=task.id;
  } else if (stepId === 'summary') {
    const activeAdmission = data.admissions.find((item) => item.visitId === visitId && item.status === 'Discharged');
    if (activeAdmission && !data.cleaningTasks.some((task) => task.admissionId === activeAdmission.id && task.status === 'Completed')) throw new Error('Housekeeping must complete bed cleaning before the IPD summary is closed.');
    const bill=data.bills.find(x=>x.visitId===visitId);
    if (bill) {
      const due = Math.max(0, Number(bill.totalPaise || 0) - Number(bill.patientPaidPaise || 0) - Number(bill.insurerApprovedPaise || 0) - Number(bill.advanceAppliedPaise || 0));
      if (due > 0) postPatientPayment(data, { invoiceId: bill.id, amountPaise: due, method: 'UPI (simulated)', reference: 'MC-DEMO-UPI' });
      bill.paidOn=today;
    }
    const visit = data.visits.find((item) => item.id === visitId); if (visit) { visit.status = 'Closed'; visit.location = 'Home / follow-up'; visit.closedAt = new Date().toISOString(); }
  }
  if (!data.journeyEvents.some((item) => item.stepId === stepId && item.patientId === patient.id && (item.visitId || null) === (visitId || null))) data.journeyEvents.unshift(event);
  data.eventLog ||= [];
  data.eventLog.unshift({ id: makeId('AUD', data.eventLog), entityType: 'patient-visit', entityId: visitId || patient.id, patientId: patient.id, visitId, action: stepId, actor, at: new Date().toISOString(), oldValue: null, newValue: { step: step.label, recordId: event.recordId || null } });
  data.activity.unshift({title:step.label,detail:`${patient.name} · ${patient.id}`,time:new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),kind:'patient'});
  data.notifications.unshift({id:makeId('NTF',data.notifications),title:step.label,detail:`${patient.name} · ${actor}`,read:false,kind:'info'});
  return data;
}

export const portalActionCatalog = {
  patient: [
    {id:'find-doctor',label:'Find a doctor',description:'Browse demo specialists and departments'},
    {id:'family-profile',label:'Add family profile',description:'Create a linked family member profile'},
    {id:'teleconsult',label:'Start teleconsultation',description:'Open a simulated video consultation room'},
    {id:'medicine-reminder',label:'Create medicine reminder',description:'Set a reminder from a demo prescription'},
    {id:'ambulance-sos',label:'Ambulance SOS',description:'Create a simulated ambulance request'},
    {id:'patient-feedback',label:'Submit feedback',description:'Record a patient experience rating'}
  ],
  doctor: [{id:'ai-scribe',label:'AI medical scribe',description:'Generate a clearly simulated consultation draft'}],
  nurse: [{id:'shift-handover',label:'Shift handover',description:'Record nursing handover notes'}],
  emergency: [{id:'emergency-triage',label:'Record emergency triage',description:'Create a demo emergency triage record'}],
  ambulance: [{id:'ambulance-dispatch',label:'Update ambulance trip',description:'Create a simulated dispatch update'}],
  inventory: [{id:'inventory-receive',label:'Receive purchase stock',description:'Add received stock to the demo inventory'}],
  hr: [{id:'attendance-mark',label:'Mark staff attendance',description:'Record today’s demo attendance'}],
  admin: [{id:'bill-explainer',label:'AI bill explainer',description:'Generate a simulated plain-language bill explanation'},{id:'bed-forecast',label:'Bed occupancy forecast',description:'Show a simulated short-term occupancy forecast'}]
};

export function runPortalAction(input, actionId, patientId='MC-1001', actor='Hospital Admin') {
  const data=structuredClone(input);
  const patient=data.patients.find(p=>p.id===patientId)||data.patients[0];
  const today=new Date().getFullYear() + '-' + String(new Date().getMonth()+1).padStart(2,'0') + '-' + String(new Date().getDate()).padStart(2,'0');
  const id=makeId('ACT',data.demoActions);
  let detail='';
  if(actionId==='find-doctor') detail=`Doctor directory viewed for ${patient.name}; ${data.doctors.length} demo specialists available.`;
  else if(actionId==='family-profile') { const row={id:makeId('FAM',data.familyProfiles),patientId:patient.id,name:'Demo family member',relation:'Parent',age:52};data.familyProfiles.unshift(row);detail='Family member profile created.'; }
  else if(actionId==='teleconsult') { const row={id:makeId('TEL',data.teleconsults),patientId:patient.id,patient:patient.name,doctor:data.doctors[0]?.name||'Demo doctor',status:'Room ready (simulation)',date:today,joinCode:'MC-DEMO-4821'};data.teleconsults.unshift(row);detail='Teleconsult room created. No real video connection is made.'; }
  else if(actionId==='medicine-reminder') { const row={id:makeId('REM',data.medicineReminders),patientId:patient.id,medicine:data.medicines[0]?.name||'Demo medicine',time:'08:00 AM',frequency:'Daily',status:'Active'};data.medicineReminders.unshift(row);detail='Medicine reminder added.'; }
  else if(actionId==='ambulance-sos'||actionId==='ambulance-dispatch') { const row={id:makeId('AMB',data.ambulanceTrips),patientId:patient.id,patient:patient.name,status:actionId==='ambulance-sos'?'SOS requested (simulation)':'Dispatch updated (simulation)',requestedAt:today,vehicle:'TN-DEMO-01'};data.ambulanceTrips.unshift(row);detail='Ambulance request updated. No real dispatch is connected.'; }
  else if(actionId==='patient-feedback') { data.feedback.unshift({id:makeId('FDB',data.feedback),patientId:patient.id,rating:5,comment:'Demo feedback submitted',date:today});detail='Feedback saved.'; }
  else if(actionId==='ai-scribe') { data.consultations.unshift({id:makeId('SCR',data.consultations),patientId:patient.id,patient:patient.name,doctor:actor,diagnosis:'Draft only — clinician review required',notes:'Simulated AI scribe draft: document presenting concerns, relevant history, examination and plan. Verify every detail before use.',date:today,status:'AI draft — not signed'});detail='AI scribe draft created. It is not clinical advice and requires clinician verification.'; }
  else if(actionId==='shift-handover') { data.shiftHandovers.unshift({id:makeId('HDO',data.shiftHandovers),patientId:patient.id,patient:patient.name,fromShift:'Evening',toShift:'Night',note:'Demo handover: review vitals, medication chart and pending investigations.',date:today,author:actor});detail='Shift handover note saved.'; }
  else if(actionId==='emergency-triage') { data.emergencyCases.unshift({id:makeId('ER',data.emergencyCases),patientId:patient.id,patient:patient.name,triage:'Yellow',complaint:'Demo triage assessment',status:'Under assessment',arrivedAt:new Date().toLocaleTimeString('en-IN')});detail='Emergency triage case created.'; }
  else if(actionId==='inventory-receive') { const item=data.inventory.find(x=>x.stock<100)||data.inventory[0];if(!item)throw new Error('No inventory item is available.');const order=createPurchaseOrder(data,{vendor:item.vendor||'Demo supplier',items:[{name:item.name,sku:item.sku,category:item.category,quantity:25,unitPrice:100}],expectedDate:today,actor});receivePurchaseOrder(data,order.id,actor);detail=`Received 25 demo units for ${item.name}; purchase expense and vendor due were posted.`; }
  else if(actionId==='attendance-mark') { data.attendance.unshift({id:makeId('ATT',data.attendance),staff:actor,date:today,status:'Present',markedAt:new Date().toLocaleTimeString('en-IN')});detail='Attendance marked in the demo register.'; }
  else if(actionId==='bill-explainer') detail='Bill explanation simulation: the invoice groups consultation, diagnostics, pharmacy and inpatient services. Review the line items and GST calculation on the invoice.';
  else if(actionId==='bed-forecast') detail=`Bed forecast simulation: ${data.beds.filter(x=>x.status==='Occupied').length} occupied of ${data.beds.length} beds; forecast is illustrative, not predictive analytics.`;
  else throw new Error('Unsupported demo action.');
  data.demoActions.unshift({id,actionId,patientId:patient.id,actor,detail,date:today});
  data.eventLog ||= []; data.eventLog.unshift({id:`AUD-${Date.now()}`,entityType:'demo-action',entityId:id,action:actionId,actor,patientId:patient.id,at:new Date().toISOString(),newValue:{detail}});
  data.activity.unshift({title:'Demo action completed',detail:`${actor} · ${detail}`,time:new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),kind:'patient'});
  return data;
}
