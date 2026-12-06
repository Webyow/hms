
const today = new Date().getFullYear() + '-' + String(new Date().getMonth()+1).padStart(2,'0') + '-' + String(new Date().getDate()).padStart(2,'0');
const dateOffset = (days) => { const date = new Date(); date.setDate(date.getDate() + days); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; };
const departments = ['General Medicine', 'Cardiology', 'Neurology', 'Orthopaedics', 'ENT', 'Paediatrics', 'Obstetrics & Gynaecology', 'Dermatology', 'Ophthalmology', 'Urology'];
const doctorNames = ['Dr. Meera Nair','Dr. Karthik Raj','Dr. Ananya Iyer','Dr. Suresh Kumar','Dr. Divya Menon','Dr. Arvind Raman','Dr. Priya Krishnan','Dr. Naveen Kumar','Dr. Lakshmi Narayanan','Dr. Hari Prasad','Dr. Fathima Rahman','Dr. Joseph Mathew','Dr. Swetha Reddy','Dr. Balaji Srinivasan','Dr. Kavitha Subramanian'];
const doctors = Array.from({ length: 15 }, (_, i) => ({
  id: `DOC-${String(i + 1).padStart(3, '0')}`,
  name: doctorNames[i],
  department: departments[i % departments.length],
  specialization: departments[i % departments.length], consultationFeePaise: 50000,
  phone: `9${String(8765400000 + i * 173).slice(1)}`,
  status: 'Active'
}));
const names = ['Arun Kumar','Priya Sharma','Ravi Shankar','Lakshmi Devi','Mohammed Faisal','Suresh Menon','Kavitha Rajan','Vijay Anand','Meena Kumari','Ajay Prakash','Divya Srinivasan','Ramesh Babu','Nithya Raj','Hari Krishnan','Asha Thomas','Senthil Murugan','Revathi Balasubramanian','Karthik Subramaniam','Deepa Raghavan','Muthukumar Selvam','Farzana Begum','Praveen Kumar','Gayathri Mohan','Saravanan Gopal','Janani Venkatesh','Imran Ali','Sowmya Chandran','Dinesh Balan','Pavithra Suresh','Manoj Kumar','Anitha Rajendran','Bharath Sekar','Shalini Prabhu','Naveen Raj','Uma Maheshwari','Abdul Rahim','Sangeetha Mani','Vigneshwaran S','Keerthana Ravi','Gokul Nathan','Mahalakshmi P','Rohit Sharma','Sanjay Nair','Reshma Joseph','Prakash Reddy','Sathya Narayanan','Nandhini Kumar','Ashok Babu','Fathima Noor','Mohan Das','Rithika Anand','Vasanth Kumar','Aarthi Selvan','Surya Prakash','Bhuvana Devi','Naveena Mary','Kishore Raj','Indhu Priya','Sridhar Mani','Yasmin Banu'];
const patients = Array.from({ length: 60 }, (_, i) => ({
  id: `MC-${String(1001 + i).padStart(4, '0')}`,
  name: names[i],
  age: 18 + (i * 7) % 68, sex: i % 2 ? 'Female' : 'Male',
  phone: `9${String(8765400000 + i * 137).slice(1)}`,
  blood: ['O+', 'B+', 'A+', 'AB+', 'O-', 'A-'][i % 6],
  department: departments[i % departments.length],
  doctor: doctors[i % doctors.length].name,
  allergies: ['None', 'Penicillin', 'Sulfa drugs', 'Latex'][i % 4],
  abhaId: i % 3 === 0 ? `91-2345-6789-${String(1000 + i).slice(-4)}` : '',
  lastVisit: `${String((i % 27) + 1).padStart(2, '0')}-11-2026`,
  nextCheckupDate: (() => { const d = new Date(); d.setDate(d.getDate() + 30 + (i % 15)); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })(),
  status: i % 11 === 0 ? 'Admitted' : 'Active'
}));
const beds = Array.from({ length: 120 }, (_, i) => ({
  id: `BED-${String(i + 1).padStart(3, '0')}`,
  ward: ['General A', 'General B', 'Private', 'Semi-private', 'ICU'][Math.floor(i / 24)],
  bed: `${['GA', 'GB', 'PR', 'SP', 'ICU'][Math.floor(i / 24)]}-${String(i % 24 + 1).padStart(2, '0')}`,
  status: i < 12 ? 'Occupied' : i < 18 ? 'Cleaning' : 'Available',
  patientId: i < 12 ? patients[(i + 1) % patients.length].id : null
}));
const medicineNames = ['Paracetamol 500mg', 'Amoxicillin 500mg', 'Pantoprazole 40mg', 'Metformin 500mg', 'Atorvastatin 10mg', 'Cetirizine 10mg', 'Azithromycin 500mg', 'ORS Sachet', 'Vitamin D3 60K', 'Amlodipine 5mg'];
const medicines = Array.from({ length: 100 }, (_, i) => ({
  id: `MED-${String(i + 1).padStart(3, '0')}`, name: medicineNames[i % medicineNames.length] + (i >= medicineNames.length ? ` ${Math.floor(i / 10) + 1}` : ''),
  sku: `SKU-${String(4100 + i)}`, category: ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Consumable'][i % 5],
  stock: 18 + (i * 13) % 220, price: [12, 28, 45, 65, 90, 110, 145, 18, 75, 32][i % 10],
  batch: `B${2026}${String(i + 1).padStart(3, '0')}`, expiry: `${String(i % 12 + 1).padStart(2, '0')}-2027`,
  vendor: ['Apollo Distributors', 'MedPlus Supply', 'Tamil Nadu Pharma'][i % 3]
}));
const appointments = Array.from({ length: 36 }, (_, i) => ({
  id: `APT-${2401 + i}`, patient: patients[i % patients.length].name, patientId: patients[i % patients.length].id,
  doctor: doctors[i % doctors.length].name, department: doctors[i % doctors.length].department,
  date: dateOffset(Math.round((i / 35) * 89) - 44), time: `${String(8 + Math.floor(i / 4)).padStart(2, '0')}:${['00', '15', '30', '45'][i % 4]}`,
  type: i % 3 ? 'Consultation' : 'Follow-up', status: ['Confirmed', 'Waiting', 'Checked in', 'Completed'][i % 4]
}));
const labOrders = Array.from({ length: 24 }, (_, i) => ({
  id: `LAB-${5001 + i}`, patient: patients[(i * 2) % patients.length].name, patientId: patients[(i * 2) % patients.length].id,
  test: ['Complete Blood Count', 'Lipid Profile', 'HbA1c', 'Liver Function Test', 'Renal Function Test', 'Thyroid Profile'][i % 6],
  priority: i % 9 === 0 ? 'Urgent' : 'Routine', orderedBy: doctors[i % doctors.length].name,
  status: ['Ordered', 'Sample collected', 'Processing', 'Verified'][i % 4], result: i % 4 === 3 ? 'Within reference range' : ''
}));
const bills = Array.from({ length: 20 }, (_, i) => {
  const taxablePaise = Math.round((850 + (i * 675) % 18000) * 100);
  const taxPaise = Math.round(taxablePaise * 500 / 10000);
  const totalPaise = taxablePaise + taxPaise;
  const paid = i % 4 !== 0;
  return {
    id: `INV-${8301 + i}`, patient: patients[i % patients.length].name, patientId: patients[i % patients.length].id,
    date: dateOffset(Math.round((i / 19) * 89) - 44), amount: totalPaise / 100, totalAmount: totalPaise / 100, taxablePaise, taxPaise,
    cgstPaise: Math.floor(taxPaise / 2), sgstPaise: taxPaise - Math.floor(taxPaise / 2), totalPaise,
    patientPaidPaise: paid ? totalPaise : 0, insurerApprovedPaise: 0, insurerSettledPaise: 0, advanceAppliedPaise: 0,
    outstandingPaise: paid ? 0 : totalPaise, patientBalancePaise: paid ? 0 : totalPaise,
    method: ['UPI', 'Cash', 'Card', 'Insurance'][i % 4], status: paid ? 'Paid' : 'Pending', gstRate: 5
  };
});
const admissions = Array.from({ length: 12 }, (_, i) => ({
  id: `ADM-${7001 + i}`, patient: patients[(i + 1) % patients.length].name, patientId: patients[(i + 1) % patients.length].id,
  ward: beds[i].ward, bed: beds[i].bed, doctor: doctors[i % doctors.length].name, date: today,
  status: 'Admitted', bedId: beds[i].id
}));
const inventory = Array.from({ length: 30 }, (_, i) => ({
  id: `INV-ST-${i + 1}`, name: ['Surgical gloves', 'Syringes 5ml', 'IV cannula', 'Surgical mask', 'Dressing gauze'][i % 5] + ` ${Math.floor(i / 5) + 1}`,
  category: ['Medical supplies', 'Consumables', 'Equipment'][i % 3], sku: `ITM-${600 + i}`,
  stock: 8 + (i * 11) % 160, unit: 'Box', vendor: ['HealthCare Supplies', 'MedEquip India', 'TN Medical Traders'][i % 3]
}));
const staff = Array.from({ length: 25 }, (_, i) => ({
  id: `STF-${String(i + 1).padStart(3, '0')}`, name: ['Anitha Subramaniam','Ramesh Krishnan','Sanjay Prabhu','Fathima Azeez','John Mathew','Kavitha Sekar','Suresh Balan','Nirmala Devi','Pradeep Raj','Ayesha Rahman','Vijayalakshmi P','Mohan Kumar','Geetha Rani','Arunachalam M','Priyanka Das','Ravi Teja','Meena Raghavan','Shankar Iyer','Banu Fathima','Karthik Mani','Jaya Lakshmi','Sathish Kumar','Divya Nair','Manikandan S','Rekha Mohan'][i],
  role: ['Nurse', 'Receptionist', 'Lab Technician', 'Radiologist', 'Pharmacist', 'Billing / Cashier', 'Accountant', 'HR Manager', 'Inventory Manager', 'Housekeeping'][i % 10],
  department: ['Nursing', 'Front Office', 'Laboratory', 'Radiology', 'Pharmacy', 'Finance', 'Accounts', 'Human Resources', 'Stores', 'Housekeeping'][i % 10],
  phone: `9${String(8765300000 + i * 119).slice(1)}`, shift: ['Morning', 'Evening', 'Night'][i % 3], status: 'Active', salaryPaise: 2200000 + (i % 6) * 350000, joiningDate: `202${2 + (i % 4)}-0${(i % 9) + 1}-15`, complianceStatus: i % 7 === 0 ? 'Review required' : 'Complete'
})).concat(doctors.map((doctor, i) => ({ id: doctor.id, name: doctor.name, role: 'Doctor', department: doctor.department, phone: doctor.phone, shift: 'Morning', status: 'Active', salaryPaise: 8500000 + (i % 5) * 750000, joiningDate: `202${1 + (i % 5)}-0${(i % 9) + 1}-01`, complianceStatus: i % 8 === 0 ? 'Review required' : 'Complete' })));
const users = [
  ['Super Admin', 'admin@medicore.demo', 'Super Admin'],
  ['Hospital Admin', 'hospital@medicore.demo', 'Hospital Admin'],
  ['Doctor', 'doctor@medicore.demo', 'Doctor'], ['Nurse', 'nurse@medicore.demo', 'Nurse'],
  ['Receptionist', 'reception@medicore.demo', 'Receptionist'], ['Lab Technician', 'lab@medicore.demo', 'Lab Technician'],
  ['Radiologist', 'radiology@medicore.demo', 'Radiologist'], ['Pharmacist', 'pharmacy@medicore.demo', 'Pharmacist'],
  ['Billing / Cashier', 'billing@medicore.demo', 'Billing / Cashier'], ['Accountant', 'accounts@medicore.demo', 'Accountant'],
  ['Insurance Desk', 'insurance@medicore.demo', 'Insurance Desk'], ['HR Manager', 'hr@medicore.demo', 'HR Manager'],
  ['Inventory Manager', 'inventory@medicore.demo', 'Inventory Manager'], ['OT Coordinator', 'ot@medicore.demo', 'OT Coordinator'],
  ['Emergency Staff', 'emergency@medicore.demo', 'Emergency Staff'], ['Blood Bank Officer', 'bloodbank@medicore.demo', 'Blood Bank Officer'],
  ['Ambulance Driver', 'driver@medicore.demo', 'Ambulance Driver'], ['Housekeeping', 'housekeeping@medicore.demo', 'Housekeeping'],
  ['Patient', 'patient@medicore.demo', 'Patient']
].map(([name, email, role], i) => ({ id: `USR-${i + 1}`, name, email, role, department: 'General', status: 'Active' }));
export const seedData = { activeBranch: "Chennai · Main branch",
patients, doctors, beds, medicines, appointments, labOrders, bills, admissions, inventory, staff, users,
radiologyOrders: Array.from({ length: 8 }, (_, i) => ({ id: `RAD-${6101+i}`, patientId: patients[i].id, patient: patients[i].name, study: ['Chest X-ray','Ultrasound Abdomen','CT Brain','MRI Spine'][i%4], status: ['Scheduled','Completed','Reported','Scheduled'][i%4], date: today })),
vitals: Array.from({ length: 12 }, (_, i) => ({ id: `VIT-${i+1}`, patientId: patients[i].id, patient: patients[i].name, bp: `${118+i%18}/${76+i%8}`, pulse: 72+i%20, temperature: 36.6+(i%5)*0.1, spo2: 96+i%4, recordedAt: today })),
visits: [], consultations: [], prescriptions: [], payments: bills.filter(b => b.patientPaidPaise > 0).map((b, i) => ({ id:`PAY-SEED-${i+1}`, invoiceId:b.id, patientId:b.patientId, amountPaise:b.patientPaidPaise, method:b.method, reference:`SEED-${i+1}`, status:'Settled (simulation)', at:today })), ledgerEntries: bills.filter(b => b.patientPaidPaise > 0).map((b, i) => ({ id:`LED-SEED-${i+1}`, direction:'settlement', amountPaise:b.patientPaidPaise, sourceType:'patient-payment', sourceId:`PAY-SEED-${i+1}`, patientId:b.patientId, department:'OPD', description:`Seeded patient payment for ${b.id}`, at:new Date().toISOString(), status:'posted' })), eventLog: [], claims: [],
emergencyCases: Array.from({ length: 6 }, (_, i) => ({ id:`ER-${9001+i}`, patientId:patients[(i+4)%patients.length].id, patient:patients[(i+4)%patients.length].name, triage:['Red','Yellow','Green'][i%3], complaint:['Chest discomfort','Fever','Fall injury'][i%3], status:['Under assessment','Waiting','Stabilized'][i%3], arrivedAt:'09:20' })),
surgeryCases: Array.from({ length: 4 }, (_, i) => ({ id:`OT-${3001+i}`, patientId:patients[(i+10)%patients.length].id, patient:patients[(i+10)%patients.length].name, procedure:['Appendectomy','Hernia repair','Cataract surgery','Diagnostic laparoscopy'][i], status:['Scheduled','Pre-op review','Checklist pending','Completed'][i], date:today, checklist:[] })),
icuObservations: Array.from({ length: 5 }, (_, i) => ({ id:`ICU-${i+1}`, patientId:patients[(i+15)%patients.length].id, patient:patients[(i+15)%patients.length].name, bed:`ICU-${String(i+1).padStart(2,'0')}`, bp:'120/80', pulse:80+i, spo2:96+i%3, status:'Monitoring' })),
bloodUnits: Array.from({ length: 12 }, (_, i) => ({ id:`BLD-${i+1}`, group:['O+','A+','B+','AB+'][i%4], component:['Whole blood','Packed RBC','Platelets'][i%3], units:2+i%5, expiry:`${String(i%12+1).padStart(2,'0')}-2027`, chargePaise:250000, status:'Available' })),
ambulanceTrips: [],
familyProfiles: [], teleconsults: [], medicineReminders: [], feedback: [],
attendance: staff.map((employee, i) => ({ id: `ATT-${employee.id}-${today}`, employeeId: employee.id, employeeName: employee.name, date: today, shift: employee.shift, status: i % 13 === 0 ? 'Weekly off' : 'Present', checkIn: i % 13 === 0 ? '' : `${String(8 + (i % 3)).padStart(2,'0')}:0${i%6}`, source: 'Demo roster' })), shiftHandovers: [], demoActions: [],
nurseAssignments: admissions.slice(0, 8).map((admission, i) => ({ id: `NAS-${i+1}`, admissionId: admission.id, patientId: admission.patientId, bedId: admission.bedId, assignedTo: staff.find(x => x.role === 'Nurse')?.id || null, shift: ['Morning','Evening','Night'][i%3], duty: ['Initial assessment','Medication round','Vital observations','Care plan review'][i%4], status: 'Scheduled' })),
payroll: staff.map((employee, i) => ({ id: `PAY-${employee.id}-2026-11`, employeeId: employee.id, employeeName: employee.name, period: 'November 2026', grossPaise: employee.salaryPaise, deductionsPaise: Math.round(employee.salaryPaise * 0.08), netPaise: Math.round(employee.salaryPaise * 0.92), status: i % 5 === 0 ? 'Pending approval' : 'Paid' })),
dispensations: [], medicationAdministrations: [], expenses: [], purchaseOrders: [], maintenanceTasks: [], doctorPayouts: [], advances: [], refunds: [], vendorDues: [], patientFeedback: [], cashBook: [], insurancePreauths: [],
tasks: [
  { id: 'TSK-1001', title: 'Review pending lab results', owner: 'Laboratory', dueAt: today, status: 'Pending', priority: 'High' },
  { id: 'TSK-1002', title: 'Complete Ward B bed cleaning', owner: 'Housekeeping', dueAt: today, status: 'In progress', priority: 'Normal' },
  { id: 'TSK-1003', title: 'Approve vendor invoice', owner: 'Accounts', dueAt: today, status: 'Pending', priority: 'Normal' }
],
cleaningTasks: beds.filter((bed) => bed.status === 'Cleaning').map((bed, i) => ({ id: `CLN-${i + 1}`, bedId: bed.id, bed: bed.bed, ward: bed.ward, patientId: null, status: 'Pending', createdAt: today })),
assets: [
  { id: 'AST-001', name: 'MRI Scanner', department: 'Radiology', serial: 'MC-MRI-001', status: 'Operational', lastMaintenance: today },
  { id: 'AST-002', name: 'Ventilator ICU-01', department: 'ICU', serial: 'MC-VENT-001', status: 'Operational', lastMaintenance: today },
  { id: 'AST-003', name: 'CBC Analyzer', department: 'Laboratory', serial: 'MC-LAB-001', status: 'Maintenance due', lastMaintenance: today }
],
journeyEvents: [{ id:'JRN-001', patientId: patients[0].id, step:'Patient registered', actor:'Reception', at: today, note:'Demo patient journey started' }],
activity: [
    { title: 'New patient registered', detail: 'Arun Kumar · MC-1001', time: '09:12 AM', kind: 'patient' },
    { title: 'Lab report verified', detail: 'CBC · Priya Sharma', time: '09:24 AM', kind: 'lab' },
    { title: 'Payment received', detail: '₹2,450 · UPI', time: '09:38 AM', kind: 'billing' },
    { title: 'Admission created', detail: 'Ravi Shankar · Ward B', time: '10:02 AM', kind: 'admission' }
  ], notifications: [
    { id: 'NTF-01', title: 'Critical lab result requires review', detail: 'Potassium result flagged for clinician review', read: false, kind: 'critical' },
    { id: 'NTF-02', title: 'Pharmacy stock below reorder level', detail: 'Paracetamol 500mg · 8 strips remaining', read: false, kind: 'warning' },
    { id: 'NTF-03', title: 'Insurance pre-authorisation pending', detail: 'Request INS-2041 awaiting approval', read: true, kind: 'info' }
  ]
};
export function createSeedData() { return structuredClone(seedData) }
