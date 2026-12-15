import { useState } from "react";
import { Bus, CarFront, Footprints, MapPin } from "lucide-react";
import { Switcher, VisitPage } from "../VisitPage";

export default function TrafficManagementSection() {
  const [mode,select]=useState("Car");
  return <VisitPage id="traffic-management" title="Choose your arrival route" description="Sample parking, schedules and walking estimates for planning a visit." icon={mode==="Car"?CarFront:mode==="Shuttle"?Bus:Footprints}>
    <Switcher choices={["Car","Shuttle","Walking"]} value={mode} onChange={select}/>
    <div className="visit-grid"><section className="visit-panel">
    {mode==="Car"?<><h2>North parking</h2><div className="visit-number">342</div><p>of 500 spaces available</p><progress aria-label="Available parking spaces" value={342} max={500}/></>:mode==="Shuttle"?<><h2>Next departure</h2><div className="visit-number">09:45</div><p>From North parking · Every 15 minutes</p></>:<><h2>Walk to the north gate</h2><div className="visit-number">4 min</div><p>From North parking, follow the signed pedestrian approach. Confirm step-free access at the help desk.</p></>}
    </section><aside className="visit-panel"><h2>{mode==="Shuttle"?"Shuttle stops":"Gate approach"}</h2>{(mode==="Shuttle"?[["Pick up","North parking"],["Drop off","East gate"]]:[["North gate","4 min walk"],["East gate","9 min walk"]]).map(([k,v])=><div className="visit-row" key={k}>{k}<strong>{v}</strong></div>)}<a className="visit-link mt-4" href="#temple-map"><MapPin size={18}/>Open Temple Map</a></aside></div>
  </VisitPage>;
}
