import { useState } from "react";
import { AlertTriangle, CircleCheck, HeartPulse, ShieldAlert } from "lucide-react";
import { Switcher, VisitPage } from "../VisitPage";

const incidents = [
  {title:"Crowd surge",zone:"Main gate",time:"09:40",severity:"High",team:"Gate stewards",icon:AlertTriangle},
  {title:"Medical assistance",zone:"Prasad counter",time:"09:35",severity:"Attention",team:"Medical team",icon:HeartPulse},
];
export default function EmergencyAlertsSection() {
  const [current,select]=useState(0);
  const [handled,setHandled]=useState<number[]>([]);
  const [filter,setFilter]=useState("All drills");
  const visible=incidents.map((_,i)=>i).filter(i=>filter==="All drills" || !handled.includes(i));
  const id=visible.includes(current)?current:visible[0];
  const incident=incidents[id];
  return <VisitPage id="emergency-alerts" title="Incident inbox" description="Drill mode. Acknowledge a practice incident locally and follow the team response." icon={ShieldAlert}>
    <Switcher choices={["All drills","Open drills"]} value={filter} onChange={setFilter}/>
    <div className="visit-grid"><section className="visit-panel"><h2>Drills</h2>{visible.map(i=>{const item=incidents[i];return <button key={i} className="visit-row" aria-pressed={id===i} onClick={()=>select(i)}><item.icon/><span className="flex-1">{item.title}<small className="block">{item.zone} · {item.time}</small></span><strong>{handled.includes(i)?"Acknowledged":"Open"}</strong></button>})}{!incident && <p>All drills acknowledged.</p>}</section>
    {incident && <article className="visit-panel"><small>{incident.severity} priority · Drill</small><h2>{incident.title}</h2>{[["Zone",incident.zone],["Time",incident.time],["Assigned team",incident.team],["Response",handled.includes(id)?"Acknowledged":"Awaiting acknowledgement"]].map(([k,v])=><div className="visit-row" key={k}>{k}<strong>{v}</strong></div>)}
    {!handled.includes(id) && <button className="visit-action mt-4" onClick={()=>setHandled(ids=>[...ids,id])}><CircleCheck size={18}/>Acknowledge drill</button>}</article>}</div>
  </VisitPage>;
}
