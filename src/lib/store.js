const KEY='medicore-react-v2';
const seed={patients:[
{id:'MC-1001',name:'Arun Kumar',age:42,sex:'Male',phone:'98765 43210',blood:'O+',department:'Cardiology',doctor:'Dr. Meera Nair',status:'Active',allergies:'Penicillin',lastVisit:'05 Dec 2026'},
{id:'MC-1002',name:'Priya Sharma',age:31,sex:'Female',phone:'98401 22334',blood:'B+',department:'Neurology',doctor:'Dr. Karthik Raj',status:'Active',allergies:'None',lastVisit:'04 Dec 2026'},
{id:'MC-1003',name:'Ravi Shankar',age:58,sex:'Male',phone:'97890 11223',blood:'A+',department:'Orthopaedics',doctor:'Dr. Meera Nair',status:'Admitted',allergies:'Sulfa drugs',lastVisit:'03 Dec 2026'},
{id:'MC-1004',name:'Lakshmi Devi',age:26,sex:'Female',phone:'99442 77889',blood:'AB+',department:'General Medicine',doctor:'Dr. Karthik Raj',status:'Active',allergies:'None',lastVisit:'02 Dec 2026'},
{id:'MC-1005',name:'Mohammed Faisal',age:47,sex:'Male',phone:'97900 44556',blood:'O-',department:'ENT',doctor:'Dr. Meera Nair',status:'Active',allergies:'Latex',lastVisit:'01 Dec 2026'}
],appointments:[
{id:'APT-2401',patient:'Arun Kumar',patientId:'MC-1001',doctor:'Dr. Meera Nair',department:'Cardiology',date:'2026-12-05',time:'09:30',type:'Consultation',status:'Checked in'},
{id:'APT-2402',patient:'Priya Sharma',patientId:'MC-1002',doctor:'Dr. Karthik Raj',department:'Neurology',date:'2026-12-05',time:'10:00',type:'Follow-up',status:'Confirmed'},
{id:'APT-2403',patient:'Lakshmi Devi',patientId:'MC-1004',doctor:'Dr. Meera Nair',department:'General Medicine',date:'2026-12-05',time:'10:30',type:'Consultation',status:'Waiting'},
{id:'APT-2404',patient:'Mohammed Faisal',patientId:'MC-1005',doctor:'Dr. Karthik Raj',department:'ENT',date:'2026-12-05',time:'11:00',type:'Review',status:'Confirmed'}
],bills:[{id:'INV-8301',patient:'Arun Kumar',date:'05 Dec 2026',amount:2450,method:'UPI',status:'Paid'},{id:'INV-8302',patient:'Ravi Shankar',date:'05 Dec 2026',amount:12800,method:'Pending',status:'Pending'},{id:'INV-8303',patient:'Priya Sharma',date:'04 Dec 2026',amount:1800,method:'Card',status:'Paid'}],activity:[{title:'New patient registered',detail:'Arun Kumar · MC-1001',time:'9 min ago',kind:'patient'},{title:'Lab report verified',detail:'CBC · Priya Sharma',time:'24 min ago',kind:'lab'},{title:'Payment received',detail:'₹2,450 · UPI',time:'38 min ago',kind:'billing'},{title:'Admission created',detail:'Ravi Shankar · Ward B / Bed 12',time:'1 hr ago',kind:'admission'}]};
export function loadStore(){try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');const merged={...seed,...saved};for(const key of ['patients','appointments','bills','activity','labOrders','medicines','admissions','inventory','staff','users']){if(!Array.isArray(merged[key]))merged[key]=Array.isArray(seed[key])?seed[key]:[]}return merged}catch(error){console.warn('MediCore demo data could not be read; using starter data.',error);return {...seed}}}
export function saveStore(data){localStorage.setItem(KEY,JSON.stringify(data))}
export function resetStore(){localStorage.removeItem(KEY);location.reload()}
