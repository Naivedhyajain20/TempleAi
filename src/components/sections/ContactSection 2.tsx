import { useRef, useState } from "react";
import { Building2, CircleCheck, Mail, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { VisitPage } from "../VisitPage";

const empty = {name:"",email:"",organization:"Temple Authority",topic:"General enquiry",message:""};
export default function ContactSection() {
  const [draft,setDraft]=useState(empty);
  const [step,setStep]=useState<"edit"|"review"|"sent">("edit");
  const [busy,setBusy]=useState(false);
  const sending=useRef(false);
  const [error,setError]=useState("");
  function update(key:keyof typeof empty,value:string) {
    setDraft(old=>({...old,[key]:value}));setError("");
  }
  async function send() {
    if(sending.current)return;
    sending.current=true;setBusy(true);setError("");
    try {
      const {error}=await supabase.from("contact_submissions").insert({
        name:draft.name.trim(),email:draft.email.trim(),organization_type:draft.organization,
        message:draft.topic+"\n\n"+draft.message.trim(),
      });
      if(error)throw error;
      setStep("sent");setDraft(empty);
    } catch {setError("Your message could not be sent. Your draft is available to edit or retry.");}
    finally {sending.current=false;setBusy(false);}
  }
  return <VisitPage id="contact" icon={Mail} title="Contact SomPath" description="Send an enquiry or arrange a walkthrough for your team.">
    <div className="visit-grid"><section className="visit-panel"><h2>{step==="edit"?"Your enquiry":step==="review"?"Review your enquiry":"Message received"}</h2>
      {step==="edit" && <form className="visit-stack" onSubmit={e=>{e.preventDefault();if(!draft.name.trim()||!draft.message.trim()){setError("Enter your name and a message.");return}setError("");setStep("review")}}>
      <label>Name<input required maxLength={100} value={draft.name} onChange={e=>update("name",e.target.value)}/></label>
      <label>Email<input required type="email" maxLength={255} value={draft.email} onChange={e=>update("email",e.target.value)}/></label>
      <label>Organization type<select value={draft.organization} onChange={e=>update("organization",e.target.value)}>{["Temple Authority","Government Department","Security Team","Technology Partner"].map(o=><option key={o}>{o}</option>)}</select></label>
      <label>Enquiry topic<select value={draft.topic} onChange={e=>update("topic",e.target.value)}>{["General enquiry","Walkthrough","Visitor information"].map(o=><option key={o}>{o}</option>)}</select></label>
      <label>Message<textarea required rows={4} maxLength={1000} value={draft.message} onChange={e=>update("message",e.target.value)}/></label>
      <button className="visit-action">Review enquiry</button></form>}
      {step==="review" && <div className="visit-stack break-words"><strong>{draft.name}</strong><p>{draft.email}<br/>{draft.organization}</p><h3>{draft.topic}</h3><p className="whitespace-pre-wrap">{draft.message}</p>
      <div className="visit-tools"><button className="visit-link" disabled={busy} onClick={()=>{setStep("edit");setError("")}}>Edit draft</button><button className="visit-action" disabled={busy} onClick={send}><Send size={18}/>{busy?"Sending…":"Send enquiry"}</button></div></div>}
      {step==="sent" && <div role="status"><CircleCheck className="ok"/><p className="my-3">Thank you. Your enquiry has been received.</p><button className="visit-link" onClick={()=>setStep("edit")}>Write another enquiry</button></div>}
      {error && <p role="alert" className="mt-3">{error}</p>}</section>
      <aside className="visit-panel"><Building2/><h2 className="mt-3">Team walkthrough</h2><p>Tell us which queue, safety or visitor workflows you would like to explore.</p><button className="visit-link my-4" disabled={busy} onClick={()=>{setDraft(d=>({...d,topic:"Walkthrough",message:d.message||"I would like a walkthrough of the queue and visitor workflows."}));setStep("edit");setError("")}}>Draft a walkthrough request</button><div className="visit-tear"><small>General enquiries</small><a className="block underline" href="mailto:contact@SomPath.com">contact@SomPath.com</a></div></aside>
    </div>
  </VisitPage>;
}
