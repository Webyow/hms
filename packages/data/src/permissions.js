
export const roles = [
  'Super Admin', 'Hospital Admin', 'Doctor', 'Nurse', 'Receptionist', 'Lab Technician', 'Radiologist',
  'Pharmacist', 'Billing / Cashier', 'Accountant', 'Insurance Desk', 'HR Manager', 'Inventory Manager',
  'OT Coordinator', 'Emergency Staff', 'Blood Bank Officer', 'Ambulance Driver', 'Housekeeping', 'Patient'
];
const all = ['dashboard', 'tasks', 'patients', 'appointments', 'consultation', 'admissions', 'emergency', 'ot', 'icu', 'laboratory', 'radiology', 'pharmacy', 'blood-bank', 'billing', 'inventory', 'hr', 'reports', 'communication', 'users', 'audit-log', 'settings', 'journey', 'command-centre', 'finance', 'procurement', 'ambulance', 'housekeeping', 'assets', 'maintenance', 'payroll', 'pharmacy-pos', 'documents'];
const hospitalAdminPages = ['dashboard', 'tasks', 'patients', 'appointments', 'consultation', 'admissions', 'emergency', 'ot', 'icu', 'laboratory', 'radiology', 'pharmacy', 'blood-bank', 'inventory', 'communication', 'journey', 'ambulance', 'housekeeping', 'assets', 'maintenance', 'documents'];
const access = {
  'Super Admin': all,
  'Hospital Admin': hospitalAdminPages,
  'Doctor': ['dashboard', 'tasks', 'patients', 'appointments', 'consultation', 'admissions', 'emergency', 'ot', 'icu', 'laboratory', 'radiology', 'documents', 'reports'],
  'Nurse': ['dashboard', 'tasks', 'patients', 'appointments', 'admissions', 'emergency', 'icu', 'consultation', 'documents'],
  'Receptionist': ['dashboard', 'patients', 'appointments', 'tasks', 'communication'],
  'Lab Technician': ['dashboard', 'tasks', 'patients', 'laboratory'],
  'Radiologist': ['dashboard', 'tasks', 'patients', 'radiology'],
  'Pharmacist': ['dashboard', 'tasks', 'patients', 'pharmacy', 'pharmacy-pos', 'inventory'],
  'Billing / Cashier': ['dashboard', 'patients', 'appointments', 'admissions', 'billing', 'finance', 'documents'],
  'Accountant': ['dashboard', 'billing', 'finance', 'procurement', 'inventory', 'documents', 'reports'],
  'Insurance Desk': ['dashboard', 'patients', 'admissions', 'billing', 'finance', 'tasks'],
  'HR Manager': ['dashboard', 'hr', 'payroll', 'users', 'reports', 'communication'],
  'Inventory Manager': ['dashboard', 'inventory', 'procurement', 'assets', 'maintenance', 'pharmacy', 'blood-bank', 'reports'],
  'OT Coordinator': ['dashboard', 'ot', 'icu', 'patients', 'tasks'],
  'Emergency Staff': ['dashboard', 'emergency', 'ambulance', 'patients', 'admissions'],
  'Blood Bank Officer': ['dashboard', 'blood-bank', 'patients', 'tasks'],
  'Ambulance Driver': ['dashboard', 'ambulance', 'emergency', 'tasks'],
  'Housekeeping': ['dashboard', 'tasks', 'admissions', 'housekeeping'],
  'Patient': ['dashboard', 'documents']
};
export function canAccess(role, page) { return (access[role] || []).includes(page); }
export function getAllowedPages(role) { return access[role] || ['dashboard']; }
export function getRoleHome(role) {
  if (role === 'Doctor') return 'consultation';
  if (role === 'Nurse') return 'admissions';
  if (role === 'Receptionist') return 'appointments';
  if (role === 'Lab Technician') return 'laboratory';
  if (role === 'Radiologist') return 'radiology';
  if (role === 'Pharmacist') return 'pharmacy';
  if (role === 'Billing / Cashier' || role === 'Accountant' || role === 'Insurance Desk') return 'billing';
  if (role === 'HR Manager') return 'hr';
  if (role === 'Inventory Manager') return 'inventory';
  if (role === 'OT Coordinator') return 'ot';
  if (role === 'Emergency Staff' || role === 'Ambulance Driver') return 'emergency';
  if (role === 'Blood Bank Officer') return 'blood-bank';
  if (role === 'Housekeeping') return 'tasks';
  return 'dashboard';
}

const crudPages = ['tasks', 'ambulance', 'housekeeping', 'assets', 'maintenance', 'payroll', 'finance', 'procurement', 'patients', 'appointments', 'consultation', 'billing', 'laboratory', 'pharmacy', 'admissions', 'inventory', 'hr', 'users', 'radiology', 'emergency', 'ot', 'icu', 'blood-bank'];
const writeAccess = {
  'Super Admin': crudPages, 'Hospital Admin': crudPages.filter(page => !['finance', 'procurement', 'payroll', 'users'].includes(page)),
  'Doctor': ['tasks', 'appointments', 'consultation', 'admissions', 'laboratory', 'radiology', 'ot'],
  'Nurse': ['tasks', 'admissions', 'icu'],
  'Receptionist': ['tasks', 'patients', 'appointments'],
  'Lab Technician': ['tasks', 'laboratory'],
  'Radiologist': ['tasks', 'radiology'],
  'Pharmacist': ['tasks', 'pharmacy', 'pharmacy-pos', 'inventory'],
  'Billing / Cashier': ['billing', 'finance'],
  'Accountant': ['billing', 'finance', 'procurement', 'inventory'],
  'Insurance Desk': ['billing', 'finance'],
  'HR Manager': ['hr', 'payroll', 'users'],
  'Inventory Manager': ['inventory', 'procurement', 'assets', 'maintenance', 'pharmacy'],
  'OT Coordinator': ['ot'],
  'Emergency Staff': ['admissions', 'emergency', 'ambulance'],
  'Blood Bank Officer': ['blood-bank'],
  'Ambulance Driver': ['ambulance'],
  'Housekeeping': ['tasks', 'housekeeping'],
  'Patient': []
};
export function canCreate(role, page) { return crudPages.includes(page) && (writeAccess[role] || []).includes(page); }
export function canEdit(role, page) { return canCreate(role, page); }
export function canDelete(role, page) { return crudPages.includes(page) && (role === 'Super Admin' || role === 'Hospital Admin'); }
