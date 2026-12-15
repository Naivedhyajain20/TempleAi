import { useState } from "react";
import { Smartphone, Map, Ticket, MessageCircle, CarFront } from "lucide-react";
import photo from "@/assets/temple-hero.jpg";
import { Switcher, VisitPage } from "../VisitPage";
const tasks = [
  {tab:"Visit",title:"Choose an arrival route",page:"traffic-management",copy:"Compare the car park, shuttle and walking routes.",icon:CarFront},
  {tab:"Queue",title:"Check your turn",page:"queue-management",copy:"Get a demo token and follow the queue board.",icon:Ticket},
  {tab:"Map",title:"Find a facility",page:"temple-map",copy:"Browse the directory or explore the temple model.",icon:Map},
  {tab:"Help",title:"Ask the temple guide",page:"tech-stack",copy:"Ask about darshan, parking or step-free entry.",icon:MessageCircle}
];
export default function MobileAppSection() {
  const [tab,setTab]=useState("Visit");
  const task=tasks.find(t=>t.tab===tab)!;
  return <VisitPage id="mobile-app" title="SomPath on your phone" description="Explore the mobile web preview, then try the same task on this site." icon={Smartphone}>
    <div className="visit-grid"><div className="visit-phone"><strong>🛕 SomPath</strong><img src={photo} alt="" className="visit-photo mt-3"/><h2>{task.title}</h2><p>{task.copy}</p><a href={"#"+task.page} className="visit-action mt-4">Try on this site</a><Switcher value={tab} choices={tasks.map(t=>t.tab)} onChange={setTab}/></div>
    <section className="visit-panel"><h2>Visitor tasks</h2>{tasks.map(t=><button key={t.tab} className="visit-row" aria-pressed={t===task} onClick={()=>setTab(t.tab)}>{t.title}<t.icon size={19}/></button>)}</section></div>
  </VisitPage>;
}
