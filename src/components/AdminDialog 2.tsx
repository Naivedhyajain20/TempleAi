import { useState } from "react";
import { Activity, LayoutDashboard, Shield, Users } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switcher } from "./VisitPage";

const sections = [
  {name:"Overview",icon:LayoutDashboard,data:[["Visitors in sample","12,456"],["Practice incidents","2"],["Monitored zones","3"]]},
  {name:"Crowd analytics",icon:Users,data:[["Main sanctum","85% capacity"],["Entrance gate","45% capacity"],["Prasad counter","62% capacity"]]},
  {name:"Security hub",icon:Shield,data:[["Crowd surge drill","Gate stewards"],["Medical drill","Medical team"]]},
  {name:"System health",icon:Activity,data:[["Processing latency","24 ms"],["Last sync","09:42"],["CCTV input","Snapshot"]]},
];
export default function AdminDialog({open,onOpenChange}:{open:boolean;onOpenChange:(open:boolean)=>void}) {
  const [tab,setTab]=useState("Overview");
  const data=sections.find(s=>s.name===tab)!;
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="visit-modal w-[94vw] max-w-3xl rounded-2xl">
    <DialogTitle>Operations demo</DialogTitle><DialogDescription>Sample activity across the temple. All metrics are simulated.</DialogDescription>
    <Switcher choices={sections.map(s=>s.name)} value={tab} onChange={setTab}/>
    <section className="visit-panel"><data.icon size={22}/><h2>{tab}</h2>{data.data.map(([k,v])=><div key={k} className="visit-row">{k}<strong>{v}</strong></div>)}</section>
  </DialogContent></Dialog>;
}
