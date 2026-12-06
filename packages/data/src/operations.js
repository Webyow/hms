import { createLedgerEntry, toPaise, calculateInvoice, reconcileInvoice, invoiceBalance, DEFAULT_GST_RATE_BPS } from './billing.js';
import { validateAppointmentInput, validatePatientInput } from './validation.js';

const stamp = () => new Date().toISOString();
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const isExpired = (value) => { if (!value) return false; if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T23:59:59`) < new Date(); if (/^\d{2}-\d{4}$/.test(value)) { const [month, year] = value.split('-').map(Number); return new Date(year, month, 0, 23, 59, 59) < new Date(); } return false; };
const id = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const ensure = (data, key) => { data[key] ||= []; return data[key]; };
const log = (data, entityType, entityId, action, actor, patientId = null, details = {}) => {
  ensure(data, 'eventLog').unshift({ id: id('AUD'), entityType, entityId, action, actor, patientId, branch: data.activeBranch || 'Chennai · Main branch', at: stamp(), ...details });
};
const cashbook = (data, direction, amountPaise, sourceType, sourceId, method, description) => { ensure(data, 'cashBook').unshift({ id: id('CB'), direction, amountPaise, sourceType, sourceId, method: method || 'Not specified', description, at: stamp() }); };
const journeyLog = (data, patientId, stepId, label, actor, recordId, visitId = null) => {
  const events = ensure(data, 'journeyEvents');
  if (events.some((event) => event.patientId === patientId && event.stepId === stepId && (event.visitId || null) === (visitId || null))) return;
  events.unshift({ id: id('JRN'), patientId, visitId, stepId, step: label, actor, at: todayKey(), note: `Completed by ${actor}`, recordId });
};
const requireRecord = (list, recordId, label) => {
  const record = list.find((item) => item.id === recordId);
  if (!record) throw new Error(`${label} was not found.`);
  return record;
};

export function postPatientCharge(data, { patientId, visitId = null, description, amountPaise, department, actor }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error('Charge must be a positive integer amount in paise.');
  let invoice = visitId ? data.bills.find((x) => x.visitId === visitId && x.patientId === patientId) : null;
  if (!invoice) {
    invoice = { id: id('INV'), patientId, patient: patient.name, visitId, department, date: todayKey(), lines: [], patientPaidPaise: 0, insurerApprovedPaise: 0, insurerSettledPaise: 0, advanceAppliedPaise: 0, status: 'Pending' };
    ensure(data, 'bills').unshift(invoice);
  }
  const previousTotalPaise = Number(invoice.totalPaise || 0);
  const unitPricePaise = amountPaise;
  const totals = calculateInvoice({ lines: [...(invoice.lines || []), { description, quantity: 1, unitPricePaise, gstRateBps: DEFAULT_GST_RATE_BPS }] });
  Object.assign(invoice, totals, { amount: totals.totalAmount, totalAmount: totals.totalAmount, taxablePaise: totals.taxablePaise, taxPaise: totals.taxPaise, cgstPaise: totals.cgstPaise, sgstPaise: totals.sgstPaise, department, ...reconcileInvoice({ ...invoice, ...totals, amount: totals.totalAmount }) });
  const incrementalChargePaise = totals.totalPaise - previousTotalPaise;
  if (incrementalChargePaise > 0) ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'income', amountPaise: incrementalChargePaise, sourceType: 'clinical-charge', sourceId: invoice.id, patientId, department, description }));
  log(data, 'invoice', invoice.id, 'charge-posted', actor, patientId, { newValue: { description, amountPaise } });
  return invoice;
}

export function recordVitals(data, { patientId, bp, pulse, temperature, spo2, respiratoryRate, recordedBy }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const systolic = Number(String(bp || '').split('/')[0]);
  const values = [pulse, temperature, spo2, respiratoryRate].map(Number);
  if (!/^\d{2,3}\/\d{2,3}$/.test(String(bp)) || !Number.isFinite(systolic)) throw new Error('Enter blood pressure as 120/80.');
  if (values.some((v) => !Number.isFinite(v)) || Number(pulse) < 20 || Number(pulse) > 250 || Number(spo2) < 50 || Number(spo2) > 100 || Number(temperature) < 30 || Number(temperature) > 45 || Number(respiratoryRate) < 4 || Number(respiratoryRate) > 60) throw new Error('One or more vital signs are outside the accepted demo input range.');
  const score = (systolic < 90 ? 3 : systolic < 100 ? 2 : systolic < 110 ? 1 : 0) + (Number(pulse) > 130 || Number(pulse) < 40 ? 3 : Number(pulse) > 110 ? 2 : Number(pulse) > 100 ? 1 : 0) + (Number(spo2) < 92 ? 3 : Number(spo2) < 94 ? 2 : Number(spo2) < 96 ? 1 : 0) + (Number(temperature) < 35 || Number(temperature) > 39.1 ? 2 : Number(temperature) > 38.1 ? 1 : 0) + (Number(respiratoryRate) > 25 || Number(respiratoryRate) < 9 ? 3 : Number(respiratoryRate) > 20 ? 2 : Number(respiratoryRate) > 18 ? 1 : 0);
  const record = { id: id('VIT'), patientId, visitId: patient.currentVisitId || null, patient: patient.name, bp, pulse: Number(pulse), temperature: Number(temperature), spo2: Number(spo2), respiratoryRate: Number(respiratoryRate), earlyWarningScore: score, alert: score >= 5 ? 'Escalate' : score >= 3 ? 'Review' : 'Routine', recordedBy, recordedAt: stamp() };
  ensure(data, 'vitals').unshift(record); journeyLog(data, patientId, 'vitals', 'Nurse records vitals', recordedBy, record.id, patient.currentVisitId || null); log(data, 'vitals', record.id, 'recorded', recordedBy, patientId, { newValue: record }); return record;
}

export function createClinicalOrder(data, { kind, patientId, visitId = null, name, priority = 'Routine', orderedBy, notes = '', date = todayKey() }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if (!['lab', 'radiology'].includes(kind) || !String(name || '').trim()) throw new Error('Choose a valid order type and service.');
  const collection = kind === 'lab' ? 'labOrders' : 'radiologyOrders';
  const linkedVisitId = visitId || patient.currentVisitId || null;
  const record = kind === 'lab'
    ? { id: id('LAB'), patientId, visitId: linkedVisitId, patient: patient.name, test: name.trim(), priority, orderedBy, status: 'Ordered', notes, createdAt: stamp() }
    : { id: id('RAD'), patientId, visitId: linkedVisitId, patient: patient.name, study: name.trim(), priority, orderedBy, status: 'Scheduled', notes, date, createdAt: stamp() };
  ensure(data, collection).unshift(record); journeyLog(data, patientId, kind === 'lab' ? 'lab-order' : 'radiology-order', kind === 'lab' ? 'Laboratory order' : 'Radiology order scheduled', orderedBy, record.id, linkedVisitId); postPatientCharge(data, { patientId, visitId: linkedVisitId, description: `${kind === 'lab' ? 'Laboratory' : 'Radiology'}: ${name.trim()}`, amountPaise: toPaise(kind === 'lab' ? 350 : 650), department: kind === 'lab' ? 'Laboratory' : 'Radiology', actor: orderedBy }); log(data, `${kind}-order`, record.id, 'created', orderedBy, patientId, { newValue: record }); return record;
}

export function updateOrderStatus(data, { kind, orderId, status, result = '', actor }) {
  const key = kind === 'lab' ? 'labOrders' : kind === 'radiology' ? 'radiologyOrders' : null;
  if (!key) throw new Error('Unsupported diagnostic order type.');
  const record = requireRecord(ensure(data, key), orderId, 'Order');
  const oldValue = { status: record.status, result: record.result };
  const transitions = kind === 'lab' ? { Ordered: ['Sample collected', 'Cancelled'], 'Sample collected': ['Processing', 'Verified', 'Cancelled'], Processing: ['Verified', 'Cancelled'], Verified: [], Cancelled: [] } : { Scheduled: ['In progress', 'Cancelled'], 'In progress': ['Reported', 'Cancelled'], Reported: [], Cancelled: [] };
  if (!(transitions[record.status] || []).includes(status)) throw new Error(`Cannot move ${kind} order from ${record.status} to ${status}.`);
  if (status === 'Verified' || status === 'Reported') if (!String(result || '').trim()) throw new Error('Enter a result before approving the report.');
  record.status = status; if (result) record.result = result; record.updatedAt = stamp();
  if (kind === 'lab' && status === 'Sample collected') journeyLog(data, record.patientId, 'lab-collect', 'Laboratory sample collected', actor, record.id, record.visitId || null);
  if (kind === 'lab' && status === 'Verified') journeyLog(data, record.patientId, 'lab-approve', 'Lab report approved', actor, record.id, record.visitId || null);
  if (kind === 'radiology' && status === 'Reported') journeyLog(data, record.patientId, 'radiology-report', 'Radiology report completed', actor, record.id, record.visitId || null);
  log(data, `${kind}-order`, record.id, 'status-updated', actor, record.patientId, { oldValue, newValue: { status, result } }); return record;
}

export function createPrescription(data, { patientId, medicineId, dosage, frequency, duration, quantity, instructions = '', doctor, actor = doctor || 'Doctor' }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const medicine = requireRecord(data.medicines, medicineId, 'Medicine');
  const qty = Math.trunc(Number(quantity));
  if (!String(dosage || '').trim() || !String(frequency || '').trim() || !String(duration || '').trim() || !Number.isInteger(qty) || qty <= 0) throw new Error('Medicine, dosage, frequency, duration and a positive quantity are required.');
  const record = { id: id('RX'), patientId, visitId: patient.currentVisitId || null, patient: patient.name, medicineId, medicine: medicine.name, dosage: dosage.trim(), frequency: frequency.trim(), duration: duration.trim(), quantity: qty, dispensedQuantity: 0, instructions: String(instructions || '').trim(), doctor: doctor || actor, status: 'Prescribed', date: todayKey(), createdAt: stamp() };
  ensure(data, 'prescriptions').unshift(record); log(data, 'prescription', record.id, 'prescribed', actor, patientId, { newValue: record }); return record;
}

export function dispenseMedicine(data, { patientId, medicineId, quantity, batch, actor, prescriptionId = null }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const medicine = requireRecord(data.medicines, medicineId, 'Medicine');
  const qty = Math.trunc(Number(quantity));
  if (!Number.isInteger(qty) || qty <= 0) throw new Error('Quantity must be a positive whole number.');
  if (qty > Number(medicine.stock)) throw new Error('Insufficient stock for this medicine.');
  if (isExpired(medicine.expiry)) throw new Error('Expired medicine cannot be dispensed.');
  if (batch && medicine.batch && batch !== medicine.batch) throw new Error('Selected batch does not match available stock.');
  let prescription = null;
  if (prescriptionId) {
    prescription = requireRecord(ensure(data, 'prescriptions'), prescriptionId, 'Prescription');
    if (prescription.patientId !== patientId || prescription.medicineId !== medicineId) throw new Error('Prescription does not match this patient and medicine.');
    const remaining = Number(prescription.quantity || 0) - Number(prescription.dispensedQuantity || 0);
    if (qty > remaining || !['Prescribed', 'Partially dispensed'].includes(prescription.status)) throw new Error('Dispensed quantity exceeds the active prescription.');
  }
  medicine.stock -= qty;
  const amountPaise = toPaise(Number(medicine.price) * qty);
  const dispense = { id: id('DSP'), patientId, patient: patient.name, medicineId, medicine: medicine.name, quantity: qty, batch: batch || medicine.batch, amountPaise, prescriptionId, actor, status: 'Dispensed', at: stamp() };
  if (prescription) { prescription.dispensedQuantity = Number(prescription.dispensedQuantity || 0) + qty; prescription.status = prescription.dispensedQuantity === Number(prescription.quantity) ? 'Dispensed' : 'Partially dispensed'; }
  else ensure(data, 'prescriptions').unshift({ id: id('RX'), patientId, visitId: patient.currentVisitId || null, patient: patient.name, medicineId, medicine: medicine.name, quantity: qty, dispensedQuantity: qty, dosage: 'OTC / per demo instructions', frequency: 'As directed', duration: 'As directed', doctor: 'Pharmacy counter', status: 'Dispensed', date: todayKey(), dispenseId: dispense.id });
  ensure(data, 'dispensations').unshift(dispense);
  journeyLog(data, patientId, 'dispense', 'Pharmacy dispensed', actor, dispense.id, patient.currentVisitId || null);
  postPatientCharge(data, { patientId, visitId: patient.currentVisitId || null, description: `Pharmacy: ${qty} × ${medicine.name}`, amountPaise, department: 'Pharmacy', actor });
  log(data, 'dispensation', dispense.id, 'dispensed', actor, patientId, { newValue: dispense }); return dispense;
}

export function postExpense(data, { description, department = 'Administration', category = 'Operating expense', amountRupees, vendorId = null, actor, approved = false }) {
  const amountPaise = toPaise(amountRupees);
  if (!String(description || '').trim() || !Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error('Enter an expense description and a positive amount.');
  const expense = { id: id('EXP'), description: description.trim(), department, category, amountPaise, vendorId, status: approved ? 'Approved' : 'Pending approval', createdBy: actor, createdAt: stamp() };
  ensure(data, 'expenses').unshift(expense);
  if (approved) ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'expense', amountPaise, sourceType: 'expense', sourceId: expense.id, vendorId: vendorId || 'INTERNAL', department, description: expense.description }));
  log(data, 'expense', expense.id, approved ? 'approved-and-posted' : 'submitted-for-approval', actor, null, { newValue: expense }); return expense;
}

export function approveExpense(data, expenseId, actor) {
  const expense = requireRecord(ensure(data, 'expenses'), expenseId, 'Expense');
  if (expense.status !== 'Pending approval') throw new Error('Only pending expenses can be approved.');
  expense.status = 'Approved'; expense.approvedBy = actor; expense.approvedAt = stamp();
  ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'expense', amountPaise: expense.amountPaise, sourceType: 'expense', sourceId: expense.id, vendorId: expense.vendorId || 'INTERNAL', department: expense.department, description: expense.description }));
  log(data, 'expense', expense.id, 'approved-and-posted', actor, null, { newValue: expense }); return expense;
}

export function payExpense(data, { expenseId, actor = 'Accountant', method = 'Bank transfer', reference = '' }) {
  const expense = requireRecord(ensure(data, 'expenses'), expenseId, 'Expense');
  if (expense.status !== 'Approved') throw new Error('Only approved expenses can be paid.');
  expense.status = 'Paid'; expense.paidBy = actor; expense.paidAt = stamp(); expense.paymentMethod = method; expense.paymentReference = reference;
  cashbook(data, 'Payment', expense.amountPaise, 'expense', expense.id, method, expense.description);
  log(data, 'expense', expense.id, 'paid', actor, null, { newValue: expense }); return expense;
}

export function createPurchaseOrder(data, { vendor, items, actor, expectedDate }) {
  if (!String(vendor || '').trim() || !Array.isArray(items) || !items.length) throw new Error('A vendor and at least one purchase line are required.');
  const lines = items.map((line) => { const medicine = line.medicineId ? requireRecord(data.medicines, line.medicineId, 'Medicine') : null; return { ...line, name: medicine?.name || line.name, sku: medicine?.sku || line.sku, category: medicine ? 'Pharmacy' : line.category, quantity: Math.trunc(Number(line.quantity)), unitPricePaise: toPaise(line.unitPrice) }; });
  if (lines.some((line) => !line.name || line.quantity <= 0 || line.unitPricePaise <= 0)) throw new Error('Each purchase line needs an item, positive quantity and unit price.');
  if (lines.some(line => line.medicineId && (!line.batch || !line.expiry))) throw new Error('Medicine purchase lines require a batch number and expiry date.');
  const totalPaise = lines.reduce((sum, line) => sum + line.quantity * line.unitPricePaise, 0);
  const order = { id: id('PO'), vendor: vendor.trim(), lines, totalPaise, status: 'Draft', expectedDate, createdBy: actor, createdAt: stamp() };
  ensure(data, 'purchaseOrders').unshift(order); log(data, 'purchase-order', order.id, 'created', actor, null, { newValue: order }); return order;
}

export function receivePurchaseOrder(data, orderId, actor) {
  const order = requireRecord(ensure(data, 'purchaseOrders'), orderId, 'Purchase order');
  if (!['Draft', 'Sent', 'Partially received'].includes(order.status)) throw new Error('This purchase order cannot be received in its current status.');
  for (const line of order.lines) {
    if (line.medicineId) {
      const medicine = requireRecord(data.medicines, line.medicineId, 'Medicine');
      medicine.stock = Number(medicine.stock || 0) + line.quantity; medicine.batch = line.batch; medicine.expiry = line.expiry; medicine.vendor = order.vendor;
    } else {
      const item = data.inventory.find((x) => x.sku === line.sku || x.name === line.name);
      if (item) item.stock = Number(item.stock || 0) + line.quantity;
      else data.inventory.unshift({ id: id('STK'), name: line.name, sku: line.sku || id('SKU'), category: line.category || 'Consumables', stock: line.quantity, unit: line.unit || 'Nos', vendor: order.vendor });
    }
  }
  order.status = 'Received'; order.receivedAt = stamp(); order.receivedBy = actor;
  ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'expense', amountPaise: order.totalPaise, sourceType: 'purchase-order', sourceId: order.id, vendorId: order.vendor, department: 'Procurement', description: `Goods received from ${order.vendor}` }));
  ensure(data, 'vendorDues').unshift({ id: id('VDU'), vendor: order.vendor, purchaseOrderId: order.id, amountPaise: order.totalPaise, paidPaise: 0, status: 'Outstanding', createdAt: stamp() });
  log(data, 'purchase-order', order.id, 'received-and-stocked', actor, null, { newValue: order }); return order;
}

export function completeBedCleaning(data, { taskId, actor }) {
  const task = requireRecord(ensure(data, 'cleaningTasks'), taskId, 'Cleaning task');
  if (task.status !== 'Pending' && task.status !== 'In progress') throw new Error('This bed cleaning task is not open.');
  const bed = requireRecord(data.beds, task.bedId, 'Bed');
  if (bed.status !== 'Cleaning') throw new Error('Bed is not in the expected cleaning state.');
  if (task.patientId && bed.patientId && bed.patientId !== task.patientId) throw new Error('This bed is linked to a different patient; cleaning was stopped.');
  const oldValue = { status: bed.status, patientId: bed.patientId || null };
  bed.status = 'Available'; bed.patientId = null; delete bed.dischargeVisitId;
  task.status = 'Completed'; task.completedBy = actor; task.completedAt = stamp();
  if (task.patientId) journeyLog(data, task.patientId, 'clean', 'Bed cleaning completed', actor, task.id, task.visitId || null);
  log(data, 'bed', bed.id, 'cleaning-completed', actor, task.patientId || null, { oldValue, newValue: { status: bed.status, patientId: null } }); return bed;
}

export function createInvoiceForVisit(data, { patientId, department = 'OPD', lines, actor, visitId = null }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const additions = calculateInvoice({ lines });
  if (!additions.totalPaise) throw new Error('Invoice must contain at least one billable line.');
  let invoice = visitId ? (data.bills || []).find((x) => x.visitId === visitId && x.patientId === patientId) : null;
  if (invoice) {
    const previousTotalPaise = Number(invoice.totalPaise || 0);
    const totals = calculateInvoice({ lines: [...(invoice.lines || []), ...lines] });
    Object.assign(invoice, totals, { amount: totals.totalAmount, totalAmount: totals.totalAmount, department, ...reconcileInvoice({ ...invoice, ...totals, amount: totals.totalAmount }) });
    const incrementalPaise = totals.totalPaise - previousTotalPaise;
    if (incrementalPaise > 0) ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'income', amountPaise: incrementalPaise, sourceType: 'invoice-charge', sourceId: invoice.id, patientId, department, description: `Additional charges on ${invoice.id}` }));
    journeyLog(data, patientId, 'bill', 'GST invoice generated', actor, invoice.id, visitId);
    log(data, 'invoice', invoice.id, 'updated-with-additional-lines', actor, patientId, { newValue: invoice });
    return invoice;
  }
  invoice = reconcileInvoice({ id: id('INV'), patientId, patient: patient.name, department, visitId, date: todayKey(), ...additions, amount: additions.totalAmount, patientPaidPaise: 0, insurerApprovedPaise: 0, insurerSettledPaise: 0, advanceAppliedPaise: 0, status: 'Pending', createdBy: actor });
  ensure(data, 'bills').unshift(invoice); journeyLog(data, patientId, 'bill', 'GST invoice generated', actor, invoice.id, visitId); ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'income', amountPaise: additions.totalPaise, sourceType: 'invoice-charge', sourceId: invoice.id, patientId, department, description: `Invoice ${invoice.id}` })); log(data, 'invoice', invoice.id, 'created', actor, patientId, { newValue: invoice }); return invoice;
}

export function getOwnerMetrics(data) {
  const localKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const today = localKey(new Date());
  const bills = data.bills || [];
  const ledger = data.ledgerEntries || [];
  const todayRevenue = ledger.filter((x) => x.direction === 'income' && localKey(new Date(x.at || 0)) === today).reduce((s, x) => s + Number(x.amountPaise || 0), 0);
  const todayIncome = ledger.filter((x) => x.direction === 'settlement' && localKey(new Date(x.at || 0)) === today).reduce((s, x) => s + Number(x.amountPaise || 0), 0);
  const todayExpenses = ledger.filter((x) => x.direction === 'expense' && localKey(new Date(x.at || 0)) === today).reduce((s, x) => s + Number(x.amountPaise || 0), 0);
  return {
    patientsToday: (data.appointments || []).filter((x) => x.date === today && x.status !== 'Cancelled').length,
    occupiedBeds: (data.beds || []).filter((x) => x.status === 'Occupied').length,
    totalBeds: (data.beds || []).length,
    collectionPaise: todayIncome,
    revenuePaise: todayRevenue,
    expensesPaise: todayExpenses,
    profitPaise: todayRevenue - todayExpenses,
    cashNetPaise: todayIncome - todayExpenses,
    outstandingPaise: bills.reduce((s, b) => s + Number(b.outstandingPaise ?? Math.max(0, Number(b.totalPaise || toPaise(b.amount)) - Number(b.patientPaidPaise || 0) - Number(b.insurerSettledPaise || 0))), 0),
    pendingLab: (data.labOrders || []).filter((x) => !['Verified', 'Cancelled'].includes(x.status)).length,
    emergencyOpen: (data.emergencyCases || []).filter((x) => !['Closed', 'Transferred'].includes(x.status)).length,
    pendingTasks: (data.tasks || []).filter((x) => !['Completed', 'Cancelled'].includes(x.status)).length
  };
}

export function registerEmergencyArrival(data, { patientId = null, name, age, sex = 'Unknown', phone = '', complaint, triage = 'Yellow', actor = 'Emergency Staff' }) {
  if (!String(name || '').trim() || !String(complaint || '').trim()) throw new Error('Patient name or temporary identity and chief complaint are required.');
  if (age !== '' && age != null && (!Number.isInteger(Number(age)) || Number(age) < 0 || Number(age) > 120)) throw new Error('Emergency patient age must be a whole number between 0 and 120.');
  if (phone && !/^[6-9]\d{9}$/.test(String(phone).trim())) throw new Error('Enter a valid 10-digit Indian mobile number.');
  if (!['Red','Yellow','Green'].includes(triage)) throw new Error('Choose Red, Yellow or Green triage priority.');
  const known = patientId ? requireRecord(data.patients, patientId, 'Patient') : null;
  const record = { id: id('ER'), patientId: known?.id || null, patient: known?.name || name.trim(), temporaryIdentity: !known, age: age === '' || age == null ? null : Number(age), sex, phone, complaint: complaint.trim(), triage, status: 'Under assessment', arrivedAt: stamp(), arrivedBy: actor };
  ensure(data, 'emergencyCases').unshift(record); log(data, 'emergency-case', record.id, 'arrival-registered', actor, record.patientId, { newValue: record }); return record;
}

export function mergeEmergencyIdentity(data, caseId, patientId, actor = 'Receptionist') {
  const emergency = requireRecord(ensure(data, 'emergencyCases'), caseId, 'Emergency case');
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if (emergency.patientId) throw new Error('This emergency case is already linked to a patient.');
  const oldValue = { patientId: null, patient: emergency.patient };
  emergency.patientId = patient.id; emergency.patient = patient.name; emergency.temporaryIdentity = false; emergency.mergedAt = stamp(); emergency.mergedBy = actor;
  for (const collection of ['vitals', 'consultations', 'labOrders', 'radiologyOrders', 'prescriptions']) {
    for (const record of data[collection] || []) if (record.emergencyCaseId === caseId) { record.patientId = patient.id; record.patient = patient.name; }
  }
  log(data, 'emergency-case', caseId, 'identity-merged', actor, patient.id, { oldValue, newValue: { patientId: patient.id, patient: patient.name } }); return emergency;
}

export function archivePatient(data, patientId, reason, actor = 'Hospital Admin') {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if (!String(reason || '').trim()) throw new Error('Enter a reason before archiving a patient.');
  if (patient.status === 'Admitted' || (data.admissions || []).some((x) => x.patientId === patientId && x.status === 'Admitted') || (data.visits || []).some((x) => x.patientId === patientId && ['Open', 'Admitted'].includes(x.status))) throw new Error('Close the active visit and discharge the patient before archiving the record.');
  const oldValue = { status: patient.status };
  patient.status = 'Archived'; patient.archivedAt = stamp(); patient.archiveReason = reason.trim();
  for (const collection of ['appointments', 'labOrders', 'radiologyOrders', 'emergencyCases']) {
    for (const record of data[collection] || []) if (record.patientId === patientId && !['Completed', 'Verified', 'Reported', 'Closed', 'Cancelled'].includes(record.status)) record.status = 'Cancelled';
  }
  log(data, 'patient', patientId, 'archived-with-linked-history-retained', actor, patientId, { oldValue, newValue: { status: patient.status, reason: patient.archiveReason } }); return patient;
}

/** Create an admission and reserve one exact free bed atomically in the demo store. */
export function admitPatient(data, { patientId, ward, doctor, actor = 'Hospital Admin', visitId = null }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if ((data.admissions || []).some((x) => x.patientId === patientId && x.status === 'Admitted')) throw new Error('This patient already has an active admission.');
  const bed = (data.beds || []).find((x) => x.status === 'Available' && !x.patientId && (!ward || x.ward === ward));
  if (!bed) throw new Error(`No available bed${ward ? ` in ${ward}` : ''}.`);
  const activeVisit = visitId || patient.currentVisitId || null;
  const admission = { id: id('ADM'), patientId, patient: patient.name, visitId: activeVisit, ward: bed.ward, bed: bed.bed, bedId: bed.id, doctor: doctor || patient.doctor || 'Duty doctor', date: todayKey(), status: 'Admitted', admittedAt: stamp() };
  bed.status = 'Occupied'; bed.patientId = patientId;
  patient.status = 'Admitted';
  ensure(data, 'admissions').unshift(admission);
  journeyLog(data, patientId, 'admit', 'IPD admission and bed allocated', actor, admission.id, activeVisit);
  const visit = (data.visits || []).find((x) => x.id === activeVisit);
  if (visit) { visit.type = 'IPD'; visit.status = 'Admitted'; visit.location = `${bed.ward} · ${bed.bed}`; }
  log(data, 'admission', admission.id, 'admitted-and-bed-allocated', actor, patientId, { newValue: admission });
  return admission;
}

/** Discharge only the bed linked to this admission; it remains in Cleaning until released. */
export function dischargePatient(data, { admissionId, actor = 'Doctor', summary = '' }) {
  const admission = requireRecord(ensure(data, 'admissions'), admissionId, 'Admission');
  if (admission.status !== 'Admitted') throw new Error('Only an active admission can be discharged.');
  const patient = requireRecord(data.patients, admission.patientId, 'Patient');
  const bed = requireRecord(data.beds, admission.bedId, 'Assigned bed');
  if (bed.status !== 'Occupied' || bed.patientId !== patient.id) throw new Error('Admission and bed assignment do not match. Discharge was stopped.');
  admission.status = 'Discharged'; admission.dischargedAt = stamp(); admission.dischargeSummary = String(summary || '').trim();
  bed.status = 'Cleaning'; bed.dischargeVisitId = admission.visitId || null;
  const task = { id: id('CLN'), bedId: bed.id, bed: bed.bed, ward: bed.ward, status: 'Pending', patientId: patient.id, visitId: admission.visitId || null, admissionId: admission.id, createdAt: stamp() };
  ensure(data, 'cleaningTasks').unshift(task);
  journeyLog(data, patient.id, 'discharge', 'Discharge summary completed', actor, admission.id, admission.visitId || null);
  patient.status = 'Active';
  const visit = (data.visits || []).find((x) => x.id === admission.visitId);
  if (visit) { visit.status = 'Discharged'; visit.location = 'Awaiting bed cleaning'; visit.closedAt = stamp(); }
  log(data, 'admission', admission.id, 'discharged-bed-sent-to-cleaning', actor, patient.id, { newValue: { admission, bed, cleaningTask: task } });
  return { admission, bed, cleaningTask: task };
}

export function createConsultation(data, { patientId, doctor, diagnosis, icd10 = '', notes = '', date = todayKey(), actor = doctor || 'Doctor', status = 'Signed' }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if (!String(diagnosis || '').trim()) throw new Error('Diagnosis is required before saving a consultation.');
  if (!String(notes || '').trim()) throw new Error('Clinical notes are required.');
  const record = { id: id('CON'), patientId, patient: patient.name, visitId: patient.currentVisitId || null, doctor: doctor || 'Duty doctor', diagnosis: diagnosis.trim(), icd10: String(icd10 || '').trim(), notes: notes.trim(), date, status, createdAt: stamp() };
  ensure(data, 'consultations').unshift(record);
  journeyLog(data, patientId, 'consult', 'Doctor consultation', actor, record.id, record.visitId);
  const doctorRecord = (data.doctors || []).find(x => x.name === record.doctor);
  postPatientCharge(data, { patientId, visitId: record.visitId, description: `Consultation · ${record.doctor}`, amountPaise: Number(doctorRecord?.consultationFeePaise || toPaise(500)), department: patient.department || 'OPD', actor });
  log(data, 'consultation', record.id, 'created', actor, patientId, { newValue: record });
  return record;
}

export function createSurgeryCase(data, { patientId, procedure, date, theatre = 'OT-1', surgeon, actor = 'OT Coordinator' }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if (!String(procedure || '').trim() || !date) throw new Error('Procedure and surgery date are required.');
  if (date < todayKey()) throw new Error('Past surgery dates are not allowed.');
  const duplicate = (data.surgeryCases || []).some((x) => x.date === date && x.theatre === theatre && !['Cancelled', 'Completed'].includes(x.status));
  if (duplicate) throw new Error('The selected operating theatre already has a scheduled case on this date.');
  const row = { id: id('OT'), patientId, patient: patient.name, visitId: patient.currentVisitId || null, procedure: procedure.trim(), date, theatre, surgeon: surgeon || patient.doctor || 'Duty surgeon', procedureChargePaise: toPaise(5000), chargePosted: false, checklist: [], status: 'Scheduled', createdAt: stamp() };
  ensure(data, 'surgeryCases').unshift(row); log(data, 'surgery-case', row.id, 'scheduled', actor, patientId, { newValue: row }); return row;
}

export function updateSurgeryChecklist(data, { caseId, item, checked, actor = 'OT Coordinator' }) {
  const row = requireRecord(ensure(data, 'surgeryCases'), caseId, 'Surgery case');
  if (!String(item || '').trim()) throw new Error('Checklist item is required.');
  row.checklist ||= [];
  const existing = row.checklist.find((x) => (typeof x === 'string' ? x : x.label) === item);
  if (existing && typeof existing === 'object') existing.checked = Boolean(checked);
  else if (!existing) row.checklist.push({ label: item, checked: Boolean(checked), checkedAt: checked ? stamp() : null, checkedBy: actor });
  const complete = row.checklist.length > 0 && row.checklist.every((x) => typeof x === 'string' || x.checked);
  row.status = complete ? 'Checklist complete' : 'Checklist in progress';
  if (complete) { journeyLog(data, row.patientId, 'surgery', 'Surgical safety checklist completed', actor, row.id, row.visitId || null); if (!row.chargePosted) { postPatientCharge(data, { patientId: row.patientId, visitId: row.visitId || null, description: `Surgery · ${row.procedure}`, amountPaise: Number(row.procedureChargePaise || toPaise(5000)), department: 'OT', actor }); row.chargePosted = true; } }
  log(data, 'surgery-case', row.id, 'checklist-updated', actor, row.patientId, { newValue: row.checklist }); return row;
}

export function issueBloodUnit(data, { unitId, patientId, units = 1, actor = 'Blood Bank Officer' }) {
  const unit = requireRecord(ensure(data, 'bloodUnits'), unitId, 'Blood unit');
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const quantity = Math.trunc(Number(units));
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > Number(unit.units || 0) || unit.status !== 'Available') throw new Error('Requested units are not available.');
  if (unit.group !== patient.blood) throw new Error('Blood group does not match the patient record. Verify compatibility with the transfusion team.');
  if (isExpired(unit.expiry)) throw new Error('Expired blood component cannot be issued.')
  unit.units -= quantity; if (unit.units === 0) unit.status = 'Issued';
  const issue = { id: id('BLD-ISS'), unitId, patientId, patient: patient.name, group: unit.group, component: unit.component, units: quantity, issuedAt: stamp(), issuedBy: actor, status: 'Issued' };
  ensure(data, 'bloodIssues').unshift(issue); journeyLog(data, patientId, 'blood-issue', 'Blood component issued', actor, issue.id, patient.currentVisitId || null); postPatientCharge(data, { patientId, visitId: patient.currentVisitId || null, description: `Blood bank · ${unit.component} ${unit.group}`, amountPaise: Number(unit.chargePaise || toPaise(2500)) * quantity, department: 'Blood Bank', actor }); log(data, 'blood-issue', issue.id, 'issued', actor, patientId, { newValue: issue }); return issue;
}

export function payVendorDue(data, { dueId, amountRupees, method = 'Bank transfer', actor = 'Accountant', reference = '' }) {
  const due = requireRecord(ensure(data, 'vendorDues'), dueId, 'Vendor due');
  const amountPaise = toPaise(amountRupees);
  const balance = Math.max(0, Number(due.amountPaise || 0) - Number(due.paidPaise || 0));
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise > balance) throw new Error('Vendor payment must be positive and cannot exceed the outstanding due.');
  due.paidPaise = Number(due.paidPaise || 0) + amountPaise;
  due.status = due.paidPaise === due.amountPaise ? 'Paid' : 'Partially paid';
  const payment = { id: id('VPM'), dueId, vendor: due.vendor, amountPaise, method, reference, paidAt: stamp(), actor };
  ensure(data, 'vendorPayments').unshift(payment); cashbook(data, 'Payment', amountPaise, 'vendor-payment', payment.id, method, `Vendor payment · ${due.vendor}`);
  ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'settlement', amountPaise, sourceType: 'vendor-payment', sourceId: payment.id, vendorId: due.vendor, department: 'Procurement', description: `Vendor payment to ${due.vendor}` }));
  log(data, 'vendor-due', due.id, 'payment-posted', actor, null, { newValue: payment }); return payment;
}

export function createRefund(data, { invoiceId, amountRupees, reason, actor = 'Billing / Cashier', method = 'Original payment method' }) {
  const invoice = requireRecord(ensure(data, 'bills'), invoiceId, 'Invoice');
  const amountPaise = toPaise(amountRupees);
  const alreadyRefunded = (data.refunds || []).filter((x) => x.invoiceId === invoiceId && x.status === 'Pending approval').reduce((sum, x) => sum + x.amountPaise, 0);
  const refundable = Math.max(0, Number(invoice.patientPaidPaise || 0) - alreadyRefunded);
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise > refundable) throw new Error('Refund cannot exceed the patient payments received less previous refunds.');
  if (!String(reason || '').trim()) throw new Error('A refund reason is required.');
  const refund = { id: id('REF'), invoiceId, patientId: invoice.patientId, amountPaise, reason: reason.trim(), method, status: 'Pending approval', requestedBy: actor, requestedAt: stamp() };
  ensure(data, 'refunds').unshift(refund); log(data, 'refund', refund.id, 'requested', actor, invoice.patientId, { newValue: refund }); return refund;
}

export function approveRefund(data, { refundId, actor = 'Accountant' }) {
  const refund = requireRecord(ensure(data, 'refunds'), refundId, 'Refund');
  if (refund.status !== 'Pending approval') throw new Error('Only pending refunds can be approved.');
  refund.status = 'Approved'; refund.approvedBy = actor; refund.approvedAt = stamp();
  const invoice = requireRecord(data.bills, refund.invoiceId, 'Invoice');
  invoice.patientPaidPaise = Math.max(0, Number(invoice.patientPaidPaise || 0) - refund.amountPaise);
  Object.assign(invoice, reconcileInvoice(invoice));
  cashbook(data, 'Payment', refund.amountPaise, 'patient-refund', refund.id, refund.method, `Patient refund · ${refund.invoiceId}`);
  ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'expense', amountPaise: refund.amountPaise, sourceType: 'patient-refund', sourceId: refund.id, patientId: refund.patientId, department: 'Billing', description: `Refund for ${refund.invoiceId}` }));
  log(data, 'refund', refund.id, 'approved-and-posted', actor, refund.patientId, { newValue: refund }); return refund;
}

export function createPayrollEntry(data, { employeeId, period, grossRupees, deductionsRupees = 0, actor = 'HR Manager' }) {
  const employee = requireRecord(data.staff, employeeId, 'Employee');
  const grossPaise = toPaise(grossRupees), deductionsPaise = toPaise(deductionsRupees);
  if (!period || !Number.isSafeInteger(grossPaise) || grossPaise <= 0 || !Number.isSafeInteger(deductionsPaise) || deductionsPaise < 0 || deductionsPaise > grossPaise) throw new Error('Enter a valid pay period, gross salary and deductions.');
  if ((data.payroll || []).some((x) => x.employeeId === employeeId && x.period === period && x.status !== 'Cancelled')) throw new Error('Payroll already exists for this employee and period.');
  const row = { id: id('PAYR'), employeeId, employee: employee.name, period, grossPaise, deductionsPaise, netPaise: grossPaise - deductionsPaise, status: 'Draft', createdBy: actor, createdAt: stamp() };
  ensure(data, 'payroll').unshift(row); log(data, 'payroll', row.id, 'created', actor, null, { newValue: row }); return row;
}

export function approvePayroll(data, { payrollId, actor = 'Hospital Admin' }) {
  const row = requireRecord(ensure(data, 'payroll'), payrollId, 'Payroll entry');
  if (!['Draft', 'Reviewed'].includes(row.status)) throw new Error('Payroll entry cannot be approved in its current state.');
  row.status = 'Approved'; row.approvedBy = actor; row.approvedAt = stamp(); log(data, 'payroll', row.id, 'approved', actor, null, { newValue: row }); return row;
}

export function payPayroll(data, { payrollId, actor = 'Accountant', method = 'Bank transfer' }) {
  const row = requireRecord(ensure(data, 'payroll'), payrollId, 'Payroll entry');
  if (row.status !== 'Approved') throw new Error('Only approved payroll can be paid.');
  const employee = requireRecord(data.staff, row.employeeId, 'Employee');
  row.status = 'Paid'; row.paidAt = stamp(); row.paidBy = actor; row.paymentMethod = method;
  cashbook(data, 'Payment', row.netPaise, 'payroll', row.id, method, `Salary payment · ${employee.name}`);
  ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'expense', amountPaise: row.netPaise, sourceType: 'payroll', sourceId: row.id, employeeId: employee.id, department: employee.department || 'Human Resources', description: `Salary payment · ${employee.name} · ${row.period}` }));
  log(data, 'payroll', row.id, 'paid-and-posted', actor, null, { newValue: row }); return row;
}

export function createPatientAdvance(data, { patientId, amountRupees, method = 'Cash', reference = '', actor = 'Billing / Cashier' }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const amountPaise = toPaise(amountRupees);
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error('Advance amount must be positive.');
  const advance = { id: id('ADV'), patientId, patient: patient.name, amountPaise, appliedPaise: 0, balancePaise: amountPaise, method, reference, status: 'Available', receivedAt: stamp(), receivedBy: actor };
  ensure(data, 'advances').unshift(advance);
  cashbook(data, 'Receipt', amountPaise, 'patient-advance', advance.id, method, `Patient advance · ${patient.name}`);
  ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'settlement', amountPaise, sourceType: 'patient-advance', sourceId: advance.id, patientId, department: 'Billing', description: `Patient advance received · ${patient.name}` }));
  log(data, 'patient-advance', advance.id, 'received', actor, patientId, { newValue: advance }); return advance;
}

export function applyPatientAdvance(data, { advanceId, invoiceId, amountRupees, actor = 'Billing / Cashier' }) {
  const advance = requireRecord(ensure(data, 'advances'), advanceId, 'Patient advance');
  const invoice = requireRecord(data.bills, invoiceId, 'Invoice');
  if (advance.patientId !== invoice.patientId) throw new Error('Advance and invoice must belong to the same patient.');
  const amountPaise = toPaise(amountRupees);
  const available = Number(advance.amountPaise || 0) - Number(advance.appliedPaise || 0);
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise > available || amountPaise > invoiceBalance(invoice)) throw new Error('Advance application exceeds available advance or patient invoice responsibility.');
  advance.appliedPaise = Number(advance.appliedPaise || 0) + amountPaise;
  advance.balancePaise = Number(advance.amountPaise) - advance.appliedPaise;
  advance.status = advance.balancePaise === 0 ? 'Fully applied' : 'Partially applied';
  invoice.advanceAppliedPaise = Number(invoice.advanceAppliedPaise || 0) + amountPaise;
  Object.assign(invoice, reconcileInvoice(invoice));
  log(data, 'patient-advance', advance.id, 'applied-to-invoice', actor, invoice.patientId, { newValue: { invoiceId, amountPaise } }); return advance;
}

export function createDoctorPayout(data, { doctorId, period, consultationCount, amountRupees, actor = 'Accountant' }) {
  const doctor = requireRecord(data.doctors, doctorId, 'Doctor');
  const amountPaise = toPaise(amountRupees);
  const count = Math.trunc(Number(consultationCount));
  if (!period || !Number.isSafeInteger(amountPaise) || amountPaise <= 0 || !Number.isInteger(count) || count < 0) throw new Error('Enter a period, valid consultation count and positive payout amount.');
  if ((data.doctorPayouts || []).some((x) => x.doctorId === doctorId && x.period === period && x.status !== 'Cancelled')) throw new Error('A payout already exists for this doctor and period.');
  const row = { id: id('DPO'), doctorId, doctor: doctor.name, period, consultationCount: count, amountPaise, status: 'Pending approval', createdBy: actor, createdAt: stamp() };
  ensure(data, 'doctorPayouts').unshift(row); log(data, 'doctor-payout', row.id, 'created', actor, null, { newValue: row }); return row;
}

export function approveDoctorPayout(data, { payoutId, actor = 'Hospital Admin' }) {
  const row = requireRecord(ensure(data, 'doctorPayouts'), payoutId, 'Doctor payout');
  if (row.status !== 'Pending approval') throw new Error('Only pending doctor payouts can be approved.');
  row.status = 'Approved'; row.approvedBy = actor; row.approvedAt = stamp(); log(data, 'doctor-payout', row.id, 'approved', actor, null, { newValue: row }); return row;
}

export function payDoctorPayout(data, { payoutId, actor = 'Accountant', method = 'Bank transfer' }) {
  const row = requireRecord(ensure(data, 'doctorPayouts'), payoutId, 'Doctor payout');
  if (row.status !== 'Approved') throw new Error('Only approved doctor payouts can be paid.');
  row.status = 'Paid'; row.paidBy = actor; row.paidAt = stamp(); row.method = method;
  cashbook(data, 'Payment', row.amountPaise, 'doctor-payout', row.id, method, `Doctor payout · ${row.doctor}`);
  ensure(data, 'ledgerEntries').unshift(createLedgerEntry({ id: id('LED'), direction: 'expense', amountPaise: row.amountPaise, sourceType: 'doctor-payout', sourceId: row.id, employeeId: row.doctorId, department: 'Medical', description: `Doctor payout · ${row.doctor} · ${row.period}` }));
  log(data, 'doctor-payout', row.id, 'paid-and-posted', actor, null, { newValue: row }); return row;
}

export function bookAppointment(data, { patientId, doctor, date, time, type = 'Consultation', actor = 'Patient' }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const doctorRecord = (data.doctors || []).find((x) => x.name === doctor || x.id === doctor);
  if (!doctorRecord) throw new Error('Choose a doctor from the hospital directory.');
  const row = { id: id('APT'), patientId, patient: patient.name, doctor: doctorRecord.name, department: doctorRecord.department, date, time, type, status: 'Confirmed' };
  validateAppointmentInput(row, data.appointments || []);
  ensure(data, 'appointments').unshift(row);
  log(data, 'appointment', row.id, 'booked', actor, patientId, { newValue: row });
  return row;
}

export function createAmbulanceTrip(data, { patientId = null, callerName = '', phone = '', pickup, destination, driver = '', vehicle = 'TN-DEMO-01', actor = 'Ambulance Desk' }) {
  const patient = patientId ? requireRecord(data.patients, patientId, 'Patient') : null;
  if (!String(pickup || '').trim() || !String(destination || '').trim() || (!patient && !String(callerName || '').trim())) throw new Error('Provide a patient/caller, pickup location and destination.');
  const row = { id: id('AMB'), patientId: patient?.id || null, patient: patient?.name || callerName.trim(), phone: patient?.phone || phone, pickup: pickup.trim(), destination: destination.trim(), driver, vehicle, status: 'Requested', requestedAt: stamp(), requestedBy: actor };
  ensure(data, 'ambulanceTrips').unshift(row); log(data, 'ambulance-trip', row.id, 'requested', actor, row.patientId, { newValue: row }); return row;
}

export function updateAmbulanceTripStatus(data, { tripId, status, actor = 'Ambulance Driver', notes = '' }) {
  const row = requireRecord(ensure(data, 'ambulanceTrips'), tripId, 'Ambulance trip');
  const transitions = { Requested: ['Dispatched', 'Cancelled'], Dispatched: ['On scene', 'Cancelled'], 'On scene': ['Transporting', 'Cancelled'], Transporting: ['Completed'], Completed: [], Cancelled: [] };
  if (!(transitions[row.status] || []).includes(status)) throw new Error(`Cannot move ambulance trip from ${row.status} to ${status}.`);
  const oldValue = { status: row.status };
  row.status = status; row.updatedAt = stamp(); row.updatedBy = actor; if (notes) row.notes = notes;
  if (status === 'Completed') row.completedAt = stamp();
  log(data, 'ambulance-trip', row.id, 'status-updated', actor, row.patientId, { oldValue, newValue: { status, notes } }); return row;
}

export function registerPatient(data, input, actor = 'Receptionist') {
  validatePatientInput(input);
  if ((data.patients || []).some((x) => x.phone === String(input.phone).trim() && x.status !== 'Archived')) throw new Error('A patient with this mobile number is already registered.');
  const numericIds = (data.patients || []).map(x => Number(String(x.id).replace(/^MC-/, ''))).filter(Number.isFinite);
  const nextNumber = Math.max(1000, ...numericIds) + 1;
  const patient = { id: `MC-${String(nextNumber).padStart(4, '0')}`, name: String(input.name).trim(), age: Number(input.age), sex: input.sex || 'Other', phone: String(input.phone).trim(), blood: input.blood || '', department: input.department || 'General Medicine', doctor: input.doctor || '', allergies: input.allergies || 'Not recorded', abhaId: input.abhaId || '', status: 'Active', createdAt: stamp() };
  ensure(data, 'patients').unshift(patient); log(data, 'patient', patient.id, 'registered', actor, patient.id, { newValue: patient }); return patient;
}

export function cancelAppointment(data, { appointmentId, actor = 'Receptionist', reason = 'Cancelled by hospital staff' }) {
  const appointment = requireRecord(ensure(data, 'appointments'), appointmentId, 'Appointment');
  if (['Checked in', 'Completed'].includes(appointment.status)) throw new Error('Checked-in or completed appointments cannot be cancelled. Use the visit workflow.');
  if (appointment.status === 'Cancelled') throw new Error('Appointment is already cancelled.');
  appointment.status = 'Cancelled'; appointment.cancelledAt = stamp(); appointment.cancelledBy = actor; appointment.cancellationReason = reason;
  const visit = (data.visits || []).find(x => x.id === appointment.visitId);
  if (visit && visit.status === 'Open') visit.status = 'Cancelled';
  log(data, 'appointment', appointment.id, 'cancelled', actor, appointment.patientId, { newValue: appointment }); return appointment;
}

export function recordMedicationAdministration(data, { prescriptionId, patientId, dose, notes = '', actor = 'Nurse' }) {
  const prescription = requireRecord(ensure(data, 'prescriptions'), prescriptionId, 'Prescription');
  const patient = requireRecord(data.patients, patientId, 'Patient');
  if (prescription.patientId !== patientId) throw new Error('Prescription does not belong to the selected patient.');
  if (!['Dispensed', 'Partially dispensed'].includes(prescription.status)) throw new Error('Medication must be dispensed before administration can be recorded.');
  if (!String(dose || '').trim()) throw new Error('Enter the administered dose.');
  const row = { id: id('MAR'), prescriptionId, patientId, patient: patient.name, medicine: prescription.medicine, dose: dose.trim(), notes: String(notes || '').trim(), administeredBy: actor, administeredAt: stamp(), status: 'Administered' };
  ensure(data, 'medicationAdministrations').unshift(row); log(data, 'medication-administration', row.id, 'administered', actor, patientId, { newValue: row }); return row;
}

export function createInsurancePreauth(data, { patientId, admissionId = null, insurer, policyNumber, diagnosis, requestedRupees, actor = 'Insurance Desk' }) {
  const patient = requireRecord(data.patients, patientId, 'Patient');
  const admission = admissionId ? requireRecord(data.admissions, admissionId, 'Admission') : null;
  if (admission && admission.patientId !== patientId) throw new Error('Admission does not belong to the selected patient.');
  if (!String(insurer || '').trim() || !String(policyNumber || '').trim() || !String(diagnosis || '').trim()) throw new Error('Insurer, policy number and diagnosis are required.');
  const requestedPaise = toPaise(requestedRupees);
  if (!Number.isSafeInteger(requestedPaise) || requestedPaise <= 0) throw new Error('Requested pre-authorisation amount must be positive.');
  const row = { id: id('PRE'), patientId, patient: patient.name, admissionId: admission?.id || null, insurer: insurer.trim(), policyNumber: policyNumber.trim(), diagnosis: diagnosis.trim(), requestedPaise, approvedPaise: 0, status: 'Submitted', submittedBy: actor, submittedAt: stamp() };
  ensure(data, 'insurancePreauths').unshift(row); log(data, 'insurance-preauth', row.id, 'submitted', actor, patientId, { newValue: row }); return row;
}

export function decideInsurancePreauth(data, { preauthId, approvedRupees = 0, decision = 'Approved', actor = 'Insurance Desk', notes = '' }) {
  const row = requireRecord(ensure(data, 'insurancePreauths'), preauthId, 'Insurance pre-authorisation');
  if (row.status !== 'Submitted') throw new Error('Only submitted pre-authorisations can be decided.');
  const approvedPaise = toPaise(approvedRupees);
  if (!['Approved', 'Partially approved', 'Rejected'].includes(decision) || !Number.isSafeInteger(approvedPaise) || approvedPaise < 0 || approvedPaise > row.requestedPaise || (decision === 'Rejected' && approvedPaise !== 0) || (decision === 'Approved' && approvedPaise !== row.requestedPaise) || (decision === 'Partially approved' && (approvedPaise <= 0 || approvedPaise >= row.requestedPaise))) throw new Error('Pre-authorisation decision and approved amount do not match.');
  row.status = decision; row.approvedPaise = approvedPaise; row.decisionNotes = notes; row.decidedBy = actor; row.decidedAt = stamp();
  log(data, 'insurance-preauth', row.id, 'decided', actor, row.patientId, { newValue: row }); return row;
}
