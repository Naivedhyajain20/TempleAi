import { useEffect, useRef, useState } from "react";
import { Accessibility, Clock3, MapPin, MessageCircle, Send } from "lucide-react";
import { VisitPage } from "../VisitPage";

  const TEMPLE_KNOWLEDGE = {
    rituals: {
      aarti: {
        keywords: ["aarti", "prayer", "pooja", "puja", "shringar"],
        content: "The daily Aarti schedule is as follows:\n- **Mangal Aarti**: 06:15 AM (Morning opening)\n- **Shringar Aarti**: 07:00 AM (Deity decoration)\n- **Bhog Aarti**: 12:00 PM (Mid-day offering)\n- **Sandhya Aarti**: 07:00 PM (Evening transition)\n- **Shayan Aarti**: 09:15 PM (Night closing)\n\n*Note: Special Shringar Darshan occurs throughout the day except during Bhog.*",
        suggestions: ["Book Puja Slot", "View Live Stream"]
      },
      darshan: {
        keywords: ["darshan", "see", "view", "idol", "shiva"],
        content: "General Darshan is free and available from 06:00 AM to 09:00 PM. \n- **VIP Darshan**: ₹500 (Priority entry)\n- **Senior Citizens**: Free priority lane available at East Gate.\n- **Peak Hours**: 10:00 AM - 01:00 PM and 06:00 PM - 08:00 PM.",
        suggestions: ["Check Queue Time", "VIP Booking"]
      }
    },
    infrastructure: {
      access: { keywords: ["step-free", "step free", "wheelchair", "accessible", "accessibility"], content: "Ask staff which gate offers step-free entry today and where to collect a wheelchair. Confirm rest points and accessible washrooms before joining the queue.", suggestions: [] },
      facilities: { keywords: ["facilities", "water"], content: "The facility directory lists water points, washrooms, the medical room and the Prasad counter. Confirm exact locations with staff.", suggestions: [] },
      washrooms: {
        keywords: ["washroom", "toilet", "restroom", "bathroom", "loo"],
        content: "We have 4 high-hygiene zones:\n1. **East Gate**: Near the main security check.\n2. **North Gate**: Near the parking exit.\n3. **Prasad Counter**: Behind the main dining hall.\n4. **Public Plaza**: Opposite the digital museum.\n*All zones have accessible facilities for the disabled.*",
        suggestions: ["Show on Map", "Find nearest"]
      },
      parking: {
        keywords: ["parking", "park", "car", "bike", "vehicle", "scooter"],
        content: "Parking is managed in 3 main zones:\n- **Zone A (North)**: Large vehicles and SUVs (₹50).\n- **Zone B (East)**: Two-wheelers only (Free).\n- **Zone C (VIP)**: Nearest to main gate (₹100).\n*Valet services are available at the East Gate drop-off.*",
        suggestions: ["Check Availability", "Navigate to Zone A"]
      },
      gates: {
        keywords: ["gate", "entry", "exit", "entrance"],
        content: "- **East Gate**: The main ceremonial entrance. Security check takes ~10 mins.\n- **North Gate**: Closest to the main parking and bus stand.\n- **South Gate**: Direct access to the VIP lounge and administrative block.",
        suggestions: ["Check Gate Wait Time"]
      }
    },
    history: {
      about: {
        keywords: ["history", "rebuilt", "construction", "story", "patel", "chalukya"],
        content: "Somnath is the first of the 12 Jyotirlingas. \n- **Architectural Style**: Chalukya (Kailash Mahameru Prasad).\n- **Reconstruction**: It has been destroyed and rebuilt 7 times (historically 17). The current structure was envisioned by **Sardar Vallabhbhai Patel** in 1951.\n- **Significance**: It stands on the shore of the Arabian Sea, exactly where there is no land between the temple shore and the South Pole.",
        suggestions: ["Audio Guide", "Museum Info"]
      }
    },
    logistics: {
      travel: {
        keywords: ["reach", "reach", "bus", "train", "airport", "diu", "rajkot", "transport"],
        content: "How to get here:\n- **Train**: Somnath Station (SMNH) is 5km away. Veraval (VRL) is 7km.\n- **Air**: Nearest airport is Diu (90km) or Rajkot (200km).\n- **Road**: NH8D connects Veraval to the rest of Gujarat. State transport buses run every 30 mins from Ahmedabad.",
        suggestions: ["Hire Taxi", "Bus Schedule"]
      },
      accommodation: {
        keywords: ["stay", "hotel", "room", "dormitory", "sleep", "lodge"],
        content: "Temple management offers several guest houses:\n- **Sagar Darshan**: Sea-front premium rooms.\n- **Lilavati Guest House**: Standard family rooms.\n- **Maheshwari Bhawan**: Economical stays.\n*We recommend booking 15 days in advance during festivals.*",
        suggestions: ["Check Room Availability"]
      }
    },
    emergency: {
      medical: {
        keywords: ["doctor", "medical", "hospital", "ambulance", "hurt", "emergency"],
        content: "For medical assistance on site, alert a temple staff member immediately. The facility directory lists a medical room.",
        suggestions: ["Call Emergency", "First Aid Info"]
      }
    }
  };


const prompts = [
  {label:"Darshan timings",icon:Clock3}, {label:"Parking",icon:MapPin},
  {label:"Facilities",icon:MapPin}, {label:"Step-free access",icon:Accessibility}
];
const entries = Object.values(TEMPLE_KNOWLEDGE).flatMap(category => Object.values(category));
function answer(question: string) {
  const text = question.toLowerCase();
  const ranked = entries.map(entry => ({entry,score:entry.keywords.filter(k => text.includes(k)).length})).sort((a,b)=>b.score-a.score);
  return ranked[0].score ? ranked[0].entry.content.replace(/\*/g,"") : "The guide has no entry for that question. Try darshan timings, parking or facilities, or contact the SomPath team.";
}
export default function AIAssistanceSection() {
  const [query,setQuery]=useState("");
  const [messages,setMessages]=useState<{question:string;reply:string}[]>([]);
  const log=useRef<HTMLDivElement>(null);
  useEffect(()=>{ if(log.current) log.current.scrollTop=log.current.scrollHeight; },[messages]);
  function ask(value:string) {
    const question=value.trim();
    if(!question)return;
    setMessages(prev=>[...prev,{question,reply:answer(question)}]);setQuery("");
  }
  return <VisitPage id="ai-assistance" title="Ask the temple guide" description="Answers from the SomPath visitor guide. Confirm current timings, fees and services with temple staff." icon={MessageCircle}>
    <div className="visit-grid"><section className="visit-panel"><h2>Conversation</h2><div ref={log} className="visit-chat" role="log">
    <p className="visit-bubble"><small className="block">SomPath guide</small>Namaste. What would you like to know before darshan?</p>
    {messages.map((m,i)=><div key={i} className="visit-stack"><p className="visit-bubble ml-8"><small className="block">You</small>{m.question}</p><p className="visit-bubble"><small className="block">SomPath guide</small>{m.reply}</p></div>)}</div>
    <form className="flex gap-2" onSubmit={e=>{e.preventDefault();ask(query)}}><input aria-label="Your question" placeholder="Ask about your visit…" maxLength={500} value={query} onChange={e=>setQuery(e.target.value)} /><button className="visit-action" disabled={!query.trim()}><Send size={17}/>Send</button></form></section>
    <aside className="visit-panel"><h2>Common questions</h2>{prompts.map(p=><button className="visit-row" key={p.label} onClick={()=>ask(p.label)}>{p.label}<p.icon size={18}/></button>)}<div className="visit-tools mt-4"><a href="#temple-map" className="visit-link">Temple map</a><a href="#traffic-management" className="visit-link">Traffic</a><a href="#contact" className="visit-link">Contact</a></div></aside></div>
  </VisitPage>;
}
