import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Film, Globe2, Layers3, LockKeyhole, Menu, X, LogOut, Plus, UploadCloud, Users, Handshake, Newspaper, FolderKanban, LayoutDashboard, MessageCircle, Phone, Instagram, Youtube, Music2 } from "lucide-react";
import { supabase, supabaseConfigured } from "./lib/supabase";

const sections = [
  { key: "sponsors", label: "Sponsors", table: "sponsors", icon: Handshake, fields: [{name:"name",label:"Sponsor name",required:true},{name:"website_url",label:"Website URL",type:"url"},{name:"description",label:"Short description"}], media:"logo_url" },
  { key: "team", label: "Team", table: "team_members", icon: Users, fields: [{name:"full_name",label:"Full name",required:true},{name:"position",label:"Position",required:true},{name:"department",label:"Department"},{name:"bio",label:"Short bio"}], media:"photo_url" },
  { key: "projects", label: "Films & projects", table: "projects", icon: Film, fields: [{name:"title",label:"Title",required:true},{name:"category",label:"Category (film, service, project)"},{name:"status",label:"Status"},{name:"summary",label:"Film brief (about 8–10 lines)",type:"textarea",required:true}], media:"poster_url" },
  { key: "news", label: "News", table: "company_updates", icon: Newspaper, fields: [{name:"title",label:"Headline",required:true},{name:"summary",label:"Short summary"},{name:"body",label:"Full story",type:"textarea"}], media:"image_url" }
];

const FilmScene = lazy(() => import("./FilmScene.jsx"));
function Brand(){return <a className="brand" href="#home"><img className="brand-logo" src="./knight%20logo.png" alt="2944KNIGHT LTD logo"/><span>2944KNIGHT<small>LIMITED</small></span></a>}

export default function App() {
  const [menuOpen,setMenuOpen]=useState(false), [loginOpen,setLoginOpen]=useState(false);
  const [sceneReady,setSceneReady]=useState(false);
  useEffect(()=>{const timer=window.setTimeout(()=>setSceneReady(true),1800);return ()=>window.clearTimeout(timer);},[]);
  const [email,setEmail]=useState(""), [password,setPassword]=useState(""), [notice,setNotice]=useState("");
  const [authMode,setAuthMode]=useState("signin");
  const [signup,setSignup]=useState({full_name:"",phone:"",country:"Rwanda",department:"",position:"",requested_access:"staff",organization:""});
  const [session,setSession]=useState(null), [profile,setProfile]=useState(null), [active,setActive]=useState("sponsors");
  const [records,setRecords]=useState({sponsors:[],team:[],projects:[],news:[]});
  const [tasks,setTasks]=useState([]),[staff,setStaff]=useState([]);
  const [aiApprovals,setAiApprovals]=useState([]),[aiBusy,setAiBusy]=useState(false),[aiStatus,setAiStatus]=useState("");
  const [dailyReports,setDailyReports]=useState([]),[dailyBusy,setDailyBusy]=useState(false);
  const [accessRequests,setAccessRequests]=useState([]),[myAccessRequest,setMyAccessRequest]=useState(null),[sharedProjects,setSharedProjects]=useState([]);
  const [accessForm,setAccessForm]=useState({requested_access:"community",organization:"",message:""}),[shareWithCommunity,setShareWithCommunity]=useState(false);
  const [taskForm,setTaskForm]=useState({title:"",description:"",assigned_to:"",department:"",due_date:""});
  const [form,setForm]=useState({}), [file,setFile]=useState(null), [busy,setBusy]=useState(false);
  const canManage = ["ceo","admin"].includes(profile?.role);

  useEffect(()=>{ if(!supabaseConfigured)return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s)); return ()=>subscription.unsubscribe(); },[]);
  useEffect(()=>{ if(!session){setProfile(null);setTasks([]);return;} supabase.from("profiles").select("full_name,role,department,position").eq("id",session.user.id).single().then(({data,error})=>{setProfile(data); if(error)setNotice("Your account is signed in, but its company role is not configured yet.");}); },[session]);
  async function loadDailyReports(){if(!session||!canManage)return;const {data,error}=await supabase.from("ai_department_daily_reports").select("*").order("report_date",{ascending:false}).order("department").limit(40);if(error){setAiStatus(error.message);return;}setDailyReports(data||[]);}
  async function runDailyReports(){setDailyBusy(true);setAiStatus("All eight departments are preparing today's reports…");const {data,error}=await supabase.functions.invoke("run-daily-department-reports",{body:{}});setDailyBusy(false);if(error){setAiStatus(error.message||"Could not create daily reports.");return;}setAiStatus((data?.reports_saved||0)+" daily department reports saved.");await loadDailyReports();}
  async function loadAccessRequests(){if(!session)return;const {data:mine}=await supabase.from("community_access_requests").select("*").eq("user_id",session.user.id).maybeSingle();setMyAccessRequest(mine||null);if(canManage){const {data,error}=await supabase.from("community_access_requests").select("*").eq("status","pending").order("created_at",{ascending:true});if(error)setNotice(error.message);const rows=data||[];if(rows.length){const ids=rows.map(item=>item.user_id);const {data:people}=await supabase.from("profiles").select("id,full_name,department,position").in("id",ids);setAccessRequests(rows.map(item=>({...item,applicant:people?.find(person=>person.id===item.user_id)})));}else setAccessRequests([]);}}
  async function submitAccessRequest(e){e.preventDefault();setBusy(true);const {error}=await supabase.from("community_access_requests").upsert({user_id:session.user.id,requested_access:accessForm.requested_access,organization:accessForm.organization||null,message:accessForm.message||null,status:"pending"},{onConflict:"user_id"});setBusy(false);setNotice(error?.message||"Your access request was sent to the CEO for review.");if(!error)await loadAccessRequests();}
  async function reviewAccessRequest(item,approve){setBusy(true);let error=null;if(approve){const role=item.requested_access==="staff"?"staff":"member";const result=await supabase.from("profiles").update({role,department:item.requested_access==="staff"?"Pending department assignment":"Community / Sponsor"}).eq("id",item.user_id);error=result.error;}if(!error){const result=await supabase.from("community_access_requests").update({status:approve?"approved":"rejected",reviewed_by:session.user.id,reviewed_at:new Date().toISOString()}).eq("id",item.id);error=result.error;}setBusy(false);setNotice(error?.message||(approve?"Access approved.":"Request declined."));if(!error)await loadAccessRequests();}
  async function loadSharedProjects(){if(!session||canManage)return;const {data,error}=await supabase.from("projects").select("id,title,category,status,summary,poster_url,created_at").eq("shared_with_community",true).order("created_at",{ascending:false});if(error){setNotice(error.message);return;}setSharedProjects(data||[]);}
  async function loadAiApprovals(){
    if(!session||!canManage)return;
    const {data,error}=await supabase.from("ceo_approvals").select("*").order("created_at",{ascending:false}).limit(100);
    if(error){setAiStatus(error.message);return;}
    setAiApprovals(data||[]);
  }
  async function runAiDepartments(){
    setAiBusy(true);setAiStatus("AI departments are reviewing queued project work…");
    const {data,error}=await supabase.functions.invoke("run-ai-departments",{body:{}});
    setAiBusy(false);
    if(error){setAiStatus(error.message||"Could not run AI departments.");return;}
    setAiStatus(data?.message||("Processed "+(data?.processed||0)+" department jobs. Review the results below."));
    await loadAiApprovals();
  }
  async function reviewAiApproval(item,status){
    const {error}=await supabase.from("ceo_approvals").update({status,reviewed_by:session.user.id,reviewed_at:new Date().toISOString()}).eq("id",item.id);
    setAiStatus(error?.message||(status==="approved"?"Recommendation approved.":"Recommendation rejected."));
    if(!error)await loadAiApprovals();
  }
  async function loadTasks(){
    if(!session)return;
    const {data,error}=await supabase.from("team_tasks").select("*").order("created_at",{ascending:false});
    if(error){setNotice(error.message);return;}
    const rows=data||[];
    if(canManage){const {data:p}=await supabase.from("profiles").select("id,full_name,role,department").in("role",["staff","admin"]);setStaff(p||[]);}
    const ids=[...new Set(rows.map(t=>t.assigned_to).filter(Boolean))];
    let people=[];
    if(canManage&&ids.length){const {data:p}=await supabase.from("profiles").select("id,full_name").in("id",ids);people=p||[];}
    setTasks(rows.map(t=>({...t,assignee:people.find(p=>p.id===t.assigned_to)?.full_name||"Team member"})));
  }
  useEffect(()=>{if(session&&profile)loadTasks();},[session,profile?.role]);
  useEffect(()=>{if(session&&canManage){loadAiApprovals();loadDailyReports();loadAccessRequests();}else if(session){loadAccessRequests();loadSharedProjects();}},[session,profile?.role]);
  const loadContent=async()=>{ if(!supabaseConfigured)return; const pairs=[["sponsors","sponsors"],["team","team_members"],["projects","projects"],["news","company_updates"]]; const next={}; await Promise.all(pairs.map(async([key,table])=>{const {data}=await supabase.from(table).select("*").eq("published",true).order("created_at",{ascending:false}).limit(30);next[key]=data||[];}));setRecords(v=>({...v,...next})); };
  useEffect(()=>{loadContent();},[]);
  const config=useMemo(()=>sections.find(s=>s.key===active)||sections[0],[active]);
  async function signIn(e){e.preventDefault();if(!supabaseConfigured){setNotice("Supabase setup is not finished. Add the project URL and publishable key to the hosting environment.");return;}setBusy(true);setNotice("");const {data,error}=await supabase.auth.signInWithPassword({email,password});if(!error&&data.session){setSession(data.session);setLoginOpen(false);setPassword("");const requested=data.user?.user_metadata?.requested_access;if(requested){await supabase.from("community_access_requests").upsert({user_id:data.user.id,requested_access:requested,organization:data.user.user_metadata?.organization||null,status:"pending"},{onConflict:"user_id"});}}setBusy(false);if(error)setNotice(error.message);}
  async function signUp(e){
    e.preventDefault();
    if(!supabaseConfigured){setNotice("Supabase setup is not finished. Add the project URL and publishable key to the hosting environment.");return;}
    if(password.length<8){setNotice("Use a password with at least 8 characters.");return;}
    setBusy(true);setNotice("");
    const {data,error}=await supabase.auth.signUp({email,password,options:{data:{...signup}}});
    setBusy(false);
    if(error){setNotice(error.message);return;}
    setPassword("");
    if(data.session){await supabase.from("community_access_requests").upsert({user_id:data.user.id,requested_access:signup.requested_access,organization:signup.organization||null,status:"pending"},{onConflict:"user_id"});}
    setNotice(data.session?"Account created. Your "+signup.requested_access+" access request is waiting for CEO approval.":"Account created. Confirm your email, then sign in. Your access request will be ready for CEO review.");
    setAuthMode("signin");
  }
  async function signOut(){await supabase.auth.signOut();setProfile(null);setSession(null);setNotice("");}
  async function createTask(e){e.preventDefault();setBusy(true);const {error}=await supabase.from("team_tasks").insert({...taskForm,created_by:session.user.id,status:"todo",approval_status:"not_submitted"});setBusy(false);if(error){setNotice(error.message);return;}setTaskForm({title:"",description:"",assigned_to:"",department:"",due_date:""});setNotice("Order assigned to employee.");await loadTasks();}
  async function saveEmployeeTask(task,submit){setBusy(true);const {error}=await supabase.from("team_tasks").update({status:submit?"submitted":task.status,employee_notes:task.employee_notes||"",approval_status:submit?"pending_review":"not_submitted",submitted_at:submit?new Date().toISOString():task.submitted_at}).eq("id",task.id);setBusy(false);setNotice(error?.message||(submit?"Submitted to CEO for approval.":"Progress saved."));await loadTasks();}
  async function decideTask(task,approve){setBusy(true);const patch=approve?{approval_status:"approved",status:"done",reviewed_by:session.user.id,reviewed_at:new Date().toISOString()}:{approval_status:"changes_requested",status:"in_progress",reviewed_by:session.user.id,reviewed_at:new Date().toISOString(),review_feedback:task.review_feedback||"Please revise and resubmit."};const {error}=await supabase.from("team_tasks").update(patch).eq("id",task.id);setBusy(false);setNotice(error?.message||(approve?"Work approved.":"Changes requested."));await loadTasks();}
  async function saveContent(e){
    e.preventDefault();if(!canManage){setNotice("Only the CEO and authorized administrators can publish company content.");return;}
    setBusy(true);setNotice("");
    try{
      let mediaUrl=null;
      if(file){const ext=file.name.split(".").pop().toLowerCase();const path=`${active}/${crypto.randomUUID()}.${ext}`;const {error:uploadError}=await supabase.storage.from("company-public").upload(path,file,{upsert:false,contentType:file.type});if(uploadError)throw uploadError;const {data}=supabase.storage.from("company-public").getPublicUrl(path);mediaUrl=data.publicUrl;}
      const payload={...form,published:true,created_by:session.user.id};
      if(active==="projects")payload.shared_with_community=shareWithCommunity;
      if(mediaUrl)payload[config.media]=mediaUrl;
      const {error}=await supabase.from(config.table).insert(payload);if(error)throw error;
      setForm({});setFile(null);if(active==="projects")setShareWithCommunity(false);setNotice(active==="projects"?"Project saved. All eight AI departments have been queued automatically.":"Published successfully.");await loadContent();
    }catch(err){setNotice(err.message||"Could not save this item.");}
    finally{setBusy(false);}
  }
  const renderCards=(key, imageKey, titleKey, subKey)=>records[key].length?<div className="content-grid">{records[key].map(item=><article className="content-card" key={item.id}>{item[imageKey]&&<img src={item[imageKey]} alt="" loading="lazy"/>}<div className="content-card-body"><h3>{item[titleKey]}</h3>{item[subKey]&&<p>{item[subKey]}</p>}</div></article>)}</div>:<p className="empty-note">New company updates will appear here.</p>;

  return <main>
    <header className="topbar"><Brand/><button className="menu-toggle" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen?<X/>:<Menu/>}</button><nav className={menuOpen?"nav open":"nav"}><a href="#about" onClick={()=>setMenuOpen(false)}>About</a><a href="#work" onClick={()=>setMenuOpen(false)}>Our work</a><a href="#partners" onClick={()=>setMenuOpen(false)}>Partners</a><a href="#team" onClick={()=>setMenuOpen(false)}>Team</a><div className="social-nav" aria-label="Follow 2944KNIGHT"><a href="https://www.tiktok.com/@2944knight" target="_blank" rel="noreferrer" aria-label="TikTok @2944knight"><Music2 size={16}/><span>@2944knight</span></a><a href="https://www.instagram.com/2944knight/" target="_blank" rel="noreferrer" aria-label="Instagram @2944knight"><Instagram size={16}/><span>@2944knight</span></a><a href="https://www.youtube.com/@2944knight" target="_blank" rel="noreferrer" aria-label="YouTube @2944knight"><Youtube size={16}/><span>@2944knight</span></a></div>{session?<button className="nav-login" onClick={()=>document.getElementById("workspace")?.scrollIntoView({behavior:"smooth"})}><LayoutDashboard size={15}/> Workspace</button>:<button className="nav-login" onClick={()=>setLoginOpen(true)}><LockKeyhole size={15}/> Team login</button>}</nav></header>
    <section className="hero" id="home"><div className="hero-scene">{sceneReady&&<Suspense fallback={<div className="scene-loading"/>}><FilmScene/></Suspense>}</div><div className="hero-content"><div className="eyebrow"><span/> RWANDA · WORKING WORLDWIDE</div><h1>Ideas into stories.<br/><em>Stories into impact.</em></h1><p className="hero-copy">2944KNIGHT LTD is a creative company building stories, productions and opportunities with a global outlook.</p><div className="hero-actions"><a className="primary-btn" href="#work">Explore our work <ArrowUpRight size={17}/></a><a className="text-btn" href="#about">Discover the company</a><button className="text-btn" type="button" onClick={()=>{setAuthMode("signup");setLoginOpen(true);}}>Join our community</button></div></div><div className="hero-foot"><span>INDEPENDENT THINKING</span><span>CREATIVE EXECUTION</span><span>GLOBAL AMBITION</span></div></section>
    <section className="section intro" id="about"><div className="section-label">01 / WHO WE ARE</div><div><h2>Built to create.<br/><em>Ready to collaborate.</em></h2><p>We bring people, ideas and resources together to develop meaningful creative work and business opportunities. Discover our work, meet our team and connect with us.</p></div></section>
    <section className="section work-section" id="work"><div className="section-label">02 / OUR WORK</div><div className="section-content"><h2>Stories made<br/><em>to move people.</em></h2>{renderCards("projects","poster_url","title","summary")}</div></section>
    <section className="section partner-section" id="partners"><div className="section-label">03 / OUR PARTNERS</div><div><h2>Stronger <em>together.</em></h2>{renderCards("sponsors","logo_url","name","description")}</div></section>
    <section className="section team-section" id="team"><div className="section-label">04 / THE PEOPLE</div><div><h2>Creative minds.<br/><em>Shared ambition.</em></h2>{renderCards("team","photo_url","full_name","position")}</div></section>
    <section className="section news-section" id="news"><div className="section-label">05 / LATEST</div><div><h2>Inside <em>2944KNIGHT.</em></h2>{renderCards("news","image_url","title","summary")}</div></section>
    <section className="opportunity" id="opportunities"><div className="contact-main"><div className="section-label">06 / CONNECT WITH US</div><h2>Good work starts<br/>with a <em>conversation.</em></h2><p>Contact 2944KNIGHT LTD for projects, partnerships and business enquiries.</p><div className="contact-details"><a href="https://wa.me/250781328017" target="_blank" rel="noreferrer"><MessageCircle size={18}/> WhatsApp: +250 781 328 017</a><a href="https://wa.me/250792352401" target="_blank" rel="noreferrer"><MessageCircle size={18}/> WhatsApp: +250 792 352 401</a><a href="tel:+250792352401"><Phone size={18}/> +250 792 352 401</a><a href="mailto:2944knight@gmail.com">✉ Email: 2944knight@gmail.com</a></div><div className="social-links"><strong>FOLLOW 2944KNIGHT</strong><a href="https://www.tiktok.com/@2944knight" target="_blank" rel="noreferrer"><Music2 size={18}/> @2944knight</a><a href="https://www.instagram.com/2944knight/" target="_blank" rel="noreferrer"><Instagram size={18}/> @2944knight</a><a href="https://www.youtube.com/@2944knight" target="_blank" rel="noreferrer"><Youtube size={18}/> @2944knight</a></div></div></section>
    {session&&<section className="workspace" id="workspace"><div className="workspace-head"><div><div className="section-label">PRIVATE COMPANY AREA</div><h2>Company <em>workspace.</em></h2><p>Signed in as {session.user.email} · Role: {profile?.role||"checking…"}</p></div><button className="outline-btn" onClick={signOut}><LogOut size={15}/> Sign out</button></div>
      {canManage?<>
<div className="task-control">
<section className="ai-department-panel">
<h3>AI departments — daily workspaces</h3>
<p>Each department continues working on new and existing projects, researches opportunities and prepares a daily report. Nothing is sent, submitted, published or committed without your approval.</p>
<div className="ai-department-actions"><button type="button" className="primary-btn" onClick={runDailyReports} disabled={dailyBusy}>{dailyBusy?"Preparing reports…":"Generate today’s 8 reports"}</button><button type="button" className="outline-btn" onClick={loadDailyReports}>Refresh daily reports</button></div>
<h3>Daily department reports ({dailyReports.length})</h3>
{dailyReports.map(report=><article className="task-card" key={report.id}><strong>{report.department} · {report.headline}</strong><p>{report.report_date}</p><p style={{whiteSpace:"pre-wrap"}}>{report.report}</p>{Array.isArray(report.priorities)&&report.priorities.length>0&&<p><strong>Next priorities:</strong> {report.priorities.join(" · ")}</p>}{Array.isArray(report.risks)&&report.risks.length>0&&<p><strong>Risks:</strong> {report.risks.join(" · ")}</p>}{Array.isArray(report.sources)&&report.sources.map((source,i)=><p key={i}><a href={source.url} target="_blank" rel="noreferrer">{source.title||source.url}</a></p>)}</article>)}
{dailyReports.length===0&&<p className="empty-note">No daily reports yet. Generate the first set now; the system is also scheduled to prepare reports every day.</p>}
<div className="ai-department-actions"><button type="button" className="primary-btn" onClick={runAiDepartments} disabled={aiBusy}>{aiBusy?"Working…":"Run queued AI work"}</button><button type="button" className="outline-btn" onClick={loadAiApprovals}>Refresh approvals</button></div>
{aiStatus&&<p className="notice" role="status">{aiStatus}</p>}
<h3>CEO approval inbox ({aiApprovals.filter(a=>a.status==="pending").length})</h3>
{aiApprovals.filter(a=>a.status==="pending").map(item=><article className="task-card" key={item.id}><strong>{item.title}</strong><p>{item.department} · {item.item_type.replaceAll("_"," ")}</p><p>{item.summary}</p>{item.source_url&&<p><a href={item.source_url} target="_blank" rel="noreferrer">Check source</a></p>}{item.proposed_action&&<p>Suggested next step: {item.proposed_action}</p>}<button type="button" className="primary-btn" onClick={()=>reviewAiApproval(item,"approved")}>Approve recommendation</button><button type="button" className="outline-btn" onClick={()=>reviewAiApproval(item,"rejected")}>Reject</button></article>)}
{aiApprovals.filter(a=>a.status==="pending").length===0&&<p className="empty-note">No AI recommendations waiting for your review.</p>}
</section>
<h3>Community, staff and sponsor access requests ({accessRequests.length})</h3>
{accessRequests.map(item=><article className="task-card" key={item.id}><strong>{item.applicant?.full_name||"New applicant"} · {item.requested_access.toUpperCase()} request</strong><p>{item.applicant?.position||item.applicant?.department||"Applicant"} · {item.organization||"Individual applicant"}</p><p>{item.message||"No additional message"}</p><button type="button" className="primary-btn" disabled={busy} onClick={()=>reviewAccessRequest(item,true)}>Approve access</button><button type="button" className="outline-btn" disabled={busy} onClick={()=>reviewAccessRequest(item,false)}>Decline</button></article>)}
{accessRequests.length===0&&<p className="empty-note">No new membership requests.</p>}
<h3>CEO orders and approvals</h3>
<p>Assign work to an employee. Their submission will wait here for your approval or requested changes.</p>
<form className="task-order-form" onSubmit={createTask}>
<label>Order title<input required value={taskForm.title} onChange={e=>setTaskForm(v=>({...v,title:e.target.value}))} placeholder="Prepare a sponsorship proposal"/></label>
<label>Instructions<textarea value={taskForm.description} onChange={e=>setTaskForm(v=>({...v,description:e.target.value}))}/></label>
<label>Assign employee<select required value={taskForm.assigned_to} onChange={e=>setTaskForm(v=>({...v,assigned_to:e.target.value}))}><option value="">Choose employee</option>{staff.map(p=><option key={p.id} value={p.id}>{p.full_name} — {p.department||p.role}</option>)}</select></label>
<label>Department<input value={taskForm.department} onChange={e=>setTaskForm(v=>({...v,department:e.target.value}))}/></label>
<label>Due date<input type="date" value={taskForm.due_date} onChange={e=>setTaskForm(v=>({...v,due_date:e.target.value}))}/></label>
<button className="primary-btn" disabled={busy||!staff.length}>Send order to employee</button>
</form>
<h3>Waiting for your approval</h3>
{tasks.filter(t=>t.approval_status==="pending_review").map(task=><article className="task-card" key={task.id}><strong>{task.title} — {task.assignee}</strong><p>{task.description}</p><label>Employee result<textarea value={task.employee_notes||""} onChange={e=>setTasks(v=>v.map(t=>t.id===task.id?{...t,employee_notes:e.target.value}:t))}/></label><label>Your feedback<textarea value={task.review_feedback||""} onChange={e=>setTasks(v=>v.map(t=>t.id===task.id?{...t,review_feedback:e.target.value}:t))}/></label><button type="button" className="outline-btn" onClick={()=>supabase.from("team_tasks").update({employee_notes:task.employee_notes}).eq("id",task.id).then(()=>setNotice("Your edit was saved."))}>Save edit</button><button type="button" className="outline-btn" onClick={()=>decideTask(task,false)}>Request changes</button><button type="button" className="primary-btn" onClick={()=>decideTask(task,true)}>Approve work</button></article>)}
{tasks.filter(t=>t.approval_status==="pending_review").length===0&&<p className="empty-note">Nothing is waiting for approval.</p>}
<h3>All assigned work</h3>{tasks.map(t=><p key={t.id}>{t.title} · {t.assignee} · {t.approval_status.replaceAll("_"," ")}</p>)}
</div>
<div className="workspace-tabs">{sections.map(s=><button key={s.key} className={active===s.key?"active":""} onClick={()=>{setActive(s.key);setForm({});setFile(null);}}><s.icon size={16}/>{s.label}</button>)}</div><form className="content-form" onSubmit={saveContent}><h3><Plus size={18}/> Add {config.label.toLowerCase()}</h3><div className="form-grid">{config.fields.map(f=><label key={f.name}>{f.label}{f.type==="textarea"?<textarea rows={active==="projects"&&f.name==="summary"?8:4} placeholder={active==="projects"&&f.name==="summary"?"Write about 8–10 short lines: story, genre, format/runtime, main characters, setting, central conflict, theme, language, production status and support needed." : "Write a short clear description…"} value={form[f.name]||""} required={f.required} onChange={e=>setForm(v=>({...v,[f.name]:e.target.value}))}/>:<input type={f.type||"text"} value={form[f.name]||""} required={f.required} onChange={e=>setForm(v=>({...v,[f.name]:e.target.value}))}/>}</label>)}</div>
{active==="projects"&&<label className="share-toggle"><input type="checkbox" checked={shareWithCommunity} onChange={e=>setShareWithCommunity(e.target.checked)}/> Share this project with approved staff and sponsors in their private workspace</label>}<label className="upload-control"><UploadCloud size={19}/> {file?file.name:`Upload ${active==="sponsors"?"logo":active==="team"?"profile photo":active==="projects"?"poster":"news image"}`}<input type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]||null)}/></label><button className="primary-btn" disabled={busy}>{busy?"Saving…":"Publish"} <ArrowUpRight size={16}/></button>{notice&&<p className="notice" role="status">{notice}</p>}</form></>:<div className="employee-work"><h3>My assigned work</h3><p>Complete your assigned orders, save progress, then submit your result. The work is not final until the CEO approves it.</p>
{tasks.map(task=><article className="task-card" key={task.id}><strong>{task.title}</strong><p>{task.description}</p>{task.review_feedback&&<p>CEO feedback: {task.review_feedback}</p>}{task.approval_status!=="approved"&&<><label>Progress<select value={task.status} onChange={e=>setTasks(v=>v.map(t=>t.id===task.id?{...t,status:e.target.value}:t))}><option value="todo">Not started</option><option value="in_progress">In progress</option><option value="submitted">Ready</option></select></label><label>Your result<textarea value={task.employee_notes||""} onChange={e=>setTasks(v=>v.map(t=>t.id===task.id?{...t,employee_notes:e.target.value}:t))}/></label><button type="button" className="outline-btn" onClick={()=>saveEmployeeTask(task,false)}>Save progress</button><button type="button" className="primary-btn" onClick={()=>saveEmployeeTask(task,true)}>Submit for approval</button></>}</article>)}
{tasks.length===0&&<p className="empty-note">No tasks assigned to you yet.</p>}{notice&&<p className="notice">{notice}</p>}</div>}
      <div className="access-note"><LockKeyhole/><div><strong>Community workspace access</strong><p>Staff and sponsors can request access. The CEO reviews every request before private project-room access is granted. Approved members can see only projects the CEO has marked as shared.</p>{myAccessRequest?<p className="notice">Your request: {myAccessRequest.requested_access} · {myAccessRequest.status}</p>:<form className="task-order-form" onSubmit={submitAccessRequest}><label>Request access as<select value={accessForm.requested_access} onChange={e=>setAccessForm(v=>({...v,requested_access:e.target.value}))}><option value="staff">Staff / creative professional</option><option value="sponsor">Sponsor / partner</option><option value="community">Community member</option></select></label><label>Organization (optional)<input value={accessForm.organization} onChange={e=>setAccessForm(v=>({...v,organization:e.target.value}))}/></label><label>Why do you want to join?<textarea value={accessForm.message} onChange={e=>setAccessForm(v=>({...v,message:e.target.value}))}/></label><button className="primary-btn" disabled={busy}>Send access request</button></form>}</div></div>
{!canManage&&<div className="employee-work"><h3>Shared project room</h3><p>Projects the CEO has approved for staff and sponsor viewing appear here.</p>{sharedProjects.map(project=><article className="task-card" key={project.id}>{project.poster_url&&<img src={project.poster_url} alt="" style={{maxWidth:"180px"}}/>}<strong>{project.title}</strong><p>{project.category} · {project.status}</p><p>{project.summary}</p></article>)}{sharedProjects.length===0&&<p className="empty-note">No projects have been shared with members yet.</p>}</div>}
{myAccessRequest?.status==="approved"&&<p className="notice">Your access is approved. Welcome to the 2944KNIGHT community workspace.</p>}}</section>}
    <div className="floating-contact" aria-label="Contact 2944KNIGHT LTD">
      <a className="floating-contact-btn whatsapp-float" href="https://wa.me/250781328017" target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
        <MessageCircle size={19}/><span>+250 781 328 017</span>
      </a>
      <a className="floating-contact-btn call-float" href="tel:+250792352401" aria-label="Call 2944KNIGHT LTD">
        <Phone size={19}/><span>+250 792 352 401</span>
      </a>
    </div>
    <footer><Brand/><span>© {new Date().getFullYear()} 2944KNIGHT LTD. All rights reserved.</span><a href="#home">Back to top ↑</a></footer>
    {loginOpen&&<div className="modal-backdrop" role="presentation" onClick={()=>setLoginOpen(false)}><section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title" onClick={e=>e.stopPropagation()}><button className="close-modal" onClick={()=>setLoginOpen(false)} aria-label="Close"><X/></button><div className="section-label">COMPANY ACCOUNT</div><div className="auth-switch"><button type="button" className={authMode==="signin"?"selected":""} onClick={()=>{setAuthMode("signin");setNotice("");}}>Sign in</button><button type="button" className={authMode==="signup"?"selected":""} onClick={()=>{setAuthMode("signup");setNotice("");}}>Create account</button></div><h2 id="login-title">{authMode==="signin"?<>Team <em>sign in.</em></>:<>Join <em>2944KNIGHT.</em></>}</h2><p>{authMode==="signin"?"For the CEO and authorized company team.":"Enter your details to create a company account. New accounts start with Staff access."}</p>{authMode==="signin"?<form onSubmit={signIn}><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label><button className="primary-btn full" disabled={busy}>{busy?"Please wait…":"Sign in securely"} <ArrowUpRight size={17}/></button></form>:<form onSubmit={signUp}><label>Full name<input value={signup.full_name} onChange={e=>setSignup(v=>({...v,full_name:e.target.value}))} required autoComplete="name"/></label><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label><label>Phone number<input type="tel" value={signup.phone} onChange={e=>setSignup(v=>({...v,phone:e.target.value}))} required autoComplete="tel"/></label><label>Country<input value={signup.country} onChange={e=>setSignup(v=>({...v,country:e.target.value}))} required autoComplete="country-name"/></label><label>Department<input value={signup.department} onChange={e=>setSignup(v=>({...v,department:e.target.value}))} placeholder="e.g. Film production, Marketing, Finance" required/></label><label>Position / role<input value={signup.position} onChange={e=>setSignup(v=>({...v,position:e.target.value}))} placeholder="e.g. Producer, Actor, Editor"/></label><label>Join as<select value={signup.requested_access} onChange={e=>setSignup(v=>({...v,requested_access:e.target.value}))}><option value="staff">Staff / creative professional</option><option value="sponsor">Sponsor / partner</option><option value="community">Community member</option></select></label><label>Organization (optional)<input value={signup.organization} onChange={e=>setSignup(v=>({...v,organization:e.target.value}))} placeholder="Company or organization"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete="new-password"/></label><button className="primary-btn full" disabled={busy}>{busy?"Creating account…":"Create company account"} <ArrowUpRight size={17}/></button></form>}{notice&&<p className="notice" role="status">{notice}</p>}</section></div>}
  </main>;
}
