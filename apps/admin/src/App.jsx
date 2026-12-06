
import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { ChevronRight, ShieldCheck, LogOut, Command, Bell, X, CheckCheck, ArrowRight, Home, Users, BedDouble, Wallet, MoreHorizontal } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ErrorBoundary from './components/ErrorBoundary';
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Workspace = lazy(() => import('./pages/Workspace.jsx'));
const Journey = lazy(() => import('./pages/Journey.jsx'));
const CommandCentre = lazy(() => import('./pages/CommandCentre.jsx'));
const Finance = lazy(() => import('./pages/Finance.jsx'));
const Procurement = lazy(() => import('./pages/Procurement.jsx'));
const Diagnostics = lazy(() => import('./pages/Diagnostics.jsx'));
const PharmacyPOS = lazy(() => import('./pages/PharmacyPOS.jsx'));
const PrintCentre = lazy(() => import('./pages/PrintCentre.jsx'));
const Reports = lazy(() => import('./pages/Reports.jsx'));
import { pageMeta } from './data/navigation';
import { loadStore, saveStore, resetStore, subscribeStore } from '@medicore/data';
import { canAccess, getAllowedPages, getRoleHome, roles, runJourneyStep, journeySteps } from '@medicore/data';
import { PortalWorkspace } from '@medicore/ui';
const LauncherApp = lazy(() => import('../../launcher/src/App.jsx'));

const SESSION_KEY = 'medicore-demo-session';
const DEMO_OTP = '123456';

function LoginScreen({ onLogin }) {
  const [role, setRole] = useState('Hospital Admin');
  const [email, setEmail] = useState('hospital@medicore.demo');
  const [step, setStep] = useState('login');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const userEmails = {
    'Super Admin': 'admin@medicore.demo', 'Hospital Admin': 'hospital@medicore.demo', 'Doctor': 'doctor@medicore.demo',
    'Nurse': 'nurse@medicore.demo', 'Receptionist': 'reception@medicore.demo', 'Lab Technician': 'lab@medicore.demo',
    'Radiologist': 'radiology@medicore.demo', 'Pharmacist': 'pharmacy@medicore.demo', 'Billing / Cashier': 'billing@medicore.demo',
    'Accountant': 'accounts@medicore.demo', 'Insurance Desk': 'insurance@medicore.demo', 'HR Manager': 'hr@medicore.demo',
    'Inventory Manager': 'inventory@medicore.demo', 'OT Coordinator': 'ot@medicore.demo', 'Emergency Staff': 'emergency@medicore.demo',
    'Blood Bank Officer': 'bloodbank@medicore.demo', 'Ambulance Driver': 'driver@medicore.demo', 'Housekeeping': 'housekeeping@medicore.demo', 'Patient': 'patient@medicore.demo'
  };
  function chooseRole(value) { setRole(value); setEmail(userEmails[value]); }
  function verify(e) {
    e.preventDefault();
    if (otp !== DEMO_OTP) { setError('Use demo OTP 123456.'); return; }
    onLogin({ role, email, name: role === 'Hospital Admin' ? 'Hospital Administrator' : role });
  }
  return <main className="auth-screen">
    <section className="auth-card">
      <div className="auth-brand"><span className="brand-mark">✚</span><div><b>MediCore</b><small>HOSPITAL MANAGEMENT SYSTEM</small></div></div>
      <p className="eyebrow">DEMO ENVIRONMENT · FICTIONAL DATA</p>
      <h1>{step === 'login' ? 'Welcome back' : 'Verify your demo access'}</h1>
      <p className="auth-subtitle">{step === 'login' ? 'DEMO MODE: choose a fictional demo identity to preview its workspace. This selector is not real authentication.' : `A simulated OTP has been sent to ${email}.`}</p>
      {step === 'login' ? <form onSubmit={e => { e.preventDefault(); setStep('otp'); setError(''); }}>
        <label>Demo identity · DEMO MODE<select value={role} onChange={e => chooseRole(e.target.value)}>{roles.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Demo email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <button className="btn btn-primary auth-submit" type="submit">Continue securely</button>
      </form> : <form onSubmit={verify}>
        <label>One-time password<input autoFocus inputMode="numeric" maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Enter 123456" required /></label>
        <div className="auth-hint">Demo OTP: <b>123456</b> · No SMS is sent.</div>
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary auth-submit" type="submit">Verify and open workspace</button>
        <button className="auth-back" type="button" onClick={() => setStep('login')}>Back to role selection</button>
      </form>}
      <div className="auth-foot"><ShieldCheck size={15} /> Simulated authentication · Not production security</div>
    </section>
  </main>;
}

function PortalLanding({ type, role, onNavigate, onLogout, data, setData }) {
  if (type === 'launcher') return <LauncherApp role={role} onNavigate={onNavigate} onLogout={onLogout} />;
  const titles = { patient: 'Patient app', doctor: 'Doctor workspace', nurse: 'Nurse station', staff: 'Staff workspace', launcher: 'MediCore demo launcher' };
  const descriptions = {
    patient: 'Appointments, QR queue token, prescriptions, reports, bills and health profile.',
    doctor: 'Today’s queue, clinical review, diagnosis, orders, rounds and discharge.',
    nurse: 'Ward beds, observations, medication chart, nursing notes and shift handover.',
    staff: 'Role-specific reception, laboratory, radiology, pharmacy and hospital operations.',
    launcher: 'Explore the connected MediCore demo applications using fictional identities.'
  };
  const appRole = type === 'patient' ? 'Patient' : type === 'doctor' ? 'Doctor' : type === 'nurse' ? 'Nurse' : (['Hospital Admin','Super Admin'].includes(role) ? 'Receptionist' : role);
  return <PortalWorkspace title={titles[type]} role={appRole} description={descriptions[type]} onNavigate={onNavigate} onLogout={onLogout} data={data} setData={setData} />;
}

export default function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(localStorage.getItem('medicore-theme') === 'dark');
  const [session, setSession] = useState(() => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') } catch { return null } });
  const [search, setSearch] = useState('');
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [data, setData] = useState(loadStore);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [adminMoreOpen, setAdminMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;
  const portal = path.match(/^\/(patient|doctor|nurse|staff|launcher)(\/|$)/)?.[1];
  const page = path.split('/')[1] || 'dashboard';
  const meta = pageMeta[page] || pageMeta.dashboard;

  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('medicore-theme', dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => subscribeStore(setData), []);
  useEffect(() => {    
const handler = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCommandOpen(true); setCommandQuery(''); }
      if (e.key === 'Escape') { setCommandOpen(false); setMobileOpen(false); setNotificationsOpen(false); setHelpOpen(false); setAdminMoreOpen(false); }
    }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler);  
}, []);
  useEffect(() => { if (search.trim().length > 1 && canAccess(session?.role, 'patients')) navigate('/patients'); }, [search]);
  const allowed = useMemo(() => getAllowedPages(session?.role || 'Hospital Admin'), [session?.role]);
  function login(next) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(next)); setSession(next);
    const portalHome = { Patient: '/patient', Doctor: '/doctor', Nurse: '/nurse', Receptionist: '/staff', 'Lab Technician': '/staff', Radiologist: '/staff', Pharmacist: '/staff', 'Billing / Cashier': '/staff', Accountant: '/staff', 'Insurance Desk': '/staff', 'HR Manager': '/staff', 'Inventory Manager': '/staff', 'OT Coordinator': '/staff', 'Emergency Staff': '/staff', 'Blood Bank Officer': '/staff', 'Ambulance Driver': '/staff', Housekeeping: '/staff' };
    const target = portalHome[next.role] || (getRoleHome(next.role) === 'dashboard' ? '/' : `/${getRoleHome(next.role)}`);
    navigate(target);
  }
  function logout() { localStorage.removeItem(SESSION_KEY); setSession(null); navigate('/'); }
  function changeBranch(branch) { const next = { ...data, activeBranch: branch }; setData(next); saveStore(next); }
  function go(target) { navigate(target.startsWith('/') ? target : target === 'dashboard' ? '/' : `/${target}`); }
  function markRead() { const next = { ...data, notifications: (data.notifications || []).map(n => ({ ...n, read: true })) }; setData(next); saveStore(next); }
  if (!session) return <LoginScreen onLogin={login} />;
  if (portal) {
    const portalRoles = {
      patient: ['Patient', 'Super Admin', 'Hospital Admin'],
      doctor: ['Doctor', 'Super Admin', 'Hospital Admin'],
      nurse: ['Nurse', 'Super Admin', 'Hospital Admin'],
      staff: ['Receptionist', 'Lab Technician', 'Radiologist', 'Pharmacist', 'Billing / Cashier', 'Accountant', 'Insurance Desk', 'HR Manager', 'Inventory Manager', 'OT Coordinator', 'Emergency Staff', 'Blood Bank Officer', 'Ambulance Driver', 'Housekeeping', 'Super Admin', 'Hospital Admin'],
      launcher: ['Super Admin', 'Hospital Admin']
    };
    if (!portalRoles[portal]?.includes(session.role)) return <div className="no-access"><ShieldCheck size={34} /><h1>Access restricted</h1><p>Your {session.role} demo identity cannot open this application.</p><button className="btn btn-primary" onClick={() => go(getRoleHome(session.role))}>Return to my workspace</button></div>;
    return <Suspense fallback={<div className="route-loading">Loading workspace…</div>}><PortalLanding type={portal} role={session.role} onNavigate={go} onLogout={logout} data={data} setData={next => { setData(next); saveStore(next); }} /></Suspense>;
  }
  if (!canAccess(session.role, page)) return <div className="no-access"><ShieldCheck size={34} /><h1>Access restricted</h1><p>Your {session.role} demo role does not have permission to open this workspace.</p><button className="btn btn-primary" onClick={() => go(getRoleHome(session.role))}>Go to my workspace</button></div>;

  return <div className="app-shell">
    <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} role={session.role} pendingCount={(data.tasks || []).filter(x => !['Completed','Cancelled'].includes(x.status)).length + (data.notifications || []).filter(x => !x.read).length} onHelp={() => setHelpOpen(true)} branchName={data.activeBranch} onBranchChange={changeBranch} />
    <main className="main-area">
      <Topbar onMenu={() => setMobileOpen(true)} dark={dark} setDark={setDark} role={session.role} search={search} setSearch={setSearch} onNotifications={() => setNotificationsOpen(v => !v)} onLogout={logout} />
      {commandOpen && <div className="command-overlay" onMouseDown={e=>e.target===e.currentTarget&&setCommandOpen(false)}><section className="command-dialog" role="dialog" aria-modal="true" aria-label="Command search"><div className="command-input-row"><Command size={19}/><input autoFocus placeholder="Search pages and actions…" value={commandQuery} onChange={e=>setCommandQuery(e.target.value)}/><kbd>ESC</kbd><button className="icon-btn" onClick={()=>setCommandOpen(false)}><X size={17}/></button></div>{[['Hospital command centre','/command-centre'],['Patient journey','/journey'],['Register patient','/patients?create=1'],['Appointments','/appointments'],['Laboratory','/laboratory'],['Radiology','/radiology'],['Pharmacy POS','/pharmacy-pos'],['Admissions & wards','/admissions'],['Billing & insurance','/billing'],['Finance & ledger','/finance'],['Procurement','/procurement'],['Reports & analytics','/reports'],...(data.patients||[]).map(p=>[`Patient · ${p.name} · ${p.id}`,'/patients',p.name]),...(data.bills||[]).map(b=>[`Invoice · ${b.id} · ${b.patient}`,'/billing',b.id]),...(data.labOrders||[]).map(o=>[`Lab · ${o.test} · ${o.patient}`,'/laboratory',o.test])].filter(([label])=>label.toLowerCase().includes(commandQuery.toLowerCase())).slice(0,14).map(([label,path,searchTerm])=><button className="command-result" key={`${path}-${label}`} onClick={()=>{setCommandOpen(false);setCommandQuery('');if(searchTerm)setSearch(searchTerm);go(path)}}><span>{label}</span><ArrowRight size={15}/></button>)}<div className="command-foot">Navigate to a workspace · Use Ctrl + K to open this search</div></section></div>}
      {helpOpen && <div className="notification-popover help-popover"><div className="notification-head"><b>MediCore demo help</b><button className="icon-btn" onClick={() => setHelpOpen(false)}><X size={16} /></button></div><p>Choose a clearly labelled DEMO MODE identity only at sign-in. The top-bar role switcher has been removed. Demo OTP is <b>123456</b>. All records are fictional and stored in this browser.</p><p>Keyboard shortcut: <b>Ctrl + K</b> opens command search. Press <b>Escape</b> to close open dialogs and popovers.</p></div>}
      {notificationsOpen && <div className="notification-popover"><div className="notification-head"><b>Notifications</b><button onClick={markRead}>Mark all read</button><button className="icon-btn" onClick={() => setNotificationsOpen(false)}><X size={16} /></button></div>{(data.notifications || []).map(n => <div className={`notification-row ${n.read ? 'read' : ''}`} key={n.id}><span className="notification-dot" /><div><b>{n.title}</b><p>{n.detail}</p></div></div>)}</div>}
      <div className="main-scroll"><div className="content-wrap">
        <div className="page-breadcrumb"><span>Workspace</span><ChevronRight size={13} /><b>{meta[0]}</b></div>
        <ErrorBoundary>
          <Suspense fallback={<div className="route-loading">Loading workspace…</div>}>
            <Routes>
              <Route path="/" element={<Dashboard data={data} onNavigate={go} role={session.role} />} />
              <Route path="/journey" element={<Journey data={data} setData={next => { setData(next); saveStore(next); }} role={session.role} />} />
              <Route path="/command-centre" element={<CommandCentre data={data} onNavigate={go} />} />
              <Route path="/finance" element={<Finance data={data} setData={next => { setData(next); saveStore(next); }} role={session.role} />} />
              <Route path="/procurement" element={<Procurement data={data} setData={next => { setData(next); saveStore(next); }} role={session.role} />} />
              <Route path="/documents" element={<PrintCentre data={data} role={session.role} />} />
              {Object.keys(pageMeta).filter(p => p !== 'dashboard' && allowed.includes(p)).map(p => <Route key={p} path={`/${p}`} element={p === 'laboratory' || p === 'radiology' ? <Diagnostics kind={p} data={data} setData={next => { setData(next); saveStore(next) }} role={session.role} /> : p === 'pharmacy-pos' ? <PharmacyPOS data={data} setData={next => { setData(next); saveStore(next) }} role={session.role} /> : p === 'reports' ? <Reports data={data} role={session.role} /> : <Workspace page={p} meta={pageMeta[p]} data={data} setData={next => { setData(next); saveStore(next) }} globalSearch={search} role={session.role} />} />)}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
        <footer className="app-footer"><span>© 2026 MediCore HMS</span><span><ShieldCheck size={13} /> Demo environment · fictional records</span><button onClick={resetStore}>Reset demo data</button></footer>
      </div></div>
      <nav className="admin-bottom-nav" aria-label="Main navigation">
        <button className={page==='dashboard'?'active':''} onClick={()=>go('/')}><Home size={19}/><span>Home</span></button>
        <button className={page==='patients'?'active':''} onClick={()=>go('/patients')}><Users size={19}/><span>Patients</span></button>
        <button className={page==='beds'?'active':''} onClick={()=>go('/beds')}><BedDouble size={19}/><span>Beds</span></button>
        <button className={page==='finance'?'active':''} onClick={()=>go('/finance')}><Wallet size={19}/><span>Money</span></button>
        <button className={adminMoreOpen?'active':''} onClick={()=>setAdminMoreOpen(true)}><MoreHorizontal size={19}/><span>More</span></button>
      </nav>
      {adminMoreOpen&&<div className="admin-more-backdrop" onClick={()=>setAdminMoreOpen(false)}><section className="admin-more-sheet" onClick={e=>e.stopPropagation()}><div className="admin-more-handle"/><header><b>All modules</b><button onClick={()=>setAdminMoreOpen(false)} aria-label="Close modules">×</button></header>{Object.entries(pageMeta).filter(([key])=>key!=='dashboard'&&canAccess(session.role,key)).map(([key,value])=><button key={key} onClick={()=>{setAdminMoreOpen(false);go(`/${key}`)}}>{value[0]}<ChevronRight size={16}/></button>)}<button onClick={()=>{setAdminMoreOpen(false);go('/command-centre')}}>Command centre<ChevronRight size={16}/></button></section></div>}
    </main>
  </div>;
}
