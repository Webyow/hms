import React, { useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { fromPaise } from '@medicore/data';
const rupees=p=>`₹${fromPaise(p||0).toLocaleString('en-IN',{maximumFractionDigits:2})}`;
export default function Reports({data,role}){
 const [type,setType]=useState('operations');const [period,setPeriod]=useState('all');const today=new Date();
 const since=period==='7'?new Date(today.getTime()-7*86400000):period==='30'?new Date(today.getTime()-30*86400000):null;
 const inPeriod=value=>!since||!value||new Date(value)>=since;
 const rows=useMemo(()=>{
  if(type==='patients')return (data.visits||[]).filter(x=>inPeriod(x.startedAt)).map(x=>({Reference:x.id,Patient:x.patientId,Visit:x.type,Location:x.location,Status:x.status,Date:x.startedAt}));
  if(type==='finance')return (data.ledgerEntries||[]).filter(x=>inPeriod(x.at)).map(x=>({Reference:x.id,Direction:x.direction,Department:x.department,Description:x.description,Amount:rupees(x.amountPaise),Source:`${x.sourceType} · ${x.sourceId}`,Date:x.at}));
  if(type==='pnl'){const groups={};for(const x of data.ledgerEntries||[]){if(!inPeriod(x.at))continue;const key=x.department||'General';groups[key]||={Department:key,RevenuePaise:0,ExpensePaise:0,CollectionPaise:0};if(x.direction==='income')groups[key].RevenuePaise+=Number(x.amountPaise||0);if(x.direction==='expense')groups[key].ExpensePaise+=Number(x.amountPaise||0);if(x.direction==='settlement')groups[key].CollectionPaise+=Number(x.amountPaise||0);}return Object.values(groups).map(x=>({Department:x.Department,Revenue:rupees(x.RevenuePaise),Expenses:rupees(x.ExpensePaise),OperatingResult:rupees(x.RevenuePaise-x.ExpensePaise),Collections:rupees(x.CollectionPaise)}));}
  if(type==='insurance')return (data.claims||[]).map(x=>({Claim:x.id,Invoice:x.invoiceId,Patient:x.patientId,Requested:rupees(x.requestedPaise),Approved:rupees(x.approvedPaise),Settled:rupees(x.settledPaise),PatientResponsibility:rupees(x.patientResponsibilityPaise),Status:x.status}));
  if(type==='payroll')return (data.payroll||[]).map(x=>({Payroll:x.id,Employee:x.employee,Period:x.period,Gross:rupees(x.grossPaise),Deductions:rupees(x.deductionsPaise),Net:rupees(x.netPaise),Status:x.status}));
  if(type==='vendors')return (data.vendorDues||[]).map(x=>({Vendor:x.vendor,PurchaseOrder:x.purchaseOrderId,Due:rupees(x.amountPaise),Paid:rupees(x.paidPaise),Outstanding:rupees(x.amountPaise-x.paidPaise),Status:x.status}));
  if(type==='clinical')return [...(data.consultations||[]).map(x=>({Type:'Consultation',Reference:x.id,Patient:x.patient,Doctor:x.doctor,Summary:x.diagnosis,Status:x.status})),...(data.surgeryCases||[]).map(x=>({Type:'Surgery',Reference:x.id,Patient:x.patient,Doctor:x.surgeon,Summary:x.procedure,Status:x.status})),...(data.emergencyCases||[]).map(x=>({Type:'Emergency',Reference:x.id,Patient:x.patient,Doctor:x.arrivedBy||'Emergency',Summary:x.complaint,Status:x.status}))];
  if(type==='beds')return (data.beds||[]).map(x=>({Bed:x.bed,Ward:x.ward,Status:x.status,Patient:x.patientId||'—'}));
  if(type==='diagnostics')return [...(data.labOrders||[]).map(x=>({Type:'Lab',Reference:x.id,Patient:x.patient,Test:x.test,Status:x.status,Date:x.createdAt||x.date})),...(data.radiologyOrders||[]).map(x=>({Type:'Radiology',Reference:x.id,Patient:x.patient,Test:x.study,Status:x.status,Date:x.createdAt||x.date}))].filter(x=>inPeriod(x.Date));
  if(type==='pharmacy')return (data.medicines||[]).map(x=>({Medicine:x.name,SKU:x.sku,Batch:x.batch,Expiry:x.expiry,Stock:x.stock,UnitPrice:rupees(Math.round(Number(x.price||0)*100)),Vendor:x.vendor}));
  return [
   {Metric:'Registered patients',Value:(data.patients||[]).length},
   {Metric:'Visits in selected period',Value:(data.visits||[]).filter(x=>inPeriod(x.startedAt)).length},
   {Metric:'Occupied beds',Value:(data.beds||[]).filter(x=>x.status==='Occupied').length},
   {Metric:'Total beds',Value:(data.beds||[]).length},
   {Metric:'Pending lab orders',Value:(data.labOrders||[]).filter(x=>!['Verified','Cancelled'].includes(x.status)).length},
   {Metric:'Open emergency cases',Value:(data.emergencyCases||[]).filter(x=>!['Closed','Transferred'].includes(x.status)).length},
   {Metric:'Unpaid expenses',Value:(data.expenses||[]).filter(x=>x.status==='Pending approval').length},
   {Metric:'Purchase orders',Value:(data.purchaseOrders||[]).length}
  ];
 },[data,type,period]);
 const columns=rows.length?Object.keys(rows[0]):['Metric','Value'];
 const exportCsv=()=>{const csv=[columns,...rows.map(r=>columns.map(c=>r[c]??''))].map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`medicore-${type}-report.csv`;a.click();URL.revokeObjectURL(url);};
 return <div className="page-content"><div className="welcome-row"><div><div className="eyebrow">INSIGHTS / REPORT BUILDER</div><h1>Reports & analytics</h1><p>Build an operational, clinical, stock or finance report from the shared demo records.</p></div><div className="welcome-actions"><button className="btn btn-secondary" onClick={()=>window.print()}><Printer size={16}/> Print</button><button className="btn btn-primary" onClick={exportCsv}><Download size={16}/> Export CSV</button></div></div>
 <section className="panel report-builder"><div className="report-builder-title"><BarChart3 size={20}/><div><b>Report builder</b><small>Choose a dataset and time window</small></div></div><label>Report type<select value={type} onChange={e=>setType(e.target.value)}><option value="operations">Operations summary</option><option value="patients">Patient visits</option><option value="finance">Finance ledger</option><option value="pnl">Department P&amp;L</option><option value="insurance">Insurance claims</option><option value="payroll">Payroll register</option><option value="vendors">Vendor dues</option><option value="clinical">Clinical operations</option><option value="beds">Bed occupancy</option><option value="diagnostics">Diagnostics worklist</option><option value="pharmacy">Pharmacy stock & expiry</option></select></label><label>Period<select value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">All records</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label><div className="report-count"><FileSpreadsheet size={18}/><b>{rows.length}</b><span>rows generated</span></div></section>
 <section className="panel report-results"><div className="panel-heading"><div><h2>{({operations:'Operations summary',patients:'Patient visits',finance:'Finance ledger',pnl:'Department P&L',insurance:'Insurance claims',payroll:'Payroll register',vendors:'Vendor dues',clinical:'Clinical operations',beds:'Bed occupancy',diagnostics:'Diagnostics worklist',pharmacy:'Pharmacy stock & expiry'})[type]}</h2><p>Generated from fictional local demo records · {role}</p></div></div><div className="finance-table-wrap"><table className="data-table"><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.Reference||r.Bed||r.Medicine||r.Metric||i}>{columns.map(c=><td key={c}>{String(r[c]??'—')}</td>)}</tr>)}</tbody></table></div>{!rows.length&&<p className="portal-empty">No records match this report.</p>}</section>
 <p className="portal-disclaimer">Reports are derived from local demo records only. Financial and clinical reporting needs reconciliation and validation before operational use.</p>
 </div>;
}
