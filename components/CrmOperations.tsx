"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type Inquiry = {
  id: string; customer_id: string; service_type: string; description: string; status: string;
  created_at: string; updated_at?: string; customers: { full_name: string; email: string; company: string | null };
  estimated_value?: number | null; currency?: string; expected_close_date?: string | null;
  next_follow_up_at?: string | null; source?: string; tags?: string[]; lost_reason?: string | null;
};
type Task = { id: string; title: string; description: string | null; due_at: string | null; priority: string; status: string; inquiry_id: string | null; assigned_to: string | null };
type Activity = { id: string; inquiry_id: string | null; channel: string; direction: string; subject: string | null; body: string; occurred_at: string };
type Quote = { id: string; inquiry_id: string; quote_number: string; amount: number; currency: string; status: string; valid_until: string | null; notes: string | null };
type Profile = { id: string; email: string; role: string };
type Attachment = { id:string; inquiry_id:string; quote_id:string|null; file_name:string; storage_path:string; mime_type:string|null; file_size:number; created_at:string };

const statusOptions = [
  {value:"new",label:"Nová poptávka"},
  {value:"contacted",label:"Kontaktován"},
  {value:"offer_sent",label:"Nabídka odeslána"},
  {value:"accepted",label:"Přijato"},
  {value:"completed",label:"Dokončeno"},
  {value:"rejected",label:"Zamítnuto"},
];

const money = (value: number, currency = "CZK") => new Intl.NumberFormat("cs-CZ", { style: "currency", currency }).format(value);
const shortDate = (value: string | null) => value ? new Intl.DateTimeFormat("cs-CZ", { dateStyle: "medium" }).format(new Date(value)) : "—";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  let semicolons = 0, commas = 0, headerQuoted = false;
  for (let i = 0; i < source.length && source[i] !== "\n" && source[i] !== "\r"; i++) {
    if (source[i] === '"') headerQuoted = !headerQuoted;
    else if (!headerQuoted && source[i] === ";") semicolons++;
    else if (!headerQuoted && source[i] === ",") commas++;
  }
  const delimiter = semicolons >= commas ? ";" : ",";
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '"' && quoted && source[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === delimiter && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}

export default function CrmOperations({ client, inquiries, role, onRefresh }: {
  client: SupabaseClient; inquiries: Inquiry[]; role: string; onRefresh: () => Promise<void>;
}) {
  const [tab, setTab] = useState("zakazky");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [audit, setAudit] = useState<{id:number;entity_type:string;entity_id:string;action:string;actor_id:string|null;occurred_at:string}[]>([]);
  const [selectedInquiry, setSelectedInquiry] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [taskForm, setTaskForm] = useState({ title: "", description: "", inquiry_id: "", due_at: "", priority: "normal", assigned_to: "" });
  const [activityForm, setActivityForm] = useState({ inquiry_id: "", channel: "note", direction: "internal", subject: "", body: "" });
  const [quoteForm, setQuoteForm] = useState({ inquiry_id: "", amount: "", currency: "CZK", valid_until: "", notes: "" });
  const [importSummary, setImportSummary] = useState("");
  const [pendingImportRows, setPendingImportRows] = useState<Record<string,string>[]>([]);
  const [duplicateImportEmails, setDuplicateImportEmails] = useState<string[]>([]);
  const [dealForm, setDealForm] = useState({ estimated_value: "", currency: "CZK", expected_close_date: "", next_follow_up_at: "", source: "web", tags: "", lost_reason: "" });
  const manager = role === "admin" || role === "manager";
  const admin = role === "admin";

  const load = useCallback(async () => {
    const [t,a,q,p,att,l] = await Promise.all([
      client.from("crm_tasks").select("id,title,description,due_at,priority,status,inquiry_id,assigned_to").order("due_at",{ascending:true}),
      client.from("communication_logs").select("id,inquiry_id,channel,direction,subject,body,occurred_at").order("occurred_at",{ascending:false}).limit(100),
      client.from("crm_quotes").select("id,inquiry_id,quote_number,amount,currency,status,valid_until,notes").order("created_at",{ascending:false}),
      client.from("profiles").select("id,email,role").order("email"),
      client.from("crm_attachments").select("id,inquiry_id,quote_id,file_name,storage_path,mime_type,file_size,created_at").order("created_at",{ascending:false}),
      client.from("crm_audit_logs").select("id,entity_type,entity_id,action,actor_id,occurred_at").order("occurred_at",{ascending:false}).limit(60),
    ]);
    if(t.error) setError(t.error.message); else setTasks((t.data ?? []) as Task[]);
    if(a.error) setError(a.error.message); else setActivities((a.data ?? []) as Activity[]);
    if(q.error && manager) setError(q.error.message); else setQuotes((q.data ?? []) as Quote[]);
    if(p.error) setError(p.error.message); else setProfiles((p.data ?? []) as Profile[]);
    if(att.error && manager) setError(att.error.message); else setAttachments((att.data ?? []) as Attachment[]);
    if(l.error && manager) setError(l.error.message); else setAudit((l.data ?? []) as typeof audit);
  },[client,manager]);

  useEffect(() => { void load(); },[load]);
  useEffect(() => { if(!selectedInquiry && inquiries.length) setSelectedInquiry(inquiries[0].id); },[inquiries,selectedInquiry]);

  const selected = inquiries.find(i => i.id === selectedInquiry);
  useEffect(() => {
    if(selected) setDealForm({
      estimated_value: selected.estimated_value == null ? "" : String(selected.estimated_value),
      currency: selected.currency ?? "CZK",
      expected_close_date: selected.expected_close_date ?? "",
      next_follow_up_at: selected.next_follow_up_at ? new Date(selected.next_follow_up_at).toISOString().slice(0,16) : "",
      source: selected.source ?? "web",
      tags: (selected.tags ?? []).join(", "),
      lost_reason: selected.lost_reason ?? ""
    });
  },[selectedInquiry,selected]);
  const totalByCurrency = inquiries.reduce<Record<string,number>>((acc,i)=>{const c=(i.currency??"CZK").trim();acc[c]=(acc[c]??0)+Number(i.estimated_value??0);return acc;},{});
  const wonByCurrency = inquiries.filter(i=>i.status==="accepted"||i.status==="completed").reduce<Record<string,number>>((acc,i)=>{const c=(i.currency??"CZK").trim();acc[c]=(acc[c]??0)+Number(i.estimated_value??0);return acc;},{});
  const pipelineText = Object.entries(totalByCurrency).map(([c,v])=>money(v,c)).join(" · ") || money(0);
  const wonText = Object.entries(wonByCurrency).map(([c,v])=>money(v,c)).join(" · ") || money(0);
  const overdueTasks = tasks.filter(t=>t.status!=="done"&&t.status!=="cancelled"&&t.due_at&&new Date(t.due_at)<new Date()).length;
  const openTasks = tasks.filter(t=>t.status==="open"||t.status==="in_progress").length;

  async function saveInquiry(e: FormEvent) {
    e.preventDefault(); if(!selected) return;
    setBusy(true); setError(""); setMessage("");
    const tags = dealForm.tags.split(",").map(x=>x.trim()).filter(Boolean);
    const {error:e1}=await client.from("inquiries").update({
      estimated_value: dealForm.estimated_value === "" ? null : Number(dealForm.estimated_value),
      currency: dealForm.currency || "CZK",
      expected_close_date: dealForm.expected_close_date || null,
      next_follow_up_at: dealForm.next_follow_up_at ? new Date(dealForm.next_follow_up_at).toISOString() : null,
      source: dealForm.source || "web", tags, lost_reason: dealForm.lost_reason || null, updated_at:new Date().toISOString()
    }).eq("id",selected.id);
    setBusy(false); if(e1) setError(e1.message); else {setMessage("Údaje zakázky byly uloženy."); await onRefresh(); await load();}
  }

  async function createTask(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    const {error:e1}=await client.from("crm_tasks").insert({
      title:taskForm.title, description:taskForm.description||null, inquiry_id:taskForm.inquiry_id||null,
      due_at:taskForm.due_at?new Date(taskForm.due_at).toISOString():null, priority:taskForm.priority,
      assigned_to:taskForm.assigned_to||null
    });
    setBusy(false); if(e1) setError(e1.message); else {setTaskForm({title:"",description:"",inquiry_id:"",due_at:"",priority:"normal",assigned_to:""});setMessage("Úkol byl vytvořen.");await load();}
  }

  async function changeTask(task: Task, patch: Partial<Task>) {
    const now = new Date().toISOString();
    const update = {
      ...patch,
      updated_at: now,
      ...(patch.status === "done" ? { completed_at: now } : patch.status ? { completed_at: null } : {})
    };
    const { error: updateError } = await client.from("crm_tasks").update(update).eq("id", task.id);
    if (updateError) setError(updateError.message); else await load();
  }

  async function createActivity(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    const {data:{user}}=await client.auth.getUser();
    const {error:e1}=await client.from("communication_logs").insert({
      inquiry_id:activityForm.inquiry_id||null, channel:activityForm.channel, direction:activityForm.direction,
      subject:activityForm.subject||null, body:activityForm.body, created_by:user?.id
    });
    setBusy(false); if(e1) setError(e1.message); else {setActivityForm({inquiry_id:"",channel:"note",direction:"internal",subject:"",body:""});setMessage("Záznam komunikace byl uložen.");await load();}
  }

  async function createQuote(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    const {data:{user}}=await client.auth.getUser();
    const quoteNumber = "NAB-"+new Date().getFullYear()+"-"+Date.now().toString().slice(-6);
    const {error:e1}=await client.from("crm_quotes").insert({
      inquiry_id:quoteForm.inquiry_id, quote_number:quoteNumber, amount:Number(quoteForm.amount),
      currency:quoteForm.currency, valid_until:quoteForm.valid_until||null, notes:quoteForm.notes||null, created_by:user?.id
    });
    setBusy(false); if(e1) setError(e1.message); else {setQuoteForm({inquiry_id:"",amount:"",currency:"CZK",valid_until:"",notes:""});setMessage("Cenová nabídka byla založena: "+quoteNumber);await load();}
  }

  async function importFile(file?: File) {
    if(!file) return;
    setBusy(true); setError(""); setMessage(""); setImportSummary("");
    setPendingImportRows([]); setDuplicateImportEmails([]);
    try {
      const matrix=parseCsv(await file.text());
      if(matrix.length<2) throw new Error("Soubor neobsahuje žádné datové řádky.");
      const normalize=(s:string)=>s.toLocaleLowerCase("cs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
      const headers=matrix[0].map(normalize);
      const find=(...names:string[])=>headers.findIndex(h=>names.some(n=>h===normalize(n)));
      const idx={full_name:find("Jméno","Jméno a příjmení","full_name","name"),company:find("Společnost","company"),email:find("E-mail","email"),phone:find("Telefon","phone"),service_type:find("Služba","Typ služby","service_type"),description:find("Popis","description"),estimated_value:find("Hodnota","estimated_value"),currency:find("Měna","currency"),expected_close_date:find("Termín uzavření","expected_close_date"),next_follow_up_at:find("Další kontakt","next_follow_up_at"),source:find("Zdroj","source"),tags:find("Štítky","tags"),lost_reason:find("Důvod zamítnutí","lost_reason"),status:find("Stav","status")};
      for(const required of ["full_name","email","service_type","description"] as const) if(idx[required]<0) throw new Error("Chybí povinný sloupec: "+required);
      const rows=matrix.slice(1).filter(row=>row.some(Boolean)).map((row,rowIndex)=>{
        const item=Object.fromEntries(Object.entries(idx).map(([key,index])=>[key,index>=0?row[index]??"": ""])) as Record<string,string>;
        if(item.status?.trim()) {
          const raw=item.status.trim().toLocaleLowerCase("cs");
          const found=statusOptions.find(option=>option.value===raw||option.label.toLocaleLowerCase("cs")===raw);
          if(!found) throw new Error("Neznámý stav na řádku "+(rowIndex+2)+": "+item.status);
          item.status=found.value;
        }
        const currency=(item.currency??"").trim().toUpperCase();
        if(currency&&!["CZK","EUR","USD","GBP"].includes(currency)) throw new Error("Nepodporovaná měna na řádku "+(rowIndex+2)+".");
        item.currency=currency;
        if(item.estimated_value?.trim()) { const normalizedValue=item.estimated_value.replace(",", "."); if(!Number.isFinite(Number(normalizedValue))) throw new Error("Neplatná hodnota zakázky na řádku "+(rowIndex+2)+"."); item.estimated_value=normalizedValue; }
        if(item.next_follow_up_at?.trim()&&!Number.isFinite(Date.parse(item.next_follow_up_at))) throw new Error("Neplatný termín dalšího kontaktu na řádku "+(rowIndex+2)+". Použijte datum a čas ve formátu ISO.");
        if(item.expected_close_date?.trim()&&!/^\d{4}-\d{2}-\d{2}$/.test(item.expected_close_date)) throw new Error("Neplatné datum uzavření na řádku "+(rowIndex+2)+". Použijte formát RRRR-MM-DD.");
        return item;
      });
      if(!rows.length) throw new Error("Soubor neobsahuje žádné neprázdné řádky.");
      if(rows.length>500) throw new Error("Najednou lze importovat maximálně 500 řádků.");
      const emailCounts=rows.reduce<Record<string,number>>((acc,row)=>{const email=(row.email??"").trim().toLowerCase();if(email)acc[email]=(acc[email]??0)+1;return acc;},{});
      const duplicates=Object.entries(emailCounts).filter(([,count])=>count>1).map(([email])=>email);
      setPendingImportRows(rows);
      setDuplicateImportEmails(duplicates);
      setImportSummary("Náhled připraven. Data se zatím neuložila.");
    } catch(e) {setError(e instanceof Error?e.message:"Soubor se nepodařilo načíst.");}
    setBusy(false);
  }

  async function confirmImport() {
    if(!pendingImportRows.length) return;
    setBusy(true); setError(""); setMessage("");
    const {data,error:e1}=await client.rpc("import_crm_inquiries",{p_rows:pendingImportRows});
    if(e1) setError(e1.message);
    else {
      setImportSummary("Úspěšně importováno "+data+" poptávek. Zákazníci se stejným e-mailem byli aktualizováni.");
      setPendingImportRows([]); setDuplicateImportEmails([]);
      await onRefresh(); await load();
    }
    setBusy(false);
  }


  async function uploadAttachment(file?: File) {
    if(!file || !selectedInquiry) return;
    if(file.size>10*1024*1024) { setError("Soubor může mít maximálně 10 MB."); return; }
    setBusy(true); setError(""); setMessage("");
    const safeName=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"_").slice(-180);
    const storagePath=selectedInquiry+"/"+Date.now()+"-"+safeName;
    const {error:uploadError}=await client.storage.from("crm-attachments").upload(storagePath,file,{contentType:file.type||"application/octet-stream",upsert:false});
    if(uploadError) {setError(uploadError.message);setBusy(false);return;}
    const {data:{user}}=await client.auth.getUser();
    const {error:rowError}=await client.from("crm_attachments").insert({inquiry_id:selectedInquiry,file_name:file.name,storage_path:storagePath,mime_type:file.type||null,file_size:file.size,uploaded_by:user?.id});
    if(rowError) {await client.storage.from("crm-attachments").remove([storagePath]);setError(rowError.message);}
    else {setMessage("Příloha byla bezpečně uložena.");await load();}
    setBusy(false);
  }

  async function downloadAttachment(item: Attachment) {
    const {data,error:e1}=await client.storage.from("crm-attachments").createSignedUrl(item.storage_path,60);
    if(e1) setError(e1.message); else if(data?.signedUrl) window.open(data.signedUrl,"_blank","noopener,noreferrer");
  }

  async function deleteAttachment(item: Attachment) {
    if(!window.confirm("Opravdu odstranit tuto přílohu?")) return;
    setBusy(true);
    const {error:e1}=await client.storage.from("crm-attachments").remove([item.storage_path]);
    if(e1) {setError(e1.message);setBusy(false);return;}
    const {error:e2}=await client.from("crm_attachments").delete().eq("id",item.id);
    if(e2) setError(e2.message); else {setMessage("Příloha byla odstraněna.");await load();}
    setBusy(false);
  }

  function downloadCalendar(task: Task) {
    if(!task.due_at) return;
    const start=new Date(task.due_at);
    const end=new Date(start.getTime()+30*60*1000);
    const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
    const escape=(v:string)=>v.split("\\").join("\\\\").split(";").join("\\;").split(",").join("\\,").split("\n").join("\\n");
    const content=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Mini CRM 001//CS","CALSCALE:GREGORIAN","BEGIN:VEVENT","UID:"+task.id+"@mini-crm-001","DTSTAMP:"+stamp(new Date()),"DTSTART:"+stamp(start),"DTEND:"+stamp(end),"SUMMARY:"+escape(task.title),"DESCRIPTION:"+escape(task.description??""),"END:VEVENT","END:VCALENDAR"].join("\r\n");
    const url=URL.createObjectURL(new Blob([content],{type:"text/calendar;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="mini-crm-ukol.ics";a.click();URL.revokeObjectURL(url);
  }

  function printQuote(q: Quote) {
    const inquiry=inquiries.find(i=>i.id===q.inquiry_id);
    const escape=(v:string)=>v.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]??ch));
    const win=window.open("","_blank");
    if(!win) {setError("Pro tisk povolte vyskakovací okna.");return;}
    const html="<!doctype html><html lang=\"cs\"><head><meta charset=\"utf-8\"><title>Nabídka "+escape(q.quote_number)+"</title><style>body{font:14px Arial,sans-serif;color:#17211d;max-width:760px;margin:50px auto;padding:0 24px}h1{font-size:28px}.line{border-top:1px solid #ddd;margin:25px 0}.total{font-size:24px;font-weight:bold;margin:24px 0}footer{margin-top:60px;color:#66746b;font-size:11px}@media print{button{display:none}}</style></head><body><small>MINI CRM 001 · CENOVÁ NABÍDKA</small><h1>"+escape(q.quote_number)+"</h1><p><b>Zákazník:</b> "+escape(inquiry?.customers.full_name??"")+"</p><p><b>E-mail:</b> "+escape(inquiry?.customers.email??"")+"</p><p><b>Předmět:</b> "+escape(inquiry?.service_type??"")+"</p><div class=\"line\"></div><p>"+escape(inquiry?.description??"")+"</p><div class=\"total\">Celkem: "+escape(money(Number(q.amount),q.currency))+"</div><p>Platnost do: "+escape(shortDate(q.valid_until))+"</p><p>"+escape(q.notes??"")+"</p><footer>Nezávazná cenová nabídka. Konečné podmínky budou potvrzeny samostatnou dohodou.</footer><button onclick=\"window.print()\">Tisk / Uložit jako PDF</button></body></html>";
    win.document.write(html);win.document.close();win.focus();
  }

  async function changeRole(profile: Profile, nextRole: string) {
    const {error:e1}=await client.rpc("set_crm_user_role",{p_user_id:profile.id,p_role:nextRole});
    if(e1) setError(e1.message); else {setMessage("Role uživatele byla změněna.");await load();}
  }

  const reportStages = statusOptions.map(stage => ({
    ...stage,
    count: inquiries.filter(i => i.status === stage.value).length,
    value: inquiries.filter(i => i.status === stage.value).reduce((sum,i) => sum + Number(i.estimated_value ?? 0),0),
    currencies: [...new Set(inquiries.filter(i => i.status === stage.value && i.estimated_value != null).map(i => i.currency ?? "CZK"))]
  }));
  const reportSources = Object.entries(inquiries.reduce<Record<string,number>>((acc,i) => {
    const source = (i.source ?? "web").trim() || "Neurčeno";
    acc[source] = (acc[source] ?? 0) + 1;
    return acc;
  },{})).sort((a,b) => b[1]-a[1]);
  const wonCount = inquiries.filter(i => i.status === "accepted" || i.status === "completed").length;
  const lostCount = inquiries.filter(i => i.status === "rejected").length;
  const closedCount = wonCount + lostCount;
  const winRate = closedCount ? Math.round(wonCount / closedCount * 100) : 0;
  const nowMs = Date.now();
  const dueFollowups = inquiries.filter(i => i.next_follow_up_at && new Date(i.next_follow_up_at).getTime() <= nowMs && !["accepted","completed","rejected"].includes(i.status));
  const lostReasons = Object.entries(inquiries.filter(i => i.status === "rejected" && i.lost_reason?.trim()).reduce<Record<string,number>>((acc,i) => {
    const reason = i.lost_reason!.trim();
    acc[reason] = (acc[reason] ?? 0) + 1;
    return acc;
  },{})).sort((a,b) => b[1]-a[1]).slice(0,8);

  const nav = [
    ["prehledy","Přehledy"],["zakazky","Zakázky"],["ukoly","Úkoly"],["komunikace","Komunikace"],["nabidky","Nabídky"],
    ["import","Import dat"],["prilohy","Přílohy"],["tym","Tým a role"],["audit","Historie změn"]
  ].filter(([key]) => (key!=="tym"||admin)&&(key!=="audit"||manager)&&(key!=="nabidky"||manager)&&(key!=="import"||manager)&&(key!=="prilohy"||manager));

  return <section className="crmOps">
    <div className="opsMetrics">
      <article><span>HODNOTA PIPELINE</span><strong>{pipelineText}</strong><small>Součet zadaných odhadů</small></article>
      <article><span>PŘIJATÉ ZAKÁZKY</span><strong>{wonText}</strong><small>Přijato a dokončeno</small></article>
      <article><span>OTEVŘENÉ ÚKOLY</span><strong>{openTasks}</strong><small>{overdueTasks} po termínu</small></article>
      <article><span>AKTIVNÍ NABÍDKY</span><strong>{quotes.filter(q=>q.status==="draft"||q.status==="sent").length}</strong><small>{quotes.length} celkem</small></article>
    </div>
    <nav className="opsTabs" aria-label="CRM moduly">{nav.map(([key,label])=><button key={key} className={tab===key?"active":""} onClick={()=>setTab(key)}>{label}</button>)}</nav>
    {message&&<p className="success">{message}</p>}{error&&<p className="error">{error}</p>}
    {tab==="prehledy"&&<div className="opsPanel">
      <div className="opsPanelHead"><div><p className="eyebrow">SALES ANALYTICS</p><h2>Obchodní přehledy</h2></div><span>Aktuální dostupná data</span></div>
      <div className="opsReportCards">
        <article><span>VŠECHNY POPTÁVKY</span><strong>{inquiries.length}</strong><small>V evidenci</small></article>
        <article><span>ÚSPĚŠNOST UZAVŘENÍ</span><strong>{winRate} %</strong><small>{wonCount} vyhraných z {closedCount} uzavřených</small></article>
        <article><span>ČEKÁ NA KONTAKT</span><strong>{dueFollowups.length}</strong><small>Termín kontaktu už nastal</small></article>
        <article><span>PO TERMÍNU</span><strong>{overdueTasks}</strong><small>Neuzavřené úkoly</small></article>
      </div>
      <div className="opsReportGrid">
        <section><h3>Poptávky podle stavu</h3><div className="opsReportList">{reportStages.map(stage=><div className="opsReportRow" key={stage.value}><span>{stage.label}</span><div className="opsReportTrack"><i style={{width:(inquiries.length?stage.count/inquiries.length*100:0)+"%"}}/></div><b>{stage.count}</b></div>)}</div></section>
        <section><h3>Zdroje poptávek</h3>{reportSources.length?<div className="opsReportList">{reportSources.map(([source,count])=><div className="opsReportRow" key={source}><span>{source}</span><div className="opsReportTrack"><i style={{width:(inquiries.length?count/inquiries.length*100:0)+"%"}}/></div><b>{count}</b></div>)}</div>:<p className="opsHelp">Zatím nejsou dostupné údaje o zdrojích.</p>}</section>
        <section><h3>Důvody zamítnutí</h3>{lostReasons.length?<div className="opsReportList">{lostReasons.map(([reason,count])=><div className="opsReportRow" key={reason}><span title={reason}>{reason}</span><div className="opsReportTrack"><i style={{width:(lostCount?count/lostCount*100:0)+"%"}}/></div><b>{count}</b></div>)}</div>:<p className="opsHelp">Důvody zamítnutí zatím nejsou vyplněné.</p>}</section>
        <section><h3>Kontakty po termínu</h3>{dueFollowups.length?<div className="opsReportList">{dueFollowups.slice(0,8).map(i=><div className="opsReportFollowup" key={i.id}><div><strong>{i.customers.full_name}</strong><small>{i.service_type}</small></div><span>{shortDate(i.next_follow_up_at??null)}</span></div>)}</div>:<p className="opsHelp">Žádný další kontakt není po termínu.</p>}</section>
      </div>
      <p className="opsHelp">Úspěšnost se počítá pouze z uzavřených poptávek (přijato, dokončeno, zamítnuto). Hodnoty v různých měnách se nesčítají do jedné částky. Přehled respektuje oprávnění přihlášeného uživatele.</p>
    </div>}
    {tab==="zakazky"&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">DEAL MANAGEMENT</p><h2>Obchodní údaje zakázky</h2></div><select value={selectedInquiry} onChange={e=>setSelectedInquiry(e.target.value)}>{inquiries.map(i=><option key={i.id} value={i.id}>{i.customers.full_name} · {i.service_type}</option>)}</select></div>
      {selected&&manager?<form className="opsForm" onSubmit={saveInquiry}>
        <label>Odhadovaná hodnota<input type="number" min="0" step="0.01" value={dealForm.estimated_value} onChange={e=>setDealForm({...dealForm,estimated_value:e.target.value})}/></label>
        <label>Měna<select value={dealForm.currency} onChange={e=>setDealForm({...dealForm,currency:e.target.value})}><option>CZK</option><option>EUR</option><option>USD</option><option>GBP</option></select></label>
        <label>Očekávané uzavření<input type="date" value={dealForm.expected_close_date} onChange={e=>setDealForm({...dealForm,expected_close_date:e.target.value})}/></label>
        <label>Další kontakt<input type="datetime-local" value={dealForm.next_follow_up_at} onChange={e=>setDealForm({...dealForm,next_follow_up_at:e.target.value})}/></label>
        <label>Zdroj poptávky<select value={dealForm.source} onChange={e=>setDealForm({...dealForm,source:e.target.value})}>{["web","telefon","e-mail","doporučení","sociální sítě","osobně","import","jiný"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Štítky (oddělené čárkou)<input value={dealForm.tags} onChange={e=>setDealForm({...dealForm,tags:e.target.value})} placeholder="VIP, urgentní, rekonstrukce"/></label>
        <label className="opsWide">Důvod zamítnutí<textarea value={dealForm.lost_reason} onChange={e=>setDealForm({...dealForm,lost_reason:e.target.value})} rows={2}/></label>
        <button className="primary" disabled={busy}>Uložit údaje zakázky</button>
      </form>:<p className="empty">{selected?"Zobrazení údajů zakázky. Úpravy jsou dostupné manažerům a administrátorům.":"Zatím nejsou evidované žádné poptávky."}</p>}
      <div className="opsTableWrap"><table className="opsTable"><thead><tr><th>ZÁKAZNÍK</th><th>HODNOTA</th><th>DALŠÍ KONTAKT</th><th>ZDROJ</th><th>ŠTÍTKY</th></tr></thead><tbody>{inquiries.map(i=><tr key={i.id}><td>{i.customers.full_name}</td><td>{i.estimated_value?money(Number(i.estimated_value),i.currency??"CZK"):"—"}</td><td>{shortDate(i.next_follow_up_at??null)}</td><td>{i.source??"web"}</td><td>{(i.tags??[]).join(", ")||"—"}</td></tr>)}</tbody></table></div>
    </div>}
    {tab==="ukoly"&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">FOLLOW-UP & REMINDERS</p><h2>Úkoly a připomínky</h2></div><span>{overdueTasks} po termínu</span></div>
      {manager&&<form className="opsForm" onSubmit={createTask}><label>Název úkolu<input required minLength={2} maxLength={180} value={taskForm.title} onChange={e=>setTaskForm({...taskForm,title:e.target.value})} placeholder="Zavolat zákazníkovi"/></label><label>Navázaná poptávka<select required value={taskForm.inquiry_id} onChange={e=>setTaskForm({...taskForm,inquiry_id:e.target.value})}><option value="" disabled>Vyberte poptávku</option>{inquiries.map(i=><option key={i.id} value={i.id}>{i.customers.full_name} · {i.service_type}</option>)}</select></label><label>Termín<input type="datetime-local" value={taskForm.due_at} onChange={e=>setTaskForm({...taskForm,due_at:e.target.value})}/></label><label>Priorita<select value={taskForm.priority} onChange={e=>setTaskForm({...taskForm,priority:e.target.value})}><option value="low">Nízká</option><option value="normal">Normální</option><option value="high">Vysoká</option><option value="urgent">Urgentní</option></select></label><label>Přiřadit uživateli<select value={taskForm.assigned_to} onChange={e=>setTaskForm({...taskForm,assigned_to:e.target.value})}><option value="">Nepřiřazeno</option>{profiles.filter(p=>p.role!=="user").map(p=><option key={p.id} value={p.id}>{p.email}</option>)}</select></label><label>Popis<input value={taskForm.description} onChange={e=>setTaskForm({...taskForm,description:e.target.value})} placeholder="Co je potřeba udělat?"/></label><button className="primary" disabled={busy}>Přidat úkol</button></form>}
      <div className="opsTaskList">{tasks.map(t=><article key={t.id} className={"opsTask "+(t.due_at&&new Date(t.due_at)<new Date()&&t.status!=="done"?"overdue":"")}><div><strong>{t.title}</strong><p>{inquiries.find(i=>i.id===t.inquiry_id)?.customers.full_name??"Bez zákazníka"} · {t.description??"Bez popisu"}</p><small>{t.due_at?shortDate(t.due_at):"Bez termínu"} · Priorita: {t.priority}</small></div><div><span className={"taskState "+t.status}>{t.status==="done"?"Hotovo":t.status==="in_progress"?"Probíhá":t.status==="cancelled"?"Zrušeno":"Otevřeno"}</span>{t.due_at&&<button className="ghost" type="button" onClick={()=>downloadCalendar(t)}>Kalendář</button>}<select value={t.status} onChange={e=>void changeTask(t,{status:e.target.value})}><option value="open">Otevřeno</option><option value="in_progress">Probíhá</option><option value="done">Hotovo</option><option value="cancelled">Zrušeno</option></select></div></article>)}{!tasks.length&&<p className="empty">Zatím žádné úkoly.</p>}</div>
    </div>}
    {tab==="komunikace"&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">CUSTOMER TIMELINE</p><h2>Historie komunikace</h2></div><span>{activities.length} záznamů</span></div><form className="opsForm" onSubmit={createActivity}><label>Pop­távka<select required value={activityForm.inquiry_id} onChange={e=>setActivityForm({...activityForm,inquiry_id:e.target.value})}><option value="" disabled>Vyberte poptávku</option>{inquiries.map(i=><option key={i.id} value={i.id}>{i.customers.full_name} · {i.service_type}</option>)}</select></label><label>Typ<select value={activityForm.channel} onChange={e=>setActivityForm({...activityForm,channel:e.target.value})}><option value="note">Poznámka</option><option value="call">Telefonát</option><option value="email">E-mail</option><option value="meeting">Schůzka</option><option value="sms">SMS</option><option value="other">Jiné</option></select></label><label>Směr<select value={activityForm.direction} onChange={e=>setActivityForm({...activityForm,direction:e.target.value})}><option value="internal">Interní</option><option value="inbound">Příchozí</option><option value="outbound">Odchozí</option></select></label><label>Předmět<input value={activityForm.subject} onChange={e=>setActivityForm({...activityForm,subject:e.target.value})} placeholder="Např. domluva prohlídky"/></label><label className="opsWide">Záznam<textarea required minLength={1} maxLength={10000} rows={3} value={activityForm.body} onChange={e=>setActivityForm({...activityForm,body:e.target.value})} placeholder="Co se řešilo a jaký je další krok?"/></label><button className="primary" disabled={busy}>Uložit záznam</button></form><div className="opsTimeline">{activities.map(a=><article key={a.id}><span className="timelineDot"/><div><strong>{a.subject||({note:"Poznámka",call:"Telefonát",email:"E-mail",meeting:"Schůzka",sms:"SMS"} as Record<string,string>)[a.channel]||a.channel}</strong><small>{inquiries.find(i=>i.id===a.inquiry_id)?.customers.full_name??"Interní"} · {shortDate(a.occurred_at)} · {a.direction}</small><p>{a.body}</p></div></article>)}</div></div>}
    {tab==="nabidky"&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">QUOTATIONS</p><h2>Cenové nabídky</h2></div><span>{quotes.length} celkem</span></div><form className="opsForm" onSubmit={createQuote}><label>Zakázka<select required value={quoteForm.inquiry_id} onChange={e=>setQuoteForm({...quoteForm,inquiry_id:e.target.value})}><option value="">Vyberte poptávku</option>{inquiries.map(i=><option key={i.id} value={i.id}>{i.customers.full_name} · {i.service_type}</option>)}</select></label><label>Cena<input required type="number" min="0" step="0.01" value={quoteForm.amount} onChange={e=>setQuoteForm({...quoteForm,amount:e.target.value})}/></label><label>Měna<select value={quoteForm.currency} onChange={e=>setQuoteForm({...quoteForm,currency:e.target.value})}><option>CZK</option><option>EUR</option><option>USD</option><option>GBP</option></select></label><label>Platnost do<input type="date" value={quoteForm.valid_until} onChange={e=>setQuoteForm({...quoteForm,valid_until:e.target.value})}/></label><label className="opsWide">Poznámka<textarea rows={2} value={quoteForm.notes} onChange={e=>setQuoteForm({...quoteForm,notes:e.target.value})}/></label><button className="primary" disabled={busy}>Vytvořit nabídku</button></form><div className="opsTableWrap"><table className="opsTable"><thead><tr><th>ČÍSLO</th><th>ZÁKAZNÍK</th><th>CENA</th><th>PLATNOST</th><th>STAV</th><th>AKCE</th></tr></thead><tbody>{quotes.map(q=><tr key={q.id}><td>{q.quote_number}</td><td>{inquiries.find(i=>i.id===q.inquiry_id)?.customers.full_name??"—"}</td><td>{money(Number(q.amount),q.currency)}</td><td>{shortDate(q.valid_until)}</td><td>{q.status}</td><td><button className="ghost" type="button" onClick={()=>printQuote(q)}>Tisk / PDF</button> <select value={q.status} onChange={async e=>{const {error:e1}=await client.from("crm_quotes").update({status:e.target.value,...(e.target.value==="sent"?{sent_at:new Date().toISOString()}:["accepted","rejected"].includes(e.target.value)?{decided_at:new Date().toISOString()}:{})}).eq("id",q.id);if(e1)setError(e1.message);else await load();}}><option value="draft">Koncept</option><option value="sent">Odesláno</option><option value="accepted">Přijato</option><option value="rejected">Zamítnuto</option><option value="expired">Vypršelo</option></select></td></tr>)}</tbody></table></div></div>}
    {tab==="prilohy"&&manager&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">PRIVATE DOCUMENTS</p><h2>Přílohy zakázek</h2></div><span>{attachments.length} souborů</span></div><label>Zakázka<select value={selectedInquiry} onChange={e=>setSelectedInquiry(e.target.value)}>{inquiries.map(i=><option key={i.id} value={i.id}>{i.customers.full_name} · {i.service_type}</option>)}</select></label><p className="opsHelp">Soukromé soubory do 10 MB: PDF, Word, obrázky a textové dokumenty. Přístup je omezen na manažery a administrátory.</p><label className="fileDrop">Nahrát přílohu<input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt" disabled={busy||!selectedInquiry} onChange={e=>void uploadAttachment(e.target.files?.[0])}/></label><div className="opsTableWrap"><table className="opsTable"><thead><tr><th>SOUBOR</th><th>VELIKOST</th><th>NAHRÁNO</th><th>AKCE</th></tr></thead><tbody>{attachments.filter(a=>a.inquiry_id===selectedInquiry).map(a=><tr key={a.id}><td>{a.file_name}</td><td>{(a.file_size/1024/1024).toFixed(2)} MB</td><td>{shortDate(a.created_at)}</td><td><button className="ghost" type="button" onClick={()=>void downloadAttachment(a)}>Otevřít</button> <button className="ghost dangerText" type="button" onClick={()=>void deleteAttachment(a)}>Smazat</button></td></tr>)}</tbody></table></div></div>}
    {tab==="import"&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">DATA MIGRATION</p><h2>Import poptávek z CSV</h2></div><span>Max. 500 řádků</span></div><p className="opsHelp">Nahrajte CSV z Excelu. Podporujeme oddělovač středník nebo čárku, české i anglické názvy sloupců. Povinné sloupce: Jméno, E-mail, Služba a Popis. Zákazníci se stejným e-mailem se sloučí.</p><label className="fileDrop">Vybrat CSV soubor<input type="file" accept=".csv,text/csv" disabled={busy} onChange={e=>void importFile(e.target.files?.[0])}/></label>{importSummary&&<p className="success">{importSummary}</p>}
      {pendingImportRows.length>0&&<div className="opsImportPreview">
        <p><strong>{pendingImportRows.length} řádků připraveno k importu.</strong> Zkontrolujte náhled před uložením.</p>
        {duplicateImportEmails.length>0&&<p className="opsImportWarning">Pozor: {duplicateImportEmails.length} e-mailových adres se v souboru opakuje. Každý řádek vytvoří samostatnou poptávku; zákaznický kontakt se sloučí podle e-mailu.</p>}
        <div className="opsTableWrap"><table className="opsTable"><thead><tr><th>JMÉNO</th><th>E-MAIL</th><th>SLUŽBA</th><th>STAV</th><th>HODNOTA</th></tr></thead><tbody>{pendingImportRows.slice(0,10).map((row,index)=><tr key={index}><td>{row.full_name}</td><td>{row.email}</td><td>{row.service_type}</td><td>{statusOptions.find(option=>option.value===row.status)?.label??"Nová poptávka"}</td><td>{row.estimated_value||"—"} {row.currency||"CZK"}</td></tr>)}</tbody></table></div>
        {pendingImportRows.length>10&&<p className="opsHelp">Zobrazeno prvních 10 z {pendingImportRows.length} řádků.</p>}
        <div className="opsImportActions"><button className="primary" type="button" disabled={busy} onClick={()=>void confirmImport()}>Potvrdit import {pendingImportRows.length} poptávek</button><button className="ghost" type="button" disabled={busy} onClick={()=>{setPendingImportRows([]);setDuplicateImportEmails([]);setImportSummary("Import byl zrušen.");}}>Zrušit</button></div>
      </div>}
    </div>}
    {tab==="tym"&&admin&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">ACCESS CONTROL</p><h2>Uživatelé a role</h2></div><span>{profiles.length} účtů</span></div><p className="opsHelp">Role určují přístup do CRM. Změny rolí může provádět pouze administrátor. Nový účet musí být nejprve vytvořen v Supabase Auth.</p><div className="opsTableWrap"><table className="opsTable"><thead><tr><th>E-MAIL</th><th>ROLE</th><th>ZMĚNIT ROLI</th></tr></thead><tbody>{profiles.map(p=><tr key={p.id}><td>{p.email}</td><td>{p.role}</td><td><select value={p.role} onChange={e=>void changeRole(p,e.target.value)}><option value="admin">Administrátor</option><option value="manager">Manažer</option><option value="worker">Pracovník</option><option value="user">Bez přístupu</option></select></td></tr>)}</tbody></table></div></div>}
    {tab==="audit"&&manager&&<div className="opsPanel"><div className="opsPanelHead"><div><p className="eyebrow">SECURITY & TRACEABILITY</p><h2>Historie změn</h2></div><span>Posledních {audit.length} událostí</span></div><div className="opsTableWrap"><table className="opsTable"><thead><tr><th>ČAS</th><th>OBJEKT</th><th>AKCE</th><th>ID ZÁZNAMU</th><th>UŽIVATEL</th></tr></thead><tbody>{audit.map(a=><tr key={a.id}><td>{shortDate(a.occurred_at)}</td><td>{a.entity_type}</td><td>{a.action}</td><td>{a.entity_id}</td><td>{profiles.find(p=>p.id===a.actor_id)?.email??"Systém / neznámý"}</td></tr>)}</tbody></table></div></div>}
  </section>;
}
