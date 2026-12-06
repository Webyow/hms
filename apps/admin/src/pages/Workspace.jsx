import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus, Search, SlidersHorizontal, Download, Printer, Eye, Edit2,
  Trash2, ChevronLeft, ChevronRight, Check, RefreshCw
} from 'lucide-react';
import Modal from '../components/Modal';
import { saveStore } from '../lib/store';
import { canCreate, canEdit, canDelete, calculateInvoice, toPaise, validatePatientInput, validateAppointmentInput, createConsultation, createClinicalOrder, admitPatient, createSurgeryCase, createInvoiceForVisit, registerPatient, bookAppointment, createPayrollEntry, approvePayroll, payPayroll, cancelAppointment, archivePatient } from '@medicore/data';

const configs = {
  tasks: { label:'Task', fields:[['title','Task title','text'],['owner','Assigned team','text'],['dueAt','Due date','date'],['priority','Priority','select','Low,Normal,High,Urgent'],['status','Status','select','Pending,In progress,Completed,Cancelled']], cols:['Task ID','Task','Owner','Due date','Priority','Status'], action:'Create task' },
  patients: { label: 'Patient', fields: [['name', 'Full name', 'text'], ['age', 'Age', 'number'], ['sex', 'Sex', 'select', 'Male,Female,Other'], ['phone', 'Phone number', 'tel'], ['blood', 'Blood group', 'select', 'A+,A-,B+,B-,AB+,AB-,O+,O-'], ['department', 'Department', 'select', 'Cardiology,General Medicine,Neurology,Orthopaedics,ENT'], ['doctor', 'Consulting doctor', 'text'], ['allergies', 'Allergies', 'text'], ['abhaId', 'ABHA ID (optional)', 'text']], cols: ['Patient', 'UHID', 'Age / Sex', 'Phone', 'Department', 'Last visit', 'Status'], action: 'Register patient' },
  consultation: { label: 'Consultation', fields: [['patient', 'Patient', 'text'], ['doctor', 'Doctor', 'text'], ['diagnosis', 'Diagnosis', 'text'], ['icd10', 'ICD-10 code', 'text'], ['notes', 'Clinical notes', 'textarea'], ['date', 'Consultation date', 'date'], ['status', 'Status', 'select', 'Draft,Signed,Completed']], cols: ['Consultation ID', 'Patient', 'Doctor', 'Diagnosis', 'Date', 'Status'], action: 'Record consultation' },
  appointments: { label: 'Appointment', fields: [['patient', 'Patient name', 'text'], ['patientId', 'Patient UHID', 'text'], ['doctor', 'Doctor', 'text'], ['department', 'Department', 'select', 'Cardiology,General Medicine,Neurology,Orthopaedics,ENT'], ['date', 'Date', 'date'], ['time', 'Time', 'time'], ['type', 'Visit type', 'select', 'Consultation,Follow-up,Review'], ['status', 'Status', 'select', 'Confirmed,Waiting,Checked in,Completed,Cancelled']], cols: ['Appointment', 'Patient', 'Doctor', 'Date & time', 'Department', 'Status'], action: 'Book appointment' },
  billing: { label: 'Invoice', fields: [['patient', 'Patient name', 'text'], ['description', 'Charge description', 'text'], ['amount', 'Taxable amount (₹)', 'number'], ['gstRate', 'GST rate (%)', 'number'], ['department', 'Department', 'select', 'OPD,IPD,Emergency,Laboratory,Radiology,Pharmacy']], cols: ['Invoice', 'Patient', 'Date', 'Amount', 'Method', 'Status'], action: 'Create invoice' },
  laboratory: { label: 'Lab order', fields: [['patient', 'Patient name', 'text'], ['test', 'Test name', 'text'], ['priority', 'Priority', 'select', 'Routine,Urgent,STAT'], ['orderedBy', 'Ordered by', 'text']], cols: ['Order ID', 'Patient', 'Test', 'Priority', 'Ordered by', 'Status'], action: 'Create lab order' },
  pharmacy: { label: 'Medicine', fields: [['name', 'Medicine name', 'text'], ['sku', 'SKU / Code', 'text'], ['category', 'Category', 'select', 'Tablet,Capsule,Syrup,Injection,Consumable'], ['price', 'Unit price (₹)', 'number'], ['expiry', 'Expiry date', 'date']], cols: ['Medicine', 'SKU', 'Category', 'Stock', 'Unit price', 'Expiry'], action: 'Add medicine' },
  admissions: { label: 'Admission', fields: [['patient', 'Patient name', 'text'], ['patientId', 'Patient UHID', 'text'], ['ward', 'Ward', 'select', 'General A,General B,ICU,Private,Semi-private'], ['doctor', 'Attending doctor', 'text']], cols: ['Admission', 'Patient', 'Ward / Bed', 'Doctor', 'Admitted on', 'Status'], action: 'Admit patient' },
  inventory: { label: 'Inventory item', fields: [['name', 'Item name', 'text'], ['category', 'Category', 'select', 'Medical supplies,Equipment,Consumables,Stationery'], ['sku', 'Item code', 'text'], ['unit', 'Unit', 'select', 'Nos,Box,Pack,Kg,Litre'], ['vendor', 'Vendor', 'text']], cols: ['Item', 'Category', 'Code', 'Stock', 'Vendor', 'Status'], action: 'Add inventory item' },
  hr: { label: 'Staff member', fields: [['name', 'Full name', 'text'], ['role', 'Designation', 'text'], ['department', 'Department', 'text'], ['phone', 'Phone number', 'tel'], ['shift', 'Shift', 'select', 'Morning,Evening,Night,General'], ['status', 'Employment status', 'select', 'Active,On leave,Inactive']], cols: ['Staff member', 'Designation', 'Department', 'Phone', 'Shift', 'Status'], action: 'Add staff' },
  radiology: { label:'Radiology order', fields:[['patient','Patient','text'],['study','Imaging study','select','Chest X-ray,Ultrasound Abdomen,CT Brain,MRI Spine'],['date','Schedule date','date'],['priority','Priority','select','Routine,Urgent,STAT']], cols:['Order ID','Patient','Study','Date','Status'], action:'Schedule imaging' },
  emergency: { label:'Emergency case', fields:[['patient','Patient','text'],['triage','Triage level','select','Red,Yellow,Green'],['complaint','Chief complaint','text'],['status','Status','select','Under assessment,Waiting,Stabilized,Transferred,Closed']], cols:['Case ID','Patient','Triage','Complaint','Status'], action:'Create emergency case' },
  ot: { label:'Surgery case', fields:[['patient','Patient','text'],['procedure','Procedure','text'],['date','Surgery date','date'],['theatre','Operating theatre','select','OT-1,OT-2,OT-3']], cols:['Case ID','Patient','Procedure','Date','Status'], action:'Schedule surgery' },
  icu: { label:'ICU observation', fields:[['patient','Patient','text'],['bed','ICU bed','text'],['bp','Blood pressure','text'],['pulse','Pulse','number'],['spo2','SpO2','number'],['status','Status','select','Monitoring,Alert,Stable']], cols:['Observation ID','Patient','Bed','BP','Pulse','SpO2','Status'], action:'Record observation' },
  'blood-bank': { label:'Blood unit', fields:[['group','Blood group','select','A+,A-,B+,B-,AB+,AB-,O+,O-'],['component','Component','select','Whole blood,Packed RBC,Platelets,Plasma'],['units','Available units','number'],['expiry','Expiry date','text'],['status','Status','select','Available,Reserved,Issued,Expired']], cols:['Unit ID','Blood group','Component','Units','Expiry','Status'], action:'Add blood stock' },
  ambulance: { label:'Ambulance trip', fields:[['patient','Patient / caller','text'],['pickup','Pickup location','text'],['destination','Destination','text'],['driver','Assigned driver','text'],['status','Trip status','select','Requested,Dispatched,On scene,Transporting,Completed,Cancelled']], cols:['Trip ID','Patient','Pickup','Destination','Driver','Status'], action:'Create ambulance trip' },
  housekeeping: { label:'Bed cleaning task', fields:[['bed','Bed number','text'],['ward','Ward','text'],['assignedTo','Assigned to','text'],['status','Task status','select','Pending,In progress,Completed']], cols:['Task ID','Bed','Ward','Assigned to','Status'], action:'Create cleaning task' },
  assets: { label:'Hospital asset', fields:[['name','Asset name','text'],['department','Department','text'],['serial','Serial number','text'],['status','Asset status','select','Operational,Maintenance due,Under repair,Retired']], cols:['Asset ID','Asset','Department','Serial','Status'], action:'Add asset' },
  maintenance: { label:'Maintenance task', fields:[['assetId','Asset ID','text'],['issue','Issue / service description','text'],['priority','Priority','select','Low,Normal,High,Urgent'],['scheduledDate','Scheduled date','date'],['assignedTo','Assigned technician','text'],['status','Status','select','Open,In progress,Completed,Cancelled']], cols:['Task ID','Asset ID','Issue','Priority','Scheduled date','Assigned to','Status'], action:'Create maintenance task' },
  payroll: { label:'Payroll run', fields:[['employeeId','Employee','select',''],['period','Pay period','month'],['gross','Gross salary (₹)','number'],['deductions','Deductions (₹)','number']], cols:['Payroll ID','Employee','Period','Gross','Deductions','Status'], action:'Create payroll entry' },
  users: { label: 'User', fields: [['name', 'Full name', 'text'], ['email', 'Email address', 'email'], ['role', 'Role', 'select', 'Hospital Admin,Doctor,Nurse,Receptionist,Lab Technician,Pharmacist,Billing / Cashier'], ['department', 'Department', 'text'], ['status', 'Access status', 'select', 'Active,Inactive,Locked']], cols: ['User', 'Email', 'Role', 'Department', 'Last active', 'Status'], action: 'Create user' },
  communication: { label: 'Announcement', fields: [['title', 'Announcement title', 'text'], ['message', 'Message', 'textarea'], ['audience', 'Audience', 'select', 'All staff,Doctors,Nurses,Front office,Clinical support'], ['status', 'Status', 'select', 'Draft,Published,Archived']], cols: ['Announcement ID', 'Title', 'Message', 'Audience', 'Status'], action: 'Create announcement' },
  'audit-log': { label:'Audit event', fields:[], cols:['Audit ID','Entity','Record','Action','Actor','Branch','Time'], action:'Audit log' },
  settings: { label: 'Configuration', fields: [['name', 'Setting name', 'text'], ['value', 'Setting value', 'text'], ['status', 'Status', 'select', 'Configured,Review required,Disabled']], cols: ['Setting ID', 'Setting', 'Value', 'Status'], action: 'Add configuration' }
};

const storeKeys = { tasks: 'tasks', ambulance: 'ambulanceTrips', housekeeping: 'cleaningTasks', assets: 'assets', maintenance: 'maintenanceTasks', payroll: 'payroll', consultation: 'consultations', radiology: 'radiologyOrders', emergency: 'emergencyCases', ot: 'surgeryCases', icu: 'icuObservations', 'blood-bank': 'bloodUnits', patients: 'patients', appointments: 'appointments', billing: 'bills', laboratory: 'labOrders', pharmacy: 'medicines', admissions: 'admissions', inventory: 'inventory', hr: 'staff', users: 'users', communication: 'announcements', settings: 'settingsRecords', 'audit-log': 'eventLog' };
function getRows(page, data) { const key = storeKeys[page]; return key ? (Array.isArray(data[key]) ? data[key] : []) : []; }
function formatIndianDate(value) {
  if (!value) return '—';
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) { const [y, m, d] = raw.split('-'); return `${d}-${m}-${y}`; }
  return raw;
}
function safeText(value) { if (value === null || value === undefined || value === '') return '—'; if (typeof value === 'string' || typeof value === 'number') return String(value); if (typeof value === 'boolean') return value ? 'Yes' : 'No'; if (Array.isArray(value)) return value.map(safeText).join(', '); if (typeof value === 'object') return value.name || value.label || value.title || value.id || '—'; return '—'; }
function cell(row, page, col) {
  let values = {};
  if (page === 'tasks') values = { 'Task ID':row.id, Task:row.title, Owner:row.owner, 'Due date':formatIndianDate(row.dueAt), Priority:row.priority, Status:row.status };
  else if (page === 'ambulance') values = { 'Trip ID':row.id, Patient:row.patient, Pickup:row.pickup, Destination:row.destination, Driver:row.driver, Status:row.status };
  else if (page === 'housekeeping') values = { 'Task ID':row.id, Bed:row.bed, Ward:row.ward, 'Assigned to':row.assignedTo, Status:row.status };
  else if (page === 'consultation') values = { 'Consultation ID':row.id, Patient:row.patient, Doctor:row.doctor, Diagnosis:row.diagnosis, Date:formatIndianDate(row.date), Status:row.status };
  else if (page === 'payroll') values = { 'Payroll ID':row.id, Employee:row.employee || row.name, Period:row.period, Gross:`₹${(Number(row.grossPaise ?? Number(row.gross||0)*100)/100).toLocaleString('en-IN')}`, Deductions:`₹${(Number(row.deductionsPaise ?? Number(row.deductions||0)*100)/100).toLocaleString('en-IN')}`, Status:row.status };
  else if (page === 'maintenance') values = { 'Task ID':row.id, 'Asset ID':row.assetId, Issue:row.issue, Priority:row.priority, 'Scheduled date':formatIndianDate(row.scheduledDate), 'Assigned to':row.assignedTo, Status:row.status };
  else if (page === 'communication') values = { 'Announcement ID':row.id, Title:row.title, Message:row.message, Audience:row.audience, Status:row.status };
  else if (page === 'settings') values = { 'Setting ID':row.id, Setting:row.name, Value:row.value, Status:row.status };
  else if (page === 'audit-log') values = { 'Audit ID':row.id, Entity:row.entityType, Record:row.entityId, Action:row.action, Actor:row.actor, Branch:row.branch, Time:new Date(row.at).toLocaleString('en-IN') };
  else if (page === 'patients') values = { Patient: <div className="table-person"><div className="mini-avatar">{safeText(row.name).split(' ').map(x => x[0]).join('').slice(0, 2)}</div><div><b>{safeText(row.name)}</b><small>{safeText(row.id)}</small></div></div>, UHID: row.id, 'Age / Sex': `${safeText(row.age)} yrs · ${safeText(row.sex)}`, Phone: row.phone, Department: row.department, 'Last visit': row.lastVisit, Status: row.status };
  else if (page === 'appointments') values = { Appointment: row.id, Patient: <><b>{safeText(row.patient)}</b><small className="cell-sub">{safeText(row.patientId)}</small></>, Doctor: row.doctor, 'Date & time': `${formatIndianDate(row.date)} · ${safeText(row.time)}`, Department: row.department, Status: row.status };
  else if (page === 'billing') values = { Invoice: row.id, Patient: row.patient, Date: formatIndianDate(row.date), Amount: `₹${Number(row.amount || 0).toLocaleString('en-IN')}`, Method: row.method, Status: row.status };
  else if (page === 'laboratory') values = { 'Order ID': row.id, Patient: row.patient, Test: row.test, Priority: row.priority, 'Ordered by': row.orderedBy, Status: row.status };
  else if (page === 'pharmacy') values = { Medicine: row.name, SKU: row.sku, Category: row.category, Stock: row.stock, 'Unit price': `₹${Number(row.price || 0).toLocaleString('en-IN')}`, Expiry: row.expiry };
  else if (page === 'admissions') values = { Admission: row.id, Patient: row.patient, 'Ward / Bed': `${safeText(row.ward)} · ${safeText(row.bed)}`, Doctor: row.doctor, 'Admitted on': formatIndianDate(row.date || row.admittedOn), Status: row.status };
  else if (page === 'inventory') values = { Item: row.name, Category: row.category, Code: row.sku, Stock: `${safeText(row.stock)} ${safeText(row.unit) === '—' ? '' : safeText(row.unit)}`, Vendor: row.vendor, Status: Number(row.stock) < 10 ? 'Low stock' : 'In stock' };
  else if (page === 'hr') values = { 'Staff member': row.name, Designation: row.role, Department: row.department, Phone: row.phone, Shift: row.shift, Status: row.status };
  else if (page === 'radiology') values = { 'Order ID': row.id, Patient: row.patient, Study: row.study, Date: formatIndianDate(row.date), Status: row.status };
  else if (page === 'emergency') values = { 'Case ID': row.id, Patient: row.patient, Triage: row.triage, Complaint: row.complaint, Status: row.status };
  else if (page === 'ot') values = { 'Case ID': row.id, Patient: row.patient, Procedure: row.procedure, Date: formatIndianDate(row.date), Status: row.status };
  else if (page === 'icu') values = { 'Observation ID': row.id, Patient: row.patient, Bed: row.bed, BP: row.bp, Pulse: row.pulse, SpO2: row.spo2, Status: row.status };
  else if (page === 'blood-bank') values = { 'Unit ID': row.id, 'Blood group': row.group, Component: row.component, Units: row.units, Expiry: row.expiry, Status: row.status };
  else if (page === 'users') values = { User: row.name, Email: row.email, Role: row.role, Department: row.department, 'Last active': row.lastActive || 'Today', Status: row.status };
  else values = { 'Reference': row.id || row.name, Patient: row.patient || row.name, Details: row.detail || row.owner, 'Assigned to': row.doctor || row.owner, Date: row.date, Status: row.status };
  const result = values[col] ?? row[col];
  return React.isValidElement(result) ? result : safeText(result);
}

export default function Workspace({ page, meta, data, setData, globalSearch = '', role = 'Hospital Admin' }) {
  const cfg = configs[page] || null;
  const location = useLocation();
  const [query, setQuery] = useState(globalSearch), [status, setStatus] = useState('All statuses'), [pageIndex, setPageIndex] = useState(0), [modal, setModal] = useState(false), [editing, setEditing] = useState(null), [viewing, setViewing] = useState(null), [form, setForm] = useState({}), [formError, setFormError] = useState(''), [toast, setToast] = useState(''), [undoRecord, setUndoRecord] = useState(null);
  useEffect(() => { setQuery(globalSearch || '') }, [globalSearch, page]);
  const rows = getRows(page, data), cols = cfg?.cols || ['Reference', 'Patient / Item', 'Details', 'Assigned to', 'Date', 'Status'];
  const filtered = useMemo(() => rows.filter(r => JSON.stringify(r).toLowerCase().includes(query.toLowerCase()) && (status === 'All statuses' || r.status === status)), [rows, query, status]);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
  useEffect(() => { setPageIndex(0); }, [query, status, page]);
  const fields = cfg?.fields || [['name', 'Title / name', 'text'], ['detail', 'Description', 'text'], ['owner', 'Assigned team', 'text'], ['date', 'Date', 'date'], ['status', 'Status', 'select', 'Pending,In progress,Completed,Approved,Rejected']];
  function notify(message) { setUndoRecord(null); setToast(message); window.setTimeout(() => setToast(''), 5000) }
  function openCreate(row = null) { setEditing(row); setForm(row ? { ...row } : {}); setFormError(''); setModal(true) }
  useEffect(() => { if (location.search.includes('create=1')) { openCreate(); window.history.replaceState({}, '', location.pathname); } }, [location.key, page]);
  function submit(e) {
    e.preventDefault();
    const key = storeKeys[page];
    if (!key) { notify('This queue is a read-only demo workspace'); setModal(false); return; }
    try {
      if (page === 'patients') validatePatientInput(form);
      if (page === 'appointments') validateAppointmentInput(form, data.appointments || [], editing?.id);
      const id = editing?.id || `${page.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;
      let record;
      let updated;
      if (!editing && page === 'patients') {
        const draft = structuredClone(data);
        record = registerPatient(draft, form, role);
        updated = draft;
      } else if (!editing && page === 'appointments') {
        const draft = structuredClone(data);
        record = bookAppointment(draft, { patientId: form.patientId, doctor: form.doctor, date: form.date, time: form.time, type: form.type, actor: role });
        updated = draft;
      } else if (!editing && page === 'consultation') {
        const draft = structuredClone(data);
        record = createConsultation(draft, { patientId: form.patientId, doctor: form.doctor, diagnosis: form.diagnosis, icd10: form.icd10, notes: form.notes, date: form.date, status: form.status || 'Signed', actor: role });
        updated = draft;
      } else if (!editing && (page === 'laboratory' || page === 'radiology')) {
        const draft = structuredClone(data);
        record = createClinicalOrder(draft, { kind: page === 'laboratory' ? 'lab' : 'radiology', patientId: form.patientId, name: form.test || form.study, priority: form.priority || 'Routine', orderedBy: form.orderedBy || role, notes: form.notes || '', date: form.date || new Date().toISOString().slice(0, 10) });
        updated = draft;
      } else if (!editing && page === 'admissions') {
        const draft = structuredClone(data);
        record = admitPatient(draft, { patientId: form.patientId, ward: form.ward, doctor: form.doctor, actor: role });
        updated = draft;
      } else if (!editing && page === 'ot') {
        const draft = structuredClone(data);
        record = createSurgeryCase(draft, { patientId: form.patientId, procedure: form.procedure, date: form.date, theatre: form.theatre || 'OT-1', surgeon: form.doctor, actor: role });
        updated = draft;
      } else if (!editing && page === 'payroll') {
        const draft = structuredClone(data);
        record = createPayrollEntry(draft, { employeeId: form.employeeId, period: form.period, grossRupees: form.gross, deductionsRupees: form.deductions || 0, actor: role });
        updated = draft;
      } else if (!editing && page === 'billing') {
        const draft = structuredClone(data);
        record = createInvoiceForVisit(draft, { patientId: form.patientId, visitId: draft.patients.find(p=>p.id===form.patientId)?.currentVisitId || null, department: form.department || 'OPD', actor: role, lines: [{ description: form.description || 'Manual invoice item', quantity: 1, unitPricePaise: toPaise(form.amount || 0), gstRateBps: Math.round(Number(form.gstRate ?? 5) * 100) }] });
        updated = draft;
      } else {
        const next = [...(data[key] || [])];
        if (editing) {
          const idx = next.findIndex(x => x.id === editing.id);
          if (idx >= 0) next[idx] = { ...editing, ...form };
          record = next[idx] || editing;
        } else {
          record = { ...form, id, branch: data.activeBranch || 'Chennai · Main branch', date: form.date || new Date().toISOString().slice(0, 10), status: form.status || 'Active' };
          if (page === 'pharmacy') record.stock = 0;
          if (page === 'inventory') record.stock = 0;
          if (page === 'billing') Object.assign(record, calculateInvoice({ lines: [{ description: 'Manual invoice item', quantity: 1, unitPricePaise: toPaise(form.amount || 0), gstRateBps: Math.round(Number(form.gstRate ?? 5) * 100) }] }));
          if (page === 'appointments') { const patient = data.patients.find(p => p.id === form.patientId); record.patient = patient?.name || form.patient; record.patientId = patient?.id; }
          next.unshift(record);
        }
        updated = { ...data, [key]: next };
      }
      updated.eventLog ||= [];
      const serviceLogged = !editing && ['patients','appointments','consultation','laboratory','radiology','admissions','ot','billing'].includes(page);
      if (!serviceLogged) updated.eventLog.unshift({ id: `AUD-${Date.now()}`, entityType: page, entityId: record?.id || id, action: editing ? 'updated' : 'created', actor: role, branch: updated.activeBranch || 'Chennai · Main branch', at: new Date().toISOString(), oldValue: editing || null, newValue: record || form });
      updated.notifications ||= []; updated.notifications.unshift({ id:`NTF-${Date.now()}`, title:`${meta[0]} updated`, detail:editing?'A record was updated.':'A new record was created.', read:false, at:new Date().toISOString() });
      setData(updated); saveStore(updated); setModal(false); setFormError(''); notify(editing ? 'Record updated successfully' : 'New record created successfully');
    } catch (error) { setFormError(error.message || 'Please review the entered information.'); }
  }
  function remove(row) {
    if (!window.confirm(`Cancel/archive ${row.name || row.patient || row.id}? Linked clinical and financial history will be retained.`)) return;
    const key = storeKeys[page]; if (!key) return;
    const previous = [...(data[key] || [])]; const index = previous.findIndex(x => x.id === row.id);
    if (page === 'patients') {
      const reason = window.prompt('Enter a reason to archive this patient record:');
      if (!reason?.trim()) return;
      try { const updated = structuredClone(data); archivePatient(updated, row.id, reason, role); setData(updated); saveStore(updated); notify('Patient archived; linked clinical and financial history was retained.'); }
      catch (error) { setFormError(error.message); notify(error.message); }
      return;
    }
    const updated = { ...data, [key]: previous.filter(x => x.id !== row.id), eventLog: [{ id:`AUD-${Date.now()}`, entityType:page, entityId:row.id, action:'deleted', actor:role, at:new Date().toISOString(), oldValue:row, newValue:null }, ...(data.eventLog || [])] };
    setData(updated); saveStore(updated); notify('Record deleted'); setUndoRecord({ key, row, index }); setToast('Record deleted');
  }
  function undoDelete() { if (!undoRecord) return; const next = [...(data[undoRecord.key] || [])]; next.splice(Math.max(0, undoRecord.index), 0, undoRecord.row); const updated = { ...data, [undoRecord.key]: next }; setData(updated); saveStore(updated); setUndoRecord(null); setToast('Deletion undone'); }
  function exportCsv() { const quote = v => `"${String(v ?? '').replaceAll('"', '""')}"`; const lines = [cols.map(quote).join(','), ...filtered.map(r => cols.map(c => quote(typeof cell(r, page, c) === 'string' ? cell(r, page, c) : safeText(r[c] ?? r.name ?? r.patient))).join(','))].join('\r\n'); const a = document.createElement('a'); const url = URL.createObjectURL(new Blob([lines], { type: 'text/csv;charset=utf-8' })); a.href = url; a.download = `medicore-${page}.csv`; a.click(); URL.revokeObjectURL(url); }
  return <div className="page-content">
    <div className="welcome-row"><div><div className="eyebrow">HOSPITAL OPERATIONS / {meta[0].toUpperCase()}</div><h1>{meta[0]}</h1><p>{meta[1]}</p></div><div className="welcome-actions"><button className="btn btn-secondary" onClick={exportCsv}><Download size={16} /> Export</button>{canCreate(role, page) && <button className="btn btn-primary" onClick={() => openCreate()}><Plus size={17} /> {cfg?.action || 'Create new'}</button>}</div></div>
    <div className="workspace-kpis"><div><span>Total records</span><b>{rows.length.toLocaleString('en-IN')}</b><small>In current workspace</small></div><div><span>Active / open</span><b>{rows.filter(r => !['Completed', 'Cancelled', 'Inactive', 'Paid', 'Rejected', 'Discharged'].includes(r.status)).length}</b><small>Require ongoing attention</small></div><div><span>Updated</span><b>Just now</b><small>Demo environment</small></div><div><span>Branch</span><b>{data.activeBranch || 'Chennai · Main branch'}</b><small>Current branch context</small></div></div>
    {page === 'admissions' && <section className="panel bed-map-panel"><div className="panel-heading"><div><h3>Live bed map</h3><p>Click a bed to inspect its current assignment and status.</p></div><span className="simulation-tag">{(data.beds||[]).filter(b=>b.status==='Available').length} available</span></div><div className="bed-map-grid">{(data.beds||[]).map(bed=><button type="button" key={bed.id} className={`bed-map-tile bed-${String(bed.status).toLowerCase()}`} onClick={()=>setViewing({...bed,patient:(data.patients||[]).find(p=>p.id===bed.patientId)?.name||'No patient assigned'})}><b>{bed.bed}</b><small>{bed.ward}</small><span>{bed.status}</span></button>)}</div></section>}
    <section className="panel data-panel"><div className="data-toolbar"><div className="data-title"><h3>{cfg ? `${meta[0]} list` : 'Work queue'}</h3><span>{filtered.length} records</span></div><div className="table-tools"><label className="table-search"><Search size={16} /><input placeholder="Search records..." value={query} onChange={e => setQuery(e.target.value)} /></label><select className="filter-select" value={status} onChange={e => setStatus(e.target.value)}><option>All statuses</option>{[...new Set(rows.map(r => r.status).filter(Boolean))].map(s => <option key={s}>{s}</option>)}</select><button className="icon-btn" title="Reset filters" onClick={() => { setQuery(''); setStatus('All statuses') }}><RefreshCw size={16} /></button><button className="icon-btn" title="Print" onClick={() => window.print()}><Printer size={17} /></button></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr>{cols.map(c => <th key={c}>{c}</th>)}<th className="actions-head">Actions</th></tr></thead><tbody>{pageRows.map((r, i) => <tr key={r.id || i}>{cols.map(c => <td key={c}>{c === 'Status' ? <span className={`status status-${safeText(cell(r, page, c)).toLowerCase().replaceAll(' ', '-')}`}>{cell(r, page, c)}</span> : cell(r, page, c)}</td>)}<td><div className="row-actions"><button title="View details" onClick={() => setViewing(r)}><Eye size={15} /></button>{canEdit(role, page) && !['billing','laboratory','radiology','admissions','ot','pharmacy','blood-bank'].includes(page) && <button title="Edit" onClick={() => openCreate(r)}><Edit2 size={15} /></button>}{canDelete(role, page) && ['tasks','communication','settings'].includes(page) && <button title="Delete" onClick={() => remove(r)} disabled={!storeKeys[page]}><Trash2 size={15} /></button>}{page==='appointments' && r.status!=='Cancelled' && !['Checked in','Completed'].includes(r.status) && canEdit(role,page) && <button title="Cancel appointment" onClick={()=>{const next=structuredClone(data);cancelAppointment(next,{appointmentId:r.id,actor:role});setData(next);saveStore(next);notify('Appointment cancelled. Patient history retained.');}}>Cancel</button>}{page==='payroll' && r.status==='Draft' && <button title="Approve payroll" onClick={()=>{const next=structuredClone(data);approvePayroll(next,{payrollId:r.id,actor:role});setData(next);saveStore(next);notify('Payroll approved.');}}>Approve</button>}{page==='payroll' && r.status==='Approved' && <button title="Pay payroll" onClick={()=>{const next=structuredClone(data);payPayroll(next,{payrollId:r.id,actor:role});setData(next);saveStore(next);notify('Payroll paid and posted to cash book.');}}>Pay</button>}</div></td></tr>)}</tbody></table>
        {filtered.length === 0 && <div className="empty-state"><div><Search size={23} /></div><b>No records found</b><span>Try changing your search or filters.</span><button className="btn btn-secondary" onClick={() => { setQuery(''); setStatus('All statuses') }}>Clear filters</button></div>}</div>
      <div className="table-footer"><span>Showing <b>{filtered.length ? pageIndex * pageSize + 1 : 0}–{Math.min(filtered.length, (pageIndex + 1) * pageSize)}</b> of <b>{filtered.length}</b> filtered records</span><div><button className="pagination-btn" disabled={pageIndex===0} onClick={()=>setPageIndex(x=>Math.max(0,x-1))}><ChevronLeft size={16} /></button><button className="pagination-current">{pageIndex+1} / {pageCount}</button><button className="pagination-btn" disabled={pageIndex>=pageCount-1} onClick={()=>setPageIndex(x=>Math.min(pageCount-1,x+1))}><ChevronRight size={16} /></button></div></div>
    </section>
    {toast && <div className="toast"><span>✓</span>{toast}{undoRecord && <button className="toast-undo" onClick={undoDelete}>Undo</button>}</div>}
    {viewing && <Modal title={page === 'patients' ? 'Patient 360 profile' : `${cfg?.label || meta[0]} details`} subtitle={`${viewing.name || viewing.patient || viewing.id || 'Record'} · ${viewing.id || ''}`} onClose={() => setViewing(null)} wide>
      <div className="profile-detail-grid">{Object.entries(viewing).filter(([key]) => !['id'].includes(key)).map(([key, value]) => <div className="profile-detail" key={key}><span>{key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}</span><b>{value === null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value)}</b></div>)}</div>
      {page === 'patients' && <div className="profile-timeline"><h3>Patient 360 · care timeline</h3><div><b>Registration</b><span>{viewing.id} · Fictional demo record</span></div><div><b>Current location</b><span>{data.visits?.find(v => v.id === viewing.currentVisitId)?.location || (viewing.status === 'Admitted' ? 'Inpatient ward · verify admission' : 'Not currently checked in')}</span></div><div><b>Last recorded visit</b><span>{viewing.lastVisit || 'No visit recorded'}</span></div><div><b>Care team</b><span>{viewing.doctor || 'Not assigned'} · {viewing.department || 'General'}</span></div><div><b>Allergy safety banner</b><span>{viewing.allergies || 'Not recorded'} · verify before prescribing or dispensing</span></div>{(data.vitals || []).filter(x => x.patientId === viewing.id).slice(0,2).map(v => <div key={v.id}><b>Vitals · BP {v.bp} · Pulse {v.pulse} · SpO₂ {v.spo2}%</b><span>{v.recordedAt || v.at || 'Recent observation'} · EWS {v.earlyWarningScore ?? 'Not calculated'}</span></div>)}{(data.journeyEvents || []).filter(e => e.patientId === viewing.id).slice(0,10).map(e => <div key={e.id}><b>{e.step}</b><span>{e.actor} · {e.at}</span></div>)}</div>}
      <div className="form-actions"><button className="btn btn-secondary" onClick={() => setViewing(null)}>Close profile</button>{!['billing','laboratory','radiology','admissions','ot','pharmacy','blood-bank','consultation','emergency','ambulance'].includes(page) && canEdit(role,page) && <button className="btn btn-primary" onClick={() => { setViewing(null); openCreate(viewing) }}><Edit2 size={15} /> Edit record</button>}</div>
    </Modal>}
    {modal && <Modal title={editing ? `Edit ${cfg?.label || 'record'}` : cfg?.action || 'Create record'} subtitle="Complete the details below and save the record." onClose={() => setModal(false)}><form className="record-form" onSubmit={submit}>{formError && <p className="form-error" role="alert">{formError}</p>}<div className="form-grid">{fields.map(([key, label, type, opts]) => <label key={key} className={type === 'textarea' ? 'full-field' : ''}>{label}{key === 'patient' && ['appointments', 'consultation', 'admissions', 'billing', 'laboratory', 'radiology', 'emergency', 'ot', 'icu'].includes(page) && data.patients?.length ? <select required value={form.patientId || ''} onChange={e => { const p = data.patients.find(x => x.id === e.target.value); setForm({ ...form, patient: p?.name || '', patientId: p?.id || '' }) }}><option value="">Select registered patient</option>{data.patients.map(p => <option key={p.id} value={p.id}>{p.name} · {p.id}</option>)}</select> : key === 'patientId' && form.patient ? <input value={form.patientId || ''} readOnly placeholder="Auto-filled from patient" /> : key === 'employeeId' && page === 'payroll' ? <select required value={form.employeeId || ''} onChange={e => setForm({ ...form, employeeId: e.target.value })}><option value="">Select employee</option>{(data.staff || []).map(o => <option key={o.id} value={o.id}>{o.name} · {o.department}</option>)}</select> : key === 'doctor' && ['appointments', 'consultation', 'admissions'].includes(page) ? <select required value={form[key] || ''} onChange={e => setForm({ ...form, [key]: e.target.value })}><option value="">Select doctor</option>{(data.doctors || []).map(o => <option key={o.id}>{o.name}</option>)}</select> : type === 'select' ? <select required value={form[key] || ''} onChange={e => setForm({ ...form, [key]: e.target.value })}><option value="">Select {label.toLowerCase()}</option>{opts.split(',').map(o => <option key={o}>{o}</option>)}</select> : <input required={['name', 'patient', 'amount', 'date', 'time', 'phone', 'diagnosis', 'notes', 'procedure', 'title', 'message', 'value'].includes(key)} type={type} min={type === 'number' ? '0' : undefined} value={form[key] ?? ''} onChange={e => setForm({ ...form, [key]: e.target.value })} placeholder={`Enter ${label.toLowerCase()}`} />}</label>)}</div><div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button><button type="submit" className="btn btn-primary"><Check size={16} /> Save record</button></div></form></Modal>}
  </div>;
}
