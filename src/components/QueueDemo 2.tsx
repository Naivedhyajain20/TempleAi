import { useEffect, useState } from "react";
import { Clock3, Ticket, Users } from "lucide-react";

const stages = ["Waiting", "Called", "Served"] as const;
export default function QueueDemo() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serving, setServing] = useState(142);
  const [ticket, setTicket] = useState<{number: number; name: string; ending: string} | null>(null);
  const [error, setError] = useState("");
  const ahead = ticket ? Math.max(0, ticket.number - serving) : 2;
  const stage = !ticket || ahead ? 0 : serving === ticket.number ? 1 : 2;
  useEffect(() => {
    if (!ticket || stage === 2) return;
    const timer = setTimeout(() => setServing(n => n + 1), 8000);
    return () => clearTimeout(timer);
  }, [serving, ticket, stage]);

  function issue(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !/^\d{10}$/.test(phone)) {
      setError("Enter a demo name and a ten-digit mobile number.");
      return;
    }
    setTicket({ number: serving + 2, name: name.trim(), ending: phone.slice(-4) });
    setError(""); setName(""); setPhone("");
  }

  return <div className="visit-grid">
    <section className="visit-ticket">
      {ticket ? <div aria-live="polite">
        <small>Darshan queue · Visitor ticket</small>
        <div className="visit-number">#{ticket.number}</div>
        <h2>{ticket.name}</h2><p>Mobile ending in {ticket.ending}</p>
        <ol className="visit-tear flex flex-wrap gap-4">{stages.map((s,i) =>
          <li key={s} aria-current={stage === i ? "step" : undefined} className={stage === i ? "font-bold" : "visit-note"}>{i < stage ? "✓ " : stage === i ? "● " : ""}{s}</li>)}</ol>
        <p className="my-4">{["Your place is reserved in this simulation.", "Your token has been called. Please approach the counter.", "Your demo visit is complete."][stage]}</p>
        {stage === 2 ? <button className="visit-action" onClick={() => setTicket(null)}>Issue another token</button> : <button className="visit-link" onClick={() => setServing(n => Math.min(ticket.number + 1, n + 1))}>Advance demo</button>}
      </div> : <form className="visit-stack" onSubmit={issue}>
        <h2>Get your demo token</h2>
        <p className="visit-note">Use a sample name and number. These details stay in this browser session.</p>
        <label>Visitor name<input required maxLength={60} autoComplete="off" placeholder="e.g. Demo Visitor" value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Mobile number<input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} autoComplete="off" placeholder="0000000000" value={phone} onChange={e => setPhone(e.target.value)} /></label>
        {error && <p role="alert">{error}</p>}<button className="visit-action"><Ticket size={18}/>Issue demo token</button>
      </form>}
    </section>
    <aside className="visit-panel"><h2>Queue board</h2>
      <div className="visit-row"><span>Now serving</span><strong>{stage === 2 ? "Queue clear" : "#"+serving}</strong></div>
      <div className="visit-row"><span className="flex gap-2"><Users size={19}/>Visitors ahead</span><strong>{ahead}</strong></div>
      <div className="visit-row"><span className="flex gap-2"><Clock3 size={19}/>Estimated wait</span><strong>{ahead * 2} min</strong></div>
      <p className="visit-note mt-4">The simulation advances one turn every eight seconds.</p>
    </aside>
  </div>;
}
