import React from 'react';
import { Activity, ArrowRight, BedDouble, FlaskConical, HeartPulse, ShieldCheck, Stethoscope, Users, UserRound, LogOut } from 'lucide-react';

const workspaces = [
  { title: 'Admin ERP', path: '/', role: 'Hospital Admin / Super Admin', description: 'Clinical operations, workforce and hospital-wide management by permission.', Icon: ShieldCheck },
  { title: 'Patient app', path: '/patient', role: 'Patient', description: 'Appointments, queue token, reports, prescriptions and payments.', Icon: UserRound },
  { title: 'Doctor workspace', path: '/doctor', role: 'Doctor', description: 'Consultations, diagnosis, orders, e-prescriptions and admissions.', Icon: Stethoscope },
  { title: 'Nurse station', path: '/nurse', role: 'Nurse', description: 'Vitals, early-warning score, patient observations and handover.', Icon: HeartPulse },
  { title: 'Staff workspaces', path: '/staff', role: 'Receptionist / staff', description: 'Reception, laboratory, radiology, pharmacy, OT, blood bank and operations.', Icon: Users },
  { title: 'Patient journey', path: '/journey', role: 'Hospital Admin', description: 'Run and inspect the connected OPD/IPD demo journey.', Icon: Activity },
  { title: 'Hospital command centre', path: '/command-centre', role: 'Super Admin', description: 'Beds, queues, delays, alerts, collections and operating performance.', Icon: BedDouble },
  { title: 'Diagnostics', path: '/laboratory', role: 'Lab Technician', description: 'Sample collection, worklist status and verified reports.', Icon: FlaskConical }
];

const demoUsers = [
  ['Super Admin','admin@medicore.demo'],['Hospital Admin','hospital@medicore.demo'],['Doctor','doctor@medicore.demo'],['Nurse','nurse@medicore.demo'],['Receptionist','reception@medicore.demo'],['Lab Technician','lab@medicore.demo'],['Radiologist','radiology@medicore.demo'],['Pharmacist','pharmacy@medicore.demo'],['Billing / Cashier','billing@medicore.demo'],['Accountant','accounts@medicore.demo'],['Insurance Desk','insurance@medicore.demo'],['HR Manager','hr@medicore.demo'],['Inventory Manager','inventory@medicore.demo'],['OT Coordinator','ot@medicore.demo'],['Emergency Staff','emergency@medicore.demo'],['Blood Bank Officer','bloodbank@medicore.demo'],['Ambulance Driver','driver@medicore.demo'],['Housekeeping','housekeeping@medicore.demo'],['Patient','patient@medicore.demo']
];

export default function LauncherApp({ role = 'Hospital Admin', onNavigate = () => {}, onLogout = () => {} }) {
  return <main className="launcher-page">
    <header className="launcher-header"><div className="launcher-brand"><span><Activity size={23}/></span><div><b>MediCore</b><small>HOSPITAL MANAGEMENT SYSTEM · DEMO LAUNCHER</small></div></div><div className="launcher-session"><ShieldCheck size={16}/><span>{role} · DEMO MODE</span><button className="btn btn-secondary" onClick={onLogout}><LogOut size={15}/> Switch demo identity</button></div></header>
    <section className="launcher-hero"><p className="eyebrow">CONNECTED HOSPITAL OPERATIONS</p><h1>Choose a MediCore workspace</h1><p>Every workspace runs on one shared fictional dataset. Actions made in one tab synchronize with the others on this browser origin.</p><div className="launcher-notice"><ShieldCheck size={16}/> Demo OTP: <b>123456</b> · Simulated authentication · Fictional records only</div></section>
    <section className="launcher-grid">{workspaces.map(({title,path,role:access,description,Icon})=><button className="launcher-card" key={path} onClick={()=>onNavigate(path)}><span className="launcher-card-icon"><Icon size={22}/></span><div><small>{access}</small><b>{title}</b><p>{description}</p></div><ArrowRight size={18}/></button>)}</section>
    <section className="launcher-users"><div className="launcher-users-heading"><div><h2>Demo identities</h2><p>Sign out to select a different role. Every identity uses the same demo OTP.</p></div><span>OTP · 123456</span></div><div className="launcher-users-grid">{demoUsers.map(([name,email])=><div key={email}><b>{name}</b><span>{email}</span></div>)}</div></section>
    <footer className="launcher-footer">MediCore v3.4 · Client demonstration only · No real hospital, payment, insurer or ABDM integration is connected.</footer>
  </main>;
}
