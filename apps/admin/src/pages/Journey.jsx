
import React,{useState} from 'react';
import {CheckCircle2,Clock3,Play,RefreshCw,UserRound,ArrowRight,ShieldCheck} from 'lucide-react';
import {journeySteps,runJourneyStep} from '@medicore/data';
export default function Journey({data,setData,role='Hospital Admin'}){
 const [patientId,setPatientId]=useState('MC-1001'); const [notice,setNotice]=useState(''); const [tourIndex,setTourIndex]=useState(-1);
 const patient=data.patients.find(p=>p.id===patientId)||data.patients[0];
 const events=data.journeyEvents.filter(e=>e.patientId===patientId);
 const done=new Set(events.map(e=>e.stepId));
 function complete(step){try{const next=runJourneyStep(data,step,patientId,role);setData(next);setNotice('Step completed and synchronized with every open MediCore workspace.');}catch(e){setNotice(e.message)}}
 function reset(){if(!confirm('Reset the demo data and restart the patient journey?'))return;localStorage.removeItem('medicore-hms-v3');location.reload();}
 return <div className="page-content">
  <div className="welcome-row"><div><div className="eyebrow">CONNECTED CARE / WORKFLOW SIMULATION</div><h1>Patient journey</h1><p>Run the complete hospital journey using one linked fictional patient record.</p></div><div className="welcome-actions"><button className="btn btn-secondary" onClick={()=>setTourIndex(0)}><Play size={15}/> Guided demo</button><button className="btn btn-secondary" onClick={reset}><RefreshCw size={16}/> Reset demo</button></div></div>
  <section className="panel journey-selector"><div><b>Patient record</b><span>Select a patient to inspect or progress their journey.</span></div><select value={patientId} onChange={e=>setPatientId(e.target.value)}>{data.patients.map(p=><option key={p.id} value={p.id}>{p.name} · {p.id}</option>)}</select><div className="journey-patient"><UserRound size={22}/><div><b>{patient.name}</b><small>{patient.id} · {patient.age} years · {patient.sex} · Blood group {patient.blood}</small></div><span className="status status-active">{patient.status}</span></div></section>
  <div className="journey-progress"><div><b>{done.size} / {journeySteps.length} steps completed</b><span>{Math.round(done.size/journeySteps.length*100)}%</span></div><div className="journey-progress-track"><i style={{width:`${done.size/journeySteps.length*100}%`}}/></div></div>
  {tourIndex>=0&&<section className="guided-banner"><div><b>Guided demo · Step {tourIndex+1} of {journeySteps.length}</b><span>{journeySteps[tourIndex]?.label} — run this step below, then select Next tip.</span></div><div><button className="btn btn-secondary" onClick={()=>setTourIndex(i=>i>=journeySteps.length-1?-1:i+1)}>Next tip <ArrowRight size={14}/></button><button className="icon-btn" onClick={()=>setTourIndex(-1)} aria-label="Close guided demo">×</button></div></section>}
  <section className="panel journey-panel"><div className="panel-heading"><div><h3>End-to-end hospital workflow</h3><p>Actions update appointments, vitals, consultation, lab, pharmacy, beds, billing and discharge records.</p></div><span className="simulation-tag">SIMULATED</span></div>
  <div className="journey-steps">{journeySteps.map((step,i)=><article className={`journey-step ${done.has(step.id)?'completed':''} ${tourIndex===i?'guided-current':''}`} key={step.id}><div className="journey-step-marker">{done.has(step.id)?<CheckCircle2 size={18}/>:<span>{String(i+1).padStart(2,'0')}</span>}</div><div className="journey-step-copy"><b>{step.label}</b><small>{step.app.toUpperCase()} WORKSPACE · {done.has(step.id)?events.find(e=>e.stepId===step.id)?.actor:'Waiting for action'}</small></div><button className="btn btn-secondary" disabled={done.has(step.id)} onClick={()=>complete(step.id)}>{done.has(step.id)?'Completed':'Run step'} {!done.has(step.id)&&<ArrowRight size={14}/>}</button></article>)}</div>
  {notice&&<p className="journey-notice" role="status">{notice}</p>}</section>
  <section className="panel journey-panel"><div className="panel-heading"><div><h3>Patient timeline</h3><p>Events recorded across all demo apps.</p></div></div>{events.length?events.map(e=><div className="journey-event" key={e.id}><CheckCircle2 size={16}/><div><b>{e.step}</b><small>{e.actor} · {e.at} · {e.note}</small></div></div>):<p className="empty-copy">No journey actions completed yet.</p>}</section>
  <p className="simulation-note"><ShieldCheck size={15}/> Demo simulation only. No real ABDM, UPI, insurer, clinical device or external hospital integration is connected.</p>
 </div>
}
