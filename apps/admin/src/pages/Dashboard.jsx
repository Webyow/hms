
import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarPlus, FileText, FlaskConical, Plus, Users, Wallet, Activity, CheckCircle2, AlertTriangle, BedDouble } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid, Legend } from 'recharts';
import { canAccess, getOwnerMetrics } from '@medicore/data';
const money = value => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
function buildTrend(data, period = '7 days') {
  const span = period === '30 days' ? 30 : 7;
  const days = Array.from({ length: span }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (span - 1 - i)); return d; });
  return days.map(day => {
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    return { day: day.toLocaleDateString('en-IN', { weekday: 'short' }), opd: data.appointments.filter(x => x.date === key).length, ipd: data.admissions.filter(x => (x.date || x.admittedOn) === key).length };
  });
}
export default function Dashboard({ data, onNavigate, role = 'Hospital Admin' }) {
  const [period, setPeriod] = useState('7 days');
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const todayAppointments = data.appointments.filter(x => x.date === today && x.status !== 'Cancelled').sort((a,b)=>String(a.time).localeCompare(String(b.time)));
  const availableBeds = data.beds.filter(x => x.status === 'Available' && !x.patientId).length;
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const visibleEvents = role === 'Hospital Admin' ? (data.eventLog || []).filter(event => !/invoice|payment|claim|expense|ledger|payroll|vendor/i.test(`${event.entityType} ${event.action}`)) : (data.eventLog || []);
  const recentActivity = visibleEvents.slice(0,5).map(event => ({ kind: event.entityType === 'patient' ? 'patient' : event.entityType?.includes('lab') ? 'lab' : event.entityType?.includes('invoice') || event.entityType?.includes('payment') ? 'billing' : 'other', title: `${event.entityType || 'Record'} ${event.action || 'updated'}`, detail: `${event.actor || 'Staff'} · ${event.entityId || ''}`, time: new Date(event.at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}) }));
  const revenuePaise = (data.ledgerEntries || []).filter(x => x.direction === 'settlement').reduce((sum, x) => sum + Number(x.amountPaise || 0), 0);
  const revenue = revenuePaise / 100;
  const owner = getOwnerMetrics(data);
  const trend = useMemo(() => buildTrend(data, period), [data, period]);
  const departments = useMemo(() => Object.entries(data.appointments.reduce((acc, item) => { acc[item.department] = (acc[item.department] || 0) + 1; return acc; }, {})).map(([name, count]) => ({ name: name.length > 14 ? name.slice(0, 13) + '…' : name, count })).sort((a, b) => b.count - a.count).slice(0, 5), [data.appointments]);
  const stats = role === 'Super Admin' ? [
    ["Today's patients", owner.patientsToday, 'Booked visits', Users, 'teal', 'appointments'],
    ['Bed occupancy', `${owner.occupiedBeds} / ${owner.totalBeds}`, 'Occupied beds', BedDouble, 'violet', 'admissions'],
    ["Today's collection", money(owner.collectionPaise / 100), 'Settled receipts', Wallet, 'orange', 'finance'],
    ["Today's expenses", money(owner.expensesPaise / 100), 'Approved and posted', Wallet, 'blue', 'finance'],
    ["Today's operating result", money(owner.profitPaise / 100), 'Revenue less expenses', Activity, 'teal', 'finance'],
    ['Outstanding dues', money(owner.outstandingPaise / 100), 'Patient + insurer', FileText, 'orange', 'billing'],
    ['Pending lab work', owner.pendingLab, 'Reports awaiting approval', FlaskConical, 'blue', 'laboratory'],
    ['Open tasks', owner.pendingTasks, 'Across departments', CheckCircle2, 'violet', 'tasks']
  ] : [
    ['Total patients', data.patients.filter(p=>p.status!=='Archived').length.toLocaleString('en-IN'), 'Registered patients', Users, 'teal', 'patients'],
    ['Appointments today', todayAppointments.length, 'Scheduled visits', CalendarPlus, 'blue', 'appointments'],
    ['Available beds', `${availableBeds} / ${data.beds.length}`, 'Ready for admission', BedDouble, 'violet', 'admissions'],
    ['Pending lab work', owner.pendingLab, 'Reports awaiting approval', FlaskConical, 'blue', 'laboratory']
  ];
  return <div className="page-content">
    <div className="welcome-row"><div><div className="eyebrow">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}).toUpperCase()}</div><h1>{greeting}, {role === 'Super Admin' ? 'Hospital CEO' : 'Hospital team'} <span className="wave">✦</span></h1><p>{role === 'Super Admin' ? 'Your hospital-wide view of patient care, capacity, collections, expenses and open work.' : 'Here is your live operational snapshot, calculated from the demo records.'}</p></div><div className="welcome-actions">{canAccess(role, 'reports') && <button className="btn btn-secondary" onClick={() => onNavigate('reports')}><FileText size={16} /> View reports</button>}{canAccess(role, 'patients') && <button className="btn btn-primary" onClick={() => onNavigate('patients?create=1')}><Plus size={17} /> Register patient</button>}</div></div>
    <div className="stat-grid">{stats.map(([label, value, sub, Icon, color, target]) => <button type="button" className="stat-card" key={label} onClick={() => onNavigate(target)} aria-label={`Open ${label}`}><div className="stat-top"><span>{label}</span><div className={`stat-icon ${color}`}><Icon size={19} /></div></div><div className="stat-value">{value}</div><div className="stat-foot"><span className="positive-change">{sub}</span></div></button>)}</div>
    <div className="dashboard-grid">
      <section className="panel revenue-panel"><div className="panel-heading"><div><h3>Patient activity</h3><p>OPD visits and inpatient admissions</p></div><select className="small-select" value={period} onChange={e => setPeriod(e.target.value)}><option>7 days</option><option>30 days</option></select></div><div className="chart-legend"><span><i className="legend-dot teal-dot" /> OPD visits</span><span><i className="legend-dot blue-dot" /> IPD admissions</span></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><defs><linearGradient id="visitFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0f9b8e" stopOpacity={.22} /><stop offset="95%" stopColor="#0f9b8e" stopOpacity={0} /></linearGradient><linearGradient id="admissionFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6d92e2" stopOpacity={.2} /><stop offset="95%" stopColor="#6d92e2" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 5" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} /><Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--text)' }} /><Area type="monotone" dataKey="opd" name="OPD visits" stroke="#0f9b8e" strokeWidth={2.5} fill="url(#visitFill)" /><Area type="monotone" dataKey="ipd" name="IPD admissions" stroke="#6d92e2" strokeWidth={2} fill="url(#admissionFill)" /></AreaChart></ResponsiveContainer></div></section>
      <section className="panel appointments-panel"><div className="panel-heading"><div><h3>Today's appointments</h3><p>{todayAppointments.length} scheduled visits</p></div><button className="text-btn" onClick={() => onNavigate('appointments')}>View all <ArrowRight size={14} /></button></div><div className="appointment-list">{todayAppointments.slice(0, 5).map((a, i) => <div className="appointment-item" key={a.id}><div className="time-col"><b>{a.time}</b><span>{i === 0 ? 'Next up' : `${i * 15} min`}</span></div><div className={`mini-avatar av-${i % 4}`}>{a.patient.split(' ').map(x => x[0]).join('').slice(0, 2)}</div><div className="appointment-info"><b>{a.patient}</b><span>{a.department} · {a.doctor}</span></div><span className={`status status-${a.status.toLowerCase().replaceAll(' ', '-')}`}>{a.status}</span></div>)}{todayAppointments.length===0&&<p className="dashboard-empty">No appointments scheduled for today.</p>}</div><button className="appointment-footer" onClick={() => onNavigate('appointments')}>Open appointment workspace <ArrowRight size={14} /></button></section>
      <section className="panel department-panel"><div className="panel-heading"><div><h3>Department activity</h3><p>Appointment load by department</p></div></div><div className="department-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={departments} layout="vertical" margin={{ left: 4, right: 10, top: 4, bottom: 0 }}><XAxis type="number" hide /><YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={112} tick={{ fill: 'var(--muted)', fontSize: 12 }} /><Tooltip cursor={{ fill: 'var(--hover)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10 }} /><Bar dataKey="count" name="Appointments" fill="#0f9b8e" radius={[0, 5, 5, 0]} barSize={10} /></BarChart></ResponsiveContainer></div></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><h3>Recent activity</h3><p>Latest updates from your hospital</p></div><button className="text-btn" onClick={() => onNavigate('tasks')}>See all <ArrowRight size={14} /></button></div><div className="activity-list">{recentActivity.map((a, i) => <div className="activity-item" key={i}><div className={`activity-icon ai-${a.kind}`}>{a.kind === 'patient' ? <Users size={16} /> : a.kind === 'lab' ? <FlaskConical size={16} /> : a.kind === 'billing' ? <Wallet size={16} /> : <Activity size={16} />}</div><div><b>{a.title}</b><span>{a.detail}</span></div><time>{a.time}</time></div>)}{recentActivity.length===0&&<p className="dashboard-empty">No activity has been recorded yet.</p>}</div></section>
    </div><div className="bottom-note"><div><CheckCircle2 size={16} /> Demo services available</div><span><AlertTriangle size={15} /> {data.notifications.filter(n => !n.read).length} unread notifications</span></div>
  </div>;
}
