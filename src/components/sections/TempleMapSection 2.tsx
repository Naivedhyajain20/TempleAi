import { useState } from "react";
import { Box, Layers3, Map, MapPin } from "lucide-react";
import { Circle, MapContainer, TileLayer } from "react-leaflet";
import Temple3D from "../Temple3D";
import { Switcher, VisitPage } from "../VisitPage";
import "leaflet/dist/leaflet.css";

const directory=[
  ["Main Gate","Entry","Confirm entry arrangements with staff at the gate."],
  ["Garbhagriha","Sacred site","The main sanctum is the focus of darshan."],
  ["Prasad Counter","Service","Ask at the counter about offerings."],
  ["Medical Room","First aid","Ask temple staff for the nearest medical team."],
  ["Washrooms","Facility","Confirm accessible washroom locations with staff."],
  ["Water Points","Facility","Ask at the help desk for the nearest drinking water point."],
];
const sampleZones = [[23.02295,72.57819,.8],[23.02305,72.57825,.6],[23.02285,72.57815,.4],[23.02315,72.57835,.9],[23.02275,72.57805,.3],[23.02325,72.57845,.7]];
export default function TempleMapSection(){
  const [view,setView]=useState("2D map");
  const [overlay,setOverlay]=useState(false);
  const [query,setQuery]=useState("");
  const [selected,select]=useState("");
  const [tileError,setTileError]=useState(false);
  const matches=directory.filter(d=>d.join(" ").toLowerCase().includes(query.toLowerCase()));
  return <VisitPage id="temple-map" icon={Map} title="Temple map" description="Explore the 3D temple or sample density map. Facility locations are listed separately until their coordinates are verified.">
    <div className="visit-grid"><div><div className="relative isolate overflow-hidden rounded-2xl border">
      <div className="absolute top-3 right-3 z-[450]"><Switcher choices={["2D map","3D model"]} value={view} onChange={setView}/></div>
      {view==="3D model"?<Temple3D/>:<MapContainer center={[23.02295,72.57819]} zoom={18} scrollWheelZoom={false} style={{height:"clamp(330px,52vh,550px)"}}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' eventHandlers={{tileerror:()=>setTileError(true),tileload:()=>setTileError(false)}}/>
        {overlay && sampleZones.map(([lat,lng,value])=><Circle key={lat} center={[lat,lng]} radius={50+value*100} pathOptions={{color:value>.6?"#b53034":value>.4?"#b56a04":"#28764e",weight:2,fillOpacity:.29}}/>)}
      </MapContainer>}</div>
      {view==="2D map"?<div className="visit-panel mt-3"><button className="visit-link" aria-pressed={overlay} onClick={()=>setOverlay(!overlay)}><Layers3 size={18}/>{overlay?"Hide":"Show"} crowd overlay</button><p className="visit-note mt-2">Demo geography · Ahmedabad map tiles</p>{overlay && <p>Sample density · 🟢 Low · 🟠 Medium · 🔴 High</p>}{tileError && <p role="status">Map tiles are unavailable. Use the facility directory or 3D view.</p>}</div>:<p className="visit-note mt-2 flex gap-2"><Box size={18}/>Drag to rotate, zoom to inspect and select a hotspot.</p>}</div>
      <aside className="visit-panel"><h2>Facility directory</h2><input aria-label="Search facilities" placeholder="Search facilities" value={query} onChange={e=>setQuery(e.target.value)}/>{matches.map(([name,type,detail])=><div key={name}><button className="visit-row" aria-expanded={selected===name} onClick={()=>select(selected===name?"":name)}><span>{name}<small className="block">{type}</small></span><MapPin size={17}/></button>{selected===name && <p className="visit-note py-2">{detail}</p>}</div>)}{!matches.length && <p role="status" className="py-4">No matching facilities. Try “water” or “gate”.</p>}</aside>
    </div>
  </VisitPage>;
}
