"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import TurnstileWidget from "../components/TurnstileWidget";
import CrmOperations from "../components/CrmOperations";

type Status = "new" | "contacted" | "offer_sent" | "accepted" | "completed" | "rejected";
type Customer = { id: string; full_name: string; company: string | null; email: string; phone: string | null };
type Inquiry = { id: string; customer_id: string; service_type: string; description: string; status: Status; created_at: string; updated_at: string; last_contacted_at: string | null; estimated_value?: number | null; currency?: string; expected_close_date?: string | null; next_follow_up_at?: string | null; source?: string; tags?: string[]; lost_reason?: string | null; customers: Customer };
const statuses: { value: Status; label: string }[] = [
  { value: "new", label: "Nová poptávka" }, { value: "contacted", label: "Kontaktován" },
  { value: "offer_sent", label: "Nabídka odeslána" }, { value: "accepted", label: "Přijato" },
  { value: "completed", label: "Dokončeno" }, { value: "rejected", label: "Zamítnuto" },
];
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
let client: SupabaseClient | null = null;
function db() { if (!supabaseUrl || !supabaseKey) throw new Error("Aplikace není nakonfigurována. Chybí Supabase proměnné."); return client ??= createClient(supabaseUrl, supabaseKey); }
function date(value: string) { return new Intl.DateTimeFormat("cs-CZ", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function escapeCsv(value: unknown) { const s = String(value ?? ""); const safe = /^\s*[-=+@]/.test(s) ? "'" + s : s; return '"' + safe.replaceAll('"', '""') + '"'; }

export default function Home() {
  const [mode, setMode] = useState<"public" | "login" | "admin" | "recover">("public");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [userRole, setUserRole] = useState("user");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [form, setForm] = useState({ full_name: "", company: "", email: "", phone: "", service_type: "", description: "" });
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  const handleTurnstileToken = useCallback((token: string) => setTurnstileToken(token), []);

  useEffect(() => {
    try {
      const supa = db();
      supa.auth.getSession().then(async ({ data }) => {
        if (data.session) {
          if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) setMode("recover");
          else await enterAdmin();
        }
      });
      const { data: listener } = supa.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          setMode("recover"); setError(""); setNotice("Ověření proběhlo. Zadejte nové heslo.");
          return;
        }
        if (!session) { setMode("public"); setInquiries([]); setUserRole("user"); }
      });
      return () => listener.subscription.unsubscribe();
    } catch (e) { setError(e instanceof Error ? e.message : "Chyba konfigurace."); }
  }, []);

  async function enterAdmin() {
    const supa = db();
    const { data: userResult, error: userError } = await supa.auth.getUser();
    if (userError || !userResult.user) {
      await supa.auth.signOut();
      setError("Přihlášení vypršelo. Přihlaste se znovu.");
      setMode("login");
      return;
    }
    const { data: profile, error: roleError } = await supa
      .from("profiles")
      .select("id,role")
      .eq("id", userResult.user.id)
      .maybeSingle();
    if (roleError || !profile || !["admin","manager","worker"].includes(profile.role)) {
      await supa.auth.signOut();
      setError("Tento účet nemá administrátorská oprávnění.");
      setMode("login");
      return;
    }
    setUserRole(profile.role); setError(""); setMode("admin"); await loadInquiries();
  }

  async function loadInquiries() {
    setBusy(true);
    const { data, error: loadError } = await db().from("inquiries")
      .select("id,customer_id,service_type,description,status,created_at,updated_at,last_contacted_at,estimated_value,currency,expected_close_date,next_follow_up_at,source,tags,lost_reason,customers(id,full_name,company,email,phone)")
      .order("created_at", { ascending: false });
    setBusy(false);
    if (loadError) { setError(loadError.message); return; }
    setInquiries((data ?? []) as unknown as Inquiry[]);
  }

  async function submitInquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setNotice("");
    if (!turnstileToken) { setError("Dokončete ověření proti spamu před odesláním."); return; }
    setBusy(true);
    try {
      const { data, error: submitError } = await db().rpc("submit_inquiry", {
        p_full_name: form.full_name, p_company: form.company, p_email: form.email,
        p_phone: form.phone, p_service_type: form.service_type, p_description: form.description,
        p_turnstile_token: turnstileToken,
      });
      if (submitError) throw submitError;
      if (data === null) throw new Error("Z této e-mailové adresy lze odeslat nejvýše 3 poptávky během 15 minut. Zkuste to později.");
      setForm({ full_name: "", company: "", email: "", phone: "", service_type: "", description: "" });
      setTurnstileToken("");
      setTurnstileReset(value => value + 1);
      setNotice("Děkujeme. Vaše poptávka byla úspěšně odeslána. Brzy se vám ozveme.");
    } catch (e) { setError(e instanceof Error ? e.message : "Poptávku se nepodařilo odeslat."); }
    setBusy(false);
  }

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const { error: loginError } = await db().auth.signInWithPassword({ email, password });
    if (loginError) { setError("Přihlášení se nezdařilo. Zkontrolujte e-mail a heslo."); setBusy(false); return; }
    await enterAdmin(); setBusy(false);
  }

  async function sendPasswordReset() {
    setError(""); setNotice("");
    if (!email.trim()) { setError("Nejprve zadejte e-mail admin účtu."); return; }
    setBusy(true);
    try {
      const { error: resetError } = await db().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (resetError) throw resetError;
      setNotice("Odkaz pro změnu hesla jsme odeslali na zadaný e-mail. Otevřete ho na tomto zařízení.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resetovací e-mail se nepodařilo odeslat.");
    } finally { setBusy(false); }
  }

  async function saveNewPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setNotice("");
    if (newPassword.length < 10) { setError("Nové heslo musí mít alespoň 10 znaků."); return; }
    if (newPassword !== confirmPassword) { setError("Zadaná hesla se neshodují."); return; }
    setBusy(true);
    try {
      const { error: updateError } = await db().auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      await db().auth.signOut();
      setPassword(""); setNewPassword(""); setConfirmPassword("");
      setMode("login");
      setNotice("Heslo bylo změněno. Nyní se přihlaste novým heslem.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nové heslo se nepodařilo uložit.");
    } finally { setBusy(false); }
  }

  async function updateStatus(id: string, status: Status) {
    const { error: updateError } = await db().from("inquiries").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    if (updateError) setError(updateError.message); else await loadInquiries();
  }

  async function recordContact(item: Inquiry) {
    const { error: updateError } = await db().from("inquiries").update({ last_contacted_at: new Date().toISOString() }).eq("id", item.id);
    if (updateError) setError(updateError.message); else await loadInquiries();
  }

  async function deleteInquiry(item: Inquiry) {
    if (!window.confirm("Opravdu chcete tuto poptávku trvale smazat?")) return;
    const { error: deleteError } = await db().from("inquiries").delete().eq("id", item.id);
    if (deleteError) { setError(deleteError.message); return; }
    const { count } = await db().from("inquiries").select("id", { count: "exact", head: true }).eq("customer_id", item.customer_id);
    if (count === 0) await db().from("customers").delete().eq("id", item.customer_id);
    await loadInquiries();
  }

  async function updateCustomer(item: Inquiry) {
    const name = window.prompt("Jméno a příjmení:", item.customers.full_name);
    if (name === null) return;
    const emailValue = window.prompt("E-mail:", item.customers.email);
    if (emailValue === null) return;
    const phone = window.prompt("Telefon:", item.customers.phone ?? "");
    if (phone === null) return;
    const company = window.prompt("Společnost:", item.customers.company ?? "");
    if (company === null) return;
    const { error: updateError } = await db().from("customers").update({
      full_name: name.trim(), email: emailValue.trim().toLowerCase(), phone: phone.trim() || null,
      company: company.trim() || null, updated_at: new Date().toISOString(),
    }).eq("id", item.customer_id);
    if (updateError) setError(updateError.message); else await loadInquiries();
  }

  function exportExcel() {
    const headers = ["Datum", "Jméno", "Společnost", "E-mail", "Telefon", "Služba", "Popis", "Stav", "Hodnota", "Měna", "Další kontakt", "Termín uzavření", "Zdroj", "Štítky", "Důvod zamítnutí"];
    const rows = filtered.map(i => [
      date(i.created_at), i.customers.full_name, i.customers.company ?? "",
      i.customers.email, i.customers.phone ?? "", i.service_type, i.description,
      statuses.find(s => s.value === i.status)?.label ?? i.status, i.estimated_value ?? "", i.currency ?? "CZK",
      i.next_follow_up_at ?? "", i.expected_close_date ?? "", i.source ?? "web",
      (i.tags ?? []).join(", "), i.lost_reason ?? "",
    ]);
    const xml = (value: unknown) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
    const cell = (value: unknown, style = "Cell") =>
      `<Cell ss:StyleID="${style}"><Data ss:Type="String">${xml(value)}</Data></Cell>`;
    const allRows = [
      `<Row ss:AutoFitHeight="0" ss:Height="30">${headers.map(h => cell(h, "Header")).join("")}</Row>`,
      ...rows.map(row => `<Row ss:AutoFitHeight="1">${row.map(v => cell(v, "Cell")).join("")}</Row>`),
    ].join("");
    const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Center"/><Font ss:FontName="Aptos" ss:Size="10"/></Style>
  <Style ss:ID="Header"><Alignment ss:Vertical="Center" ss:WrapText="1"/><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#243447" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#152232"/></Borders></Style>
  <Style ss:ID="Cell"><Alignment ss:Vertical="Top" ss:WrapText="1"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D8DEE7"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E6EAF0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E6EAF0"/></Borders></Style>
 </Styles>
 <Worksheet ss:Name="Poptávky">
  <Table ss:ExpandedColumnCount="15" ss:ExpandedRowCount="${rows.length + 1}" x:FullColumns="1" x:FullRows="1">
   <Column ss:Width="125"/><Column ss:Width="150"/><Column ss:Width="150"/><Column ss:Width="190"/>
   <Column ss:Width="115"/><Column ss:Width="145"/><Column ss:Width="300"/><Column ss:Width="140"/><Column ss:Width="110"/><Column ss:Width="60"/><Column ss:Width="140"/><Column ss:Width="120"/><Column ss:Width="110"/><Column ss:Width="160"/><Column ss:Width="220"/>
   ${allRows}
  </Table>
  <AutoFilter x:Range="R1C1:R${rows.length + 1}C15"/>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <FreezePanes/><FrozenNoSplit/><SplitHorizontal>1</SplitHorizontal><TopRowBottomPane>1</TopRowBottomPane><ActivePane>2</ActivePane>
  </WorksheetOptions>
 </Worksheet>
</Workbook>`;
    const blob = new Blob(["\uFEFF", workbook], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "mini-crm-poptavky.xls"; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    const rows = [["Datum","Jméno","Společnost","E-mail","Telefon","Služba","Popis","Stav","Hodnota","Měna","Další kontakt","Termín uzavření","Zdroj","Štítky","Důvod zamítnutí"],
      ...filtered.map(i => [date(i.created_at),i.customers.full_name,i.customers.company,i.customers.email,i.customers.phone,i.service_type,i.description,statuses.find(s=>s.value===i.status)?.label,i.estimated_value,i.currency,i.next_follow_up_at??"",i.expected_close_date,i.source,(i.tags??[]).join(", "),i.lost_reason])];
    const csv = "\uFEFF" + rows.map(row => row.map(escapeCsv).join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "mini-crm-poptavky.csv"; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const filtered = useMemo(() => inquiries.filter(i => {
    const matchStatus = filter === "all" || i.status === filter;
    const q = search.trim().toLocaleLowerCase("cs");
    const haystack = [i.customers.full_name,i.customers.company,i.customers.email,i.customers.phone,i.service_type,i.description].filter(Boolean).join(" ").toLocaleLowerCase("cs");
    return matchStatus && (!q || haystack.includes(q));
  }), [inquiries, filter, search]);
  const active = inquiries.filter(i => ["contacted","offer_sent","accepted"].includes(i.status)).length;
  const completed = inquiries.filter(i => i.status === "completed").length;

  return <main className="shell">
    <header className="topbar"><Link className="brand" href="/" onClick={()=>{setMode("public");setError("");setNotice("");}}><span className="brandMark">M</span><span>mini<span className="brandLight">CRM</span><small>001 / CUSTOMER WORKSPACE</small></span></Link><div className="topActions"><span className="live"><i/> SYSTÉM ONLINE</span>{mode === "admin" ? <button className="ghost" onClick={async()=>{await db().auth.signOut();setMode("public");setUserRole("user");}}>Odhlásit</button> : <button className="ghost" onClick={()=>{setMode("login");setError("");}}>Administrace ↗</button>}</div></header>
    {mode === "public" && <section className="hero"><div className="heroCopy"><p className="eyebrow">JEDNODUŠE. PŘEHLEDNĚ. POD KONTROLOU.</p><h1>Dobré projekty<br/><em>začínají rozhovorem.</em></h1><p className="intro">Popište nám, co potřebujete. Vaši poptávku bezpečně zaevidujeme a ozveme se vám s dalším postupem.</p><div className="trust"><span>01 / Přímé zadání</span><span>02 / Rychlá reakce</span><span>03 / Osobní přístup</span></div></div><div className="formPanel"><div className="panelHead"><div><p className="eyebrow">NOVÁ POPTÁVKA</p><h2>Řekněte nám o projektu</h2></div><span className="step">01 — 06</span></div><form onSubmit={submitInquiry} className="formGrid">
      <label>Jméno a příjmení *<input required minLength={2} maxLength={120} value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} placeholder="Jan Novák"/></label>
      <label>Společnost<input maxLength={160} value={form.company} onChange={e=>setForm({...form,company:e.target.value})} placeholder="Název společnosti"/></label>
      <label>E-mail *<input required type="email" maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="jan@email.cz"/></label>
      <label>Telefon<input type="tel" maxLength={40} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+420 000 000 000"/></label>
      <label className="full">Typ služby *<select required value={form.service_type} onChange={e=>setForm({...form,service_type:e.target.value})}><option value="">Vyberte službu</option>{["Konzultace","Realizace projektu","Technické řešení","Servis a podpora","Jiné"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="full">Popis projektu *<textarea required minLength={10} maxLength={5000} rows={4} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Co potřebujete vyřešit? Přidejte důležité informace…"/></label>
      <div className="full"><TurnstileWidget siteKey={turnstileSiteKey} onToken={handleTurnstileToken} resetKey={turnstileReset}/>{!turnstileSiteKey && <p className="error">Ochrana formuláře není nakonfigurována. Odeslání je dočasně vypnuté.</p>}</div>
      <div className="full submitRow"><span>* Povinné údaje</span><button className="primary" disabled={busy || !turnstileToken || !turnstileSiteKey}>{busy ? "Odesílám…" : "Odeslat poptávku"} <b>↗</b></button></div>
    </form>{notice && <p className="success">{notice}</p>}{error && <p className="error">{error}</p>}<p className="privacy">Odesláním berete na vědomí zpracování údajů za účelem vyřízení poptávky. Podrobnosti najdete v <Link href="/ochrana-osobnich-udaju">zásadách ochrany osobních údajů</Link>.</p></div></section>}
    {mode === "login" && <section className="loginWrap"><div className="loginCard"><p className="eyebrow">RESTRICTED ACCESS / 001</p><h1>Vítejte zpět.</h1><p className="muted">Přihlášení do zabezpečené administrace.</p><form onSubmit={login}><label>E-mail<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@firma.cz"/></label><label>Heslo<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••••"/></label><button className="primary wide" disabled={busy}>{busy?"Ověřuji…":"Přihlásit se ↗"}</button></form><button className="textButton" type="button" disabled={busy} onClick={sendPasswordReset}>Zapomněli jste heslo? Poslat odkaz e-mailem</button>{error&&<p className="error">{error}</p>}{notice&&<p className="success">{notice}</p>}<button className="textButton" onClick={()=>{setMode("public");setError("");setNotice("");}}>← Zpět na formulář</button></div></section>}
    {mode === "recover" && <section className="loginWrap"><div className="loginCard"><p className="eyebrow">SECURE PASSWORD RESET / 001</p><h1>Nové heslo.</h1><p className="muted">Zadejte nové heslo k administrátorskému účtu.</p><form onSubmit={saveNewPassword}><label>Nové heslo<input type="password" required minLength={10} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Alespoň 10 znaků"/></label><label>Potvrzení nového hesla<input type="password" required minLength={10} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Zopakujte nové heslo"/></label><button className="primary wide" disabled={busy}>{busy?"Ukládám…":"Uložit nové heslo ↗"}</button></form>{error&&<p className="error">{error}</p>}{notice&&<p className="success">{notice}</p>}</div></section>}
    {mode === "admin" && <section className="dashboard"><div className="dashTitle"><div><p className="eyebrow">OVERVIEW / CUSTOMER OPERATIONS</p><h1>Dashboard<span>.</span></h1><p className="muted">Přehled poptávek a vztahů se zákazníky.</p></div><div className="exportActions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="primary" onClick={exportExcel}>↓ Export Excel</button><button className="ghost" onClick={exportCsv}>Export CSV</button></div></div><CrmOperations client={db()} inquiries={inquiries} role={userRole} onRefresh={loadInquiries}/><div className="stats"><article><span>CELKEM POPTÁVEK</span><strong>{inquiries.length}</strong><small>Všechny evidované</small></article><article><span>NOVÉ POPTÁVKY</span><strong>{inquiries.filter(i=>i.status==="new").length}</strong><small>Čekají na reakci</small></article><article><span>AKTIVNÍ OBCHODY</span><strong>{active}</strong><small>Kontakt / nabídka / přijetí</small></article><article><span>DOKONČENO</span><strong>{completed}</strong><small>Uzavřené zakázky</small></article></div><section className="recentPanel"><div className="recentHeading"><div><p className="eyebrow">LATEST ACTIVITY</p><h2>Posledních 5 poptávek</h2></div><span>NEJNOVĚJŠÍ</span></div>{inquiries.slice(0,5).length===0?<p className="recentEmpty">Zatím zde nejsou žádné poptávky.</p>:<div className="recentList">{inquiries.slice(0,5).map(i=><article className="recentItem" key={i.id}><div className="recentPerson"><strong>{i.customers.full_name}</strong><small>{i.service_type} · {date(i.created_at)}</small></div><span className={"recentStatus status-"+i.status}>{statuses.find(s=>s.value===i.status)?.label}</span></article>)}</div>}</section><div className="tablePanel"><div className="tableHead"><div><p className="eyebrow">PIPELINE / LIVE DATA</p><h2>Poptávky <span>{filtered.length}</span></h2></div><button className="ghost" onClick={loadInquiries}>↻ Obnovit</button></div><div className="filters"><input aria-label="Hledat" placeholder="Hledat zákazníka, e-mail, službu…" value={search} onChange={e=>setSearch(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Všechny stavy</option>{statuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></div><div className="tableScroll"><table><thead><tr><th>ZÁKAZNÍK</th><th>SLUŽBA</th><th>DATUM</th><th>STAV</th><th>AKCE</th></tr></thead><tbody>{filtered.map(i=><tr key={i.id}><td><strong>{i.customers.full_name}</strong><small>{i.customers.company || i.customers.email}</small></td><td>{i.service_type}<small className="description">{i.description}</small></td><td>{date(i.created_at)}{i.last_contacted_at && <small>Kontakt: {date(i.last_contacted_at)}</small>}</td><td><select className={"statusSelect status-"+i.status} value={i.status} onChange={e=>updateStatus(i.id,e.target.value as Status)}>{statuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></td><td><div className="actions"><button title="Zaznamenat poslední komunikaci pro retenční lhůtu" onClick={()=>recordContact(i)}>Zapsat kontakt</button><button title="Upravit zákazníka" onClick={()=>updateCustomer(i)}>Upravit</button><button title="Smazat poptávku" className="dangerText" onClick={()=>deleteInquiry(i)}>Smazat</button></div></td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty">{busy?"Načítám data…":"Žádné poptávky neodpovídají filtru."}</div>}</div></div><p className="dashFoot">Zobrazeno {filtered.length} z {inquiries.length} záznamů · Poslední aktualizace při načtení dat</p>{error&&<p className="error">{error}</p>}</section>}
    <footer><span>MINI CRM 001 · Lukáš Huk · IČO 74978578 · <a href="mailto:kristianstipak@gmail.com">kristianstipak@gmail.com</a></span><span className="footerLegal"><Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link><Link href="/cookies">Cookies</Link><Link href="/podminky">Podmínky</Link><button type="button" onClick={()=>window.dispatchEvent(new Event("mini-crm-open-cookie-notice"))}>Nastavení soukromí</button></span><span>SECURE WORKSPACE</span></footer>
  </main>;
}
