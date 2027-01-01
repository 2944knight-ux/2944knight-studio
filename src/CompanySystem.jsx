import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase, supabaseConfigured } from "./lib/supabase";
import { ArrowLeft, ArrowUpRight, BarChart3, BriefcaseBusiness, Check, ChevronRight, ClipboardList, Clock3, FileText, LogOut, Plus, RefreshCw, ShieldCheck, Users } from "lucide-react";
import "./CompanySystem.css";

const DEPARTMENTS = [
  "Executive Management",
  "Film Production & Development",
  "Photography & Videography",
  "Finance & Accounting",
  "Marketing & Communications",
  "Partnerships & Funding",
  "Distribution & Sales",
  "Human Resources",
  "Research & Business Development",
  "Technology & Administration"
];
const prettyDate = value => value ? new Date(value).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}) : "No date";
const isDone = task => ["done","completed","complete"].includes(String(task.status||"").toLowerCase());
const statusLabel = status => ({todo:"To do",in_progress:"In progress",submitted:"Submitted",done:"Completed",manager_verified:"Manager verified",changes_requested:"Changes requested",approved:"CEO approved",rejected:"Rejected"}[status] || String(status||"Pending").replaceAll("_"," "));
const normalizeDepartment = value => {
  const aliases = {"Film Production":"Film Production & Development","Finance and Funding":"Finance & Accounting","Marketing and PR":"Marketing & Communications","Sponsorship and Partnerships":"Partnerships & Funding","Distribution and Film Festivals":"Distribution & Sales","Research and Opportunities":"Research & Business Development","Legal and Administration":"Technology & Administration"};
  return aliases[value] || value;
};

export default function CompanySystem(){
  const [session,setSession]=useState(null),[profile,setProfile]=useState(null);
  const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[authBusy,setAuthBusy]=useState(false);
  const [notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
  const [tasks,setTasks]=useState([]),[reports,setReports]=useState([]),[people,setPeople]=useState([]),[dailyReports,setDailyReports]=useState([]);
  const [opportunities,setOpportunities]=useState([]),[applicationPackages,setApplicationPackages]=useState([]),[packageEvents,setPackageEvents]=useState([]),[packageOpportunity,setPackageOpportunity]=useState(""),[packageProject,setPackageProject]=useState(""),[packageMode,setPackageMode]=useState("manual"),[packageBusy,setPackageBusy]=useState(false),[preparingPackageId,setPreparingPackageId]=useState("");
  const [selected,setSelected]=useState(""),[tab,setTab]=useState("tasks"),[reportTitle,setReportTitle]=useState(""),[reportPeriod,setReportPeriod]=useState(""),[reportBody,setReportBody]=useState("");
  const [reviewNotes,setReviewNotes]=useState({}),[decisionNotes,setDecisionNotes]=useState({}),[resubmissionNotes,setResubmissionNotes]=useState({}),[taskNotes,setTaskNotes]=useState({});
  const [taskDraft,setTaskDraft]=useState({title:"",description:"",department:DEPARTMENTS[0],assigned_to:"",due_date:""});
  const [dailyBusy,setDailyBusy]=useState(false),[dailyStatus,setDailyStatus]=useState("");
  const role=profile?.role||"";
  const isCEO=role==="ceo";
  const isAdmin=role==="admin";
  const isManager=Array.isArray(profile?.profile_roles)&&profile.profile_roles.includes("department_manager");
  const canSeeAll=isCEO||isAdmin;
  const ownDepartment=normalizeDepartment(profile?.department||"");
  const activeDepartment=selected||ownDepartment||DEPARTMENTS[0];

  useEffect(()=>{
    if(!supabaseConfigured)return;
    supabase.auth.getSession().then(({data})=>setSession(data.session||null));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    let live=true;
    if(!session){setProfile(null);return;}
    supabase.from("profiles").select("id,full_name,role,department,position,profile_roles").eq("id",session.user.id).single()
      .then(({data,error})=>{if(!live)return;if(error)setNotice("Your account profile could not be loaded: "+error.message);else setProfile(data);});
    return ()=>{live=false;};
  },[session]);

  const loadData=useCallback(async()=>{
    if(!session||!profile)return;
    setBusy(true);
    const [taskResult,reportResult]=await Promise.all([
      supabase.from("team_tasks").select("*").order("created_at",{ascending:false}).limit(500),
      supabase.from("department_reports").select("*").order("created_at",{ascending:false}).limit(300)
    ]);
    if(taskResult.error)setNotice("Tasks: "+taskResult.error.message);
    else setTasks(taskResult.data||[]);
    if(reportResult.error)setNotice("Reports: "+reportResult.error.message);
    else setReports(reportResult.data||[]);
    if(isCEO){
      const [opResult,pkgResult,eventResult]=await Promise.all([supabase.from("opportunities").select("*").order("created_at",{ascending:false}).limit(300),supabase.from("funding_application_packages").select("*").order("created_at",{ascending:false}).limit(300),supabase.from("funding_application_package_events").select("*").order("created_at",{ascending:false}).limit(500)]);
      if(!opResult.error)setOpportunities(opResult.data||[]);else setNotice("Opportunities: "+opResult.error.message);
      if(!pkgResult.error)setApplicationPackages(pkgResult.data||[]);else setNotice("Application packages: "+pkgResult.error.message);
      if(!eventResult.error)setPackageEvents(eventResult.data||[]);else setNotice("Application history: "+eventResult.error.message);
    }
    if(canSeeAll){
      const {data,error}=await supabase.from("profiles").select("id,full_name,department,position,role").in("role",["staff","admin","ceo"]).limit(500);
      if(!error)setPeople(data||[]);
      else setNotice("Team list: "+error.message);
      const {data:daily,error:dailyError}=await supabase.from("ai_department_daily_reports").select("*").order("report_date",{ascending:false}).order("department").limit(100);
      if(!dailyError)setDailyReports(daily||[]);
    }
    setBusy(false);
  },[session,profile,canSeeAll,isManager]);
  useEffect(()=>{loadData();},[loadData]);

  const visibleDepartments=useMemo(()=>{
    if(canSeeAll)return DEPARTMENTS;
    if(ownDepartment)return DEPARTMENTS.filter(d=>d===ownDepartment);
    return [];
  },[canSeeAll,ownDepartment]);
  const deptTasks=tasks.filter(task=>normalizeDepartment(task.department)===activeDepartment);
  const deptReports=reports.filter(report=>normalizeDepartment(report.department)===activeDepartment);
  const deptPeople=people.filter(person=>normalizeDepartment(person.department)===activeDepartment);
  const pendingManager=deptReports.filter(report=>report.status==="submitted");
  const pendingCEO=deptReports.filter(report=>report.status==="manager_verified");
  const completedTasks=deptTasks.filter(isDone).length;
  const activeTasks=deptTasks.filter(task=>!isDone(task)).length;

  async function signIn(event){
    event.preventDefault();setAuthBusy(true);setNotice("");
    const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    setAuthBusy(false);
    if(error){setNotice(error.message);return;}
    setSession(data.session);setPassword("");
  }
  async function signOut(){await supabase.auth.signOut();setSession(null);setProfile(null);setSelected("");}
  async function submitReport(event){
    event.preventDefault();
    if(!profile?.department){setNotice("Your account needs a department assigned by the CEO before submitting a report.");return;}
    setBusy(true);
    const {error}=await supabase.from("department_reports").insert({employee_id:session.user.id,department:profile.department,title:reportTitle.trim(),reporting_period:reportPeriod.trim()||null,report_body:reportBody.trim(),status:"submitted"});
    setBusy(false);
    if(error){setNotice("Report was not submitted: "+error.message);return;}
    setReportTitle("");setReportPeriod("");setReportBody("");setNotice("Your department report has been submitted to your department manager.");await loadData();
  }
  async function resubmitReport(report){
    const body=(resubmissionNotes[report.id]||"").trim();
    if(body.length<10){setNotice("Please provide at least 10 characters of updated report content.");return;}
    const {error}=await supabase.from("department_reports").update({report_body:body,status:"submitted",manager_review_note:null,manager_reviewed_by:null,manager_reviewed_at:null}).eq("id",report.id);
    if(error){setNotice("Report could not be resubmitted: "+error.message);return;}
    setResubmissionNotes(v=>({...v,[report.id]:""}));setNotice("Updated report resubmitted to your department manager.");await loadData();
  }
  async function updateEmployeeTask(task,status){
    const notes=taskNotes[task.id]??task.employee_notes??"";
    const patch={status,employee_notes:notes,approval_status:status==="submitted"?"pending_review":"not_submitted",submitted_at:status==="submitted"?new Date().toISOString():task.submitted_at};
    const {error}=await supabase.from("team_tasks").update(patch).eq("id",task.id);
    if(error){setNotice("Task update failed: "+error.message);return;}
    setNotice(status==="submitted"?"Task submitted for manager/CEO review.":"Task progress saved.");await loadData();
  }
  async function managerReview(report,status){
    if(!isManager){setNotice("Only the department manager can verify this report.");return;}
    const {error}=await supabase.from("department_reports").update({status,manager_review_note:reviewNotes[report.id]||null,manager_reviewed_by:session.user.id,manager_reviewed_at:new Date().toISOString()}).eq("id",report.id);
    if(error){setNotice(error.message);return;}
    setNotice(status==="manager_verified"?"Report verified and sent to the CEO.":"Report returned to the employee for changes.");await loadData();
  }
  async function ceoDecision(report,status){
    if(!isCEO){setNotice("Only the CEO can make the final report decision.");return;}
    const {error}=await supabase.from("department_reports").update({status,ceo_decision_note:decisionNotes[report.id]||null,ceo_decided_by:session.user.id,ceo_decided_at:new Date().toISOString()}).eq("id",report.id);
    if(error){setNotice(error.message);return;}
    setNotice(status==="approved"?"Report approved by the CEO.":status==="rejected"?"Report rejected.":"Report returned for changes.");await loadData();
  }
  async function createTask(event){
    event.preventDefault();
    if(!canSeeAll){setNotice("Only CEO or authorised administrators can create and assign company tasks.");return;}
    const {error}=await supabase.from("team_tasks").insert({...taskDraft,assigned_to:taskDraft.assigned_to||null,due_date:taskDraft.due_date||null,created_by:session.user.id,status:"todo",approval_status:"not_submitted"});
    if(error){setNotice("Task was not created: "+error.message);return;}
    setTaskDraft({title:"",description:"",department:activeDepartment,assigned_to:"",due_date:""});setNotice("Task assigned to the department.");await loadData();
  }
  async function createApplicationPackage(event){
    event.preventDefault();
    if(!isCEO||!packageOpportunity||!packageProject.trim())return;
    setPackageBusy(true);
    const docs=["Funder application form and tailored answers","Company profile and registration documents","Project synopsis / treatment / script or proposal","Producer and director biographies / CVs","Portfolio, showreel and previous work","Detailed project budget and financing plan","Production schedule and implementation plan","Team biographies and letters of commitment","Distribution, audience and impact plan","Required declarations, signatures and supporting letters"].map((title,index)=>({id:index+1,title,draft:"",status:"not_started"}));
    const {error}=await supabase.from("funding_application_packages").insert({opportunity_id:packageOpportunity,created_by:session.user.id,project_name:packageProject.trim(),status:"preparing",submission_mode:packageMode,submission_status:"not_ready",funder_decision:"pending",application_url:opportunities.find(o=>o.id===packageOpportunity)?.application_url||opportunities.find(o=>o.id===packageOpportunity)?.source_url||null,requirements:[],documents:docs,missing_information:[]});
    setPackageBusy(false);
    if(error){setNotice("Application workspace could not be created: "+error.message);return;}
    setPackageProject("");setPackageOpportunity("");setPackageMode("manual");setNotice("Application preparation workspace created and saved in the private Company System.");await loadData();
  }
  async function saveApplicationPackage(pkg,patch){
    if(!isCEO)return;
    const {error}=await supabase.from("funding_application_packages").update({...patch,updated_at:new Date().toISOString()}).eq("id",pkg.id);
    if(error){setNotice("Application package update failed: "+error.message);return;}
    setNotice("Application package saved.");await loadData();
  }
  async function prepareApplicationWithAI(pkg){
    if(!isCEO)return;
    setPreparingPackageId(pkg.id);setNotice("AI is reviewing the saved opportunity and preparing tailored draft documents…");
    const {data,error}=await supabase.functions.invoke("prepare-funding-application",{body:{package_id:pkg.id}});
    setPreparingPackageId("");
    if(error){setNotice("AI preparation failed: "+(data?.error||error.message));return;}
    if(data?.error){setNotice(data.error);return;}
    setNotice("AI application drafts saved. Review missing information and every document before approval.");
    await loadData();
  }
  async function approveApplicationPackage(pkg){
    if(!isCEO)return;
    const docs=Array.isArray(pkg.documents)?pkg.documents:[];
    if(!docs.length||docs.some(d=>d.status!=="complete")){setNotice("Complete and verify every required document before approving submission.");return;}
    const {error}=await supabase.from("funding_application_packages").update({status:"approved_for_submission",submission_status:pkg.submission_mode==="automatic"?"tracking_unavailable":"approved_to_submit",approved_by:session.user.id,approved_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",pkg.id);
    if(error){setNotice("CEO approval could not be saved: "+error.message);return;}
    setNotice(pkg.submission_mode==="automatic"?"CEO approval saved. A tested funder-specific connector is still required before automatic submission can run. Use the manual fallback until connected.":"CEO approval saved. The application is ready for submission through the funder's official portal.");
    await loadData();
  }
  async function markApplicationSubmitted(pkg,method){
    if(!isCEO)return;
    const {error}=await supabase.from("funding_application_packages").update({status:"submitted",submission_status:method==="automatic"?"submitted_automatic":"submitted_manual",submitted_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",pkg.id);
    if(error){setNotice("Submission record could not be saved: "+error.message);return;}
    setNotice("Submission recorded. Add the funder's confirmation reference and record its decision when received.");await loadData();
  }
  async function recordFunderDecision(pkg,decision){
    if(!isCEO)return;
    const {error}=await supabase.from("funding_application_packages").update({status:decision==="accepted"?"accepted":decision==="rejected"?"rejected":"changes_requested",funder_decision:decision,decision_received_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",pkg.id);
    if(error){setNotice("Funder decision could not be saved: "+error.message);return;}
    setNotice(decision==="accepted"?"Acceptance recorded. Review the award agreement and create the funded-project workspace before any commitment.":"Funder response recorded in the application history.");await loadData();
  }
  async function runDaily(){
    if(!isCEO){setDailyStatus("Only the CEO can generate the company-wide daily report.");return;}
    setDailyBusy(true);setDailyStatus("Preparing reports from the saved company records…");
    const {data,error}=await supabase.functions.invoke("run-daily-department-reports",{body:{}});
    setDailyBusy(false);
    if(error){setDailyStatus(error.message||"Daily report generation failed.");return;}
    setDailyStatus((data?.reports_saved||0)+" department reports saved for "+(data?.report_date||"today")+".");
    await loadData();
  }

  if(!supabaseConfigured)return <section className="cs-page"><div className="cs-auth-card"><h1>Company <em>System</em></h1><p>Connect the Supabase project URL and publishable key to the website hosting environment to access the company workspace.</p></div></section>;
  if(!session)return <section className="cs-page"><div className="cs-auth-card"><div className="cs-kicker">2944KNIGHT LTD · SECURE WORKSPACE</div><h1>Company <em>System.</em></h1><p>Sign in with your authorised company account to open your department, tasks and reports.</p><form onSubmit={signIn}><label>Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="cs-primary" disabled={authBusy}>{authBusy?"Signing in…":"Sign in to company system"}</button></form>{notice&&<p className="cs-notice">{notice}</p>}<a className="cs-back" href="#home">Back to public website</a></div></section>;
  if(!profile)return <section className="cs-page"><div className="cs-auth-card"><h1>Loading <em>workspace…</em></h1><p>Checking your company role and department.</p></div></section>;
  if(!canSeeAll&&!ownDepartment)return <section className="cs-page"><div className="cs-auth-card"><h1>Department <em>not assigned.</em></h1><p>Your company account is active, but the CEO must assign you to a department before you can open department workspaces.</p><button className="cs-secondary" onClick={signOut}>Sign out</button></div></section>;

  return <main className="cs-page">
    <header className="cs-topbar"><a className="cs-brand" href="#home">2944KNIGHT <span>COMPANY SYSTEM</span></a><div className="cs-user"><span>{profile.full_name||session.user.email}<small>{isCEO?"CEO":isAdmin?"Administrator":isManager?"Department Manager":"Staff"} · {profile.department||"All departments"}</small></span><button onClick={signOut}><LogOut size={15}/> Sign out</button></div></header>
    <section className="cs-heading"><div><div className="cs-kicker">INTERNAL OPERATIONS · DEPARTMENT WORKSPACES</div><h1>Company <em>Operations.</em></h1><p>Open a department to see its active tasks, team activity and reporting workflow.</p></div><button className="cs-secondary" onClick={loadData} disabled={busy}><RefreshCw size={15}/> {busy?"Refreshing…":"Refresh data"}</button></section>
    {notice&&<div className="cs-notice" role="status">{notice}<button onClick={()=>setNotice("")}>Dismiss</button></div>}
    <section className="cs-metrics"><article><span>DEPARTMENTS</span><strong>{visibleDepartments.length}</strong><small>Available workspaces</small></article><article><span>OPEN TASKS</span><strong>{tasks.filter(t=>!isDone(t)).length}</strong><small>Still being worked on</small></article><article><span>COMPLETED TASKS</span><strong>{tasks.filter(isDone).length}</strong><small>Marked complete</small></article><article><span>REPORTS AWAITING REVIEW</span><strong>{reports.filter(r=>r.status==="submitted"||r.status==="manager_verified").length}</strong><small>Manager or CEO action</small></article></section>
    <section className="cs-department-grid">
      {visibleDepartments.map((department,index)=>{
        const rows=tasks.filter(t=>normalizeDepartment(t.department)===department),open=rows.filter(t=>!isDone(t)).length,done=rows.filter(isDone).length,reportCount=reports.filter(r=>normalizeDepartment(r.department)===department).length;
        return <button className={"cs-department-card"+(activeDepartment===department?" selected":"")} key={department} onClick={()=>{setSelected(department);setTab("tasks");}}>
          <span className="cs-dept-number">{String(index+1).padStart(2,"0")}</span><span className="cs-dept-icon"><BriefcaseBusiness size={19}/></span><strong>{department}</strong><small>{open} active tasks · {done} completed · {reportCount} reports</small><span className="cs-open">Open department <ChevronRight size={15}/></span>
        </button>;
      })}
    </section>
    <section className="cs-workspace">
      <div className="cs-workspace-heading"><div><div className="cs-kicker">DEPARTMENT WORKSPACE</div><h2>{activeDepartment}</h2><p>{deptPeople.length} team members · {activeTasks} active tasks · {completedTasks} completed tasks</p></div><span className="cs-status-pill"><span/> LIVE WORKSPACE</span></div>
      <div className="cs-tabs"><button className={tab==="tasks"?"active":""} onClick={()=>setTab("tasks")}><ClipboardList size={15}/> Tasks ({deptTasks.length})</button><button className={tab==="reports"?"active":""} onClick={()=>setTab("reports")}><FileText size={15}/> Reports ({deptReports.length})</button>{canSeeAll&&<button className={tab==="team"?"active":""} onClick={()=>setTab("team")}><Users size={15}/> Team ({deptPeople.length})</button>}{isCEO&&<button className={tab==="daily"?"active":""} onClick={()=>setTab("daily")}><BarChart3 size={15}/> Daily reports</button>}{isCEO&&<button className={tab==="funding"?"active":""} onClick={()=>setTab("funding")}><FileText size={15}/> Funding applications ({applicationPackages.length})</button>}</div>
      {tab==="tasks"&&<div className="cs-panel">
        {canSeeAll&&<form className="cs-task-form" onSubmit={createTask}><h3><Plus size={17}/> Assign a department task</h3><div className="cs-form-grid"><label>Task title<input required value={taskDraft.title} onChange={e=>setTaskDraft(v=>({...v,title:e.target.value}))} placeholder="What must be done?"/></label><label>Department<select value={taskDraft.department} onChange={e=>setTaskDraft(v=>({...v,department:e.target.value}))}>{DEPARTMENTS.map(d=><option key={d}>{d}</option>)}</select></label><label>Assign to<select value={taskDraft.assigned_to} onChange={e=>setTaskDraft(v=>({...v,assigned_to:e.target.value}))}><option value="">Department queue (unassigned)</option>{people.filter(p=>normalizeDepartment(p.department)===taskDraft.department).map(p=><option key={p.id} value={p.id}>{p.full_name||p.id}</option>)}</select></label><label>Due date<input type="date" value={taskDraft.due_date} onChange={e=>setTaskDraft(v=>({...v,due_date:e.target.value}))}/></label></div><label>Instructions<textarea rows="2" value={taskDraft.description} onChange={e=>setTaskDraft(v=>({...v,description:e.target.value}))} placeholder="Expected work and deliverable"/></label><button className="cs-primary" disabled={busy}>Create task</button></form>}
        {deptTasks.length?deptTasks.map(task=><article className="cs-task-row" key={task.id}><div className="cs-task-status"><span className={"cs-dot "+(isDone(task)?"done":task.status==="in_progress"?"progress":"pending")}/></div><div className="cs-task-main"><strong>{task.title}</strong>{task.description&&<p>{task.description}</p>}<small>{task.assigned_to?(people.find(p=>p.id===task.assigned_to)?.full_name||(task.assigned_to===session.user.id?profile.full_name:"Assigned team member")):"Department queue"} · Due {prettyDate(task.due_date)}</small>{task.employee_notes&&<blockquote>{task.employee_notes}</blockquote>}{task.review_feedback&&<p className="cs-warning">Review feedback: {task.review_feedback}</p>}{!canSeeAll&&(!isManager||task.assigned_to===session.user.id||(!task.assigned_to&&["staff","member"].includes(role)))&&["not_submitted","changes_requested"].includes(task.approval_status)&&<div className="cs-task-update"><textarea rows="2" placeholder="Add progress or a completion note" value={taskNotes[task.id]??task.employee_notes??""} onChange={e=>setTaskNotes(v=>({...v,[task.id]:e.target.value}))}/><button className="cs-secondary" onClick={()=>updateEmployeeTask(task,"in_progress")}>Save progress</button><button className="cs-primary" onClick={()=>updateEmployeeTask(task,"submitted")}>Submit completed work</button></div>}</div><span className={"cs-task-badge "+(isDone(task)?"done":"")}>{statusLabel(task.status)}</span></article>):<div className="cs-empty"><ClipboardList size={24}/><strong>No tasks recorded for this department yet.</strong><span>Tasks assigned to the department will appear here.</span></div>}
      </div>}
      {tab==="reports"&&<div className="cs-panel">
        {!canSeeAll&&<form className="cs-report-form" onSubmit={submitReport}><h3>Submit your department report</h3><p>Your report goes first to the department manager, then to the CEO after verification.</p><label>Report title<input required minLength="3" maxLength="180" value={reportTitle} onChange={e=>setReportTitle(e.target.value)} placeholder="Weekly production progress"/></label><label>Reporting period<input value={reportPeriod} onChange={e=>setReportPeriod(e.target.value)} placeholder="e.g. 1–7 January 2027"/></label><label>Work completed, current progress and next steps<textarea required minLength="10" maxLength="20000" rows="6" value={reportBody} onChange={e=>setReportBody(e.target.value)} placeholder="Describe completed work, tasks in progress, blockers, resources needed and planned next steps."/></label><button className="cs-primary" disabled={busy}>Submit report</button></form>}
        {deptReports.length?deptReports.map(report=><article className="cs-report-card" key={report.id}><div className="cs-report-top"><div><strong>{report.title}</strong><small>{prettyDate(report.created_at)} · {report.reporting_period||"Period not specified"}</small></div><span className={"cs-report-status "+report.status}>{statusLabel(report.status)}</span></div><p className="cs-report-body">{report.report_body}</p>{report.manager_review_note&&<p className="cs-review-note"><b>Manager note:</b> {report.manager_review_note}</p>}{report.ceo_decision_note&&<p className="cs-review-note"><b>CEO note:</b> {report.ceo_decision_note}</p>}{!canSeeAll&&report.employee_id===session.user.id&&report.status==="changes_requested"&&<div className="cs-review-actions"><textarea rows="4" placeholder="Update your report based on the manager feedback" value={resubmissionNotes[report.id]||report.report_body} onChange={e=>setResubmissionNotes(v=>({...v,[report.id]:e.target.value}))}/><button className="cs-primary" onClick={()=>resubmitReport(report)}>Resubmit report</button></div>}
          {isManager&&report.status==="submitted"&&<div className="cs-review-actions"><textarea rows="2" placeholder="Manager review note (optional)" value={reviewNotes[report.id]||""} onChange={e=>setReviewNotes(v=>({...v,[report.id]:e.target.value}))}/><button className="cs-primary" onClick={()=>managerReview(report,"manager_verified")}><Check size={15}/> Verify and send to CEO</button><button className="cs-secondary" onClick={()=>managerReview(report,"changes_requested")}>Request changes</button></div>}
          {isCEO&&report.status==="manager_verified"&&<div className="cs-review-actions"><textarea rows="2" placeholder="CEO decision note (optional)" value={decisionNotes[report.id]||""} onChange={e=>setDecisionNotes(v=>({...v,[report.id]:e.target.value}))}/><button className="cs-primary" onClick={()=>ceoDecision(report,"approved")}><ShieldCheck size={15}/> Approve report</button><button className="cs-secondary" onClick={()=>ceoDecision(report,"changes_requested")}>Return for changes</button><button className="cs-danger" onClick={()=>ceoDecision(report,"rejected")}>Reject</button></div>}
        </article>):<div className="cs-empty"><FileText size={24}/><strong>No submitted reports for this department.</strong><span>Reports appear here when employees submit them.</span></div>}
      </div>}
      {tab==="team"&&canSeeAll&&<div className="cs-panel">{deptPeople.length?deptPeople.map(person=><article className="cs-team-row" key={person.id}><div className="cs-avatar">{(person.full_name||"T").slice(0,1).toUpperCase()}</div><div><strong>{person.full_name||"Team member"}</strong><small>{person.position||person.role} · {person.department}</small></div><span>{person.role}</span></article>):<div className="cs-empty"><Users size={24}/><strong>No team members assigned to this department.</strong></div>}</div>}
      {tab==="funding"&&isCEO&&<div className="cs-panel">
        <div className="cs-daily-action"><div><h3>Funding & opportunity command centre</h3><p>One private record for requirements, CEO edits, submission evidence and funder responses.</p></div></div>
        <form className="cs-task-form" onSubmit={createApplicationPackage}>
          <h3>Start an application workspace</h3>
          <div className="cs-form-grid">
            <label>Saved funding opportunity<select required value={packageOpportunity} onChange={e=>setPackageOpportunity(e.target.value)}><option value="">Choose opportunity</option>{opportunities.map(o=><option key={o.id} value={o.id}>{o.title} — {o.organization}</option>)}</select></label>
            <label>Project name<input required value={packageProject} onChange={e=>setPackageProject(e.target.value)} placeholder="e.g. MOVE WHILE AFRAID"/></label>
            <label>Submission route<select value={packageMode} onChange={e=>setPackageMode(e.target.value)}><option value="manual">Manual submission</option><option value="automatic">Automatic, where an approved funder integration exists</option></select></label>
          </div>
          <button className="cs-primary" disabled={packageBusy||!opportunities.length}>{packageBusy?"Creating…":"Create secure application workspace"}</button>
          {!opportunities.length&&<small>Save an opportunity first in the Opportunities workspace.</small>}
        </form>
        <div className="cs-funding-note"><strong>Automatic and manual routes</strong><span>Automatic submission and response tracking need a supported funder API, authorised credentials and a tested integration. Until connected, the system provides a clear manual fallback and never marks an unsubmitted application as submitted.</span></div>
        {applicationPackages.length?applicationPackages.map(pkg=>{
          const opp=opportunities.find(o=>o.id===pkg.opportunity_id),docs=Array.isArray(pkg.documents)?pkg.documents:[],events=packageEvents.filter(e=>e.package_id===pkg.id),complete=docs.filter(d=>d.status==="complete").length;
          return <article className="cs-report-card cs-funding-card" key={pkg.id}>
            <div className="cs-report-top"><div><strong>{pkg.project_name}</strong><small>{opp?.title||"Funding opportunity"} · {opp?.organization||""} · Deadline {prettyDate(opp?.deadline)}</small></div><span className={"cs-report-status "+(pkg.funder_decision==="accepted"?"approved":"")}>{statusLabel(pkg.status)}</span></div>
            <div className="cs-funding-stats"><span><b>{complete}/{docs.length}</b> documents complete</span><span><b>{pkg.submission_mode==="automatic"?"Automatic route":"Manual route"}</b></span><span><b>{statusLabel(pkg.funder_decision)}</b> funder decision</span></div>
            {pkg.eligibility_assessment&&<div className="cs-funding-note"><strong>AI eligibility assessment · Draft only</strong><span>{pkg.eligibility_assessment}</span><small>Source review: {pkg.source_status||"not available"}</small></div>}
            {Array.isArray(pkg.recommended_next_steps)&&pkg.recommended_next_steps.length>0&&<details className="cs-history"><summary>Recommended next steps ({pkg.recommended_next_steps.length})</summary>{pkg.recommended_next_steps.map((item,i)=><div key={i}><small>{item}</small></div>)}</details>}
            {Array.isArray(pkg.research_notes)&&pkg.research_notes.length>0&&<details className="cs-history"><summary>AI research notes ({pkg.research_notes.length})</summary>{pkg.research_notes.map((item,i)=><div key={i}><small>{item}</small></div>)}</details>}
            {pkg.application_url&&<p className="cs-muted">Official application page: <a href={pkg.application_url} target="_blank" rel="noreferrer">{pkg.application_url}</a></p>}
            <details className="cs-doc-list" open><summary>Application documents and CEO edits</summary>
              {docs.map((doc,index)=><details className="cs-doc-item" key={doc.id||index}><summary>{doc.title} — {doc.status==="complete"?"Complete":doc.status==="drafted"?"Draft saved":"Not started"}</summary><textarea rows="5" defaultValue={doc.draft||""} placeholder="Use verified company and project information only." onBlur={e=>{if(e.target.value!==(doc.draft||"")){const next=docs.map((d,i)=>i===index?{...d,draft:e.target.value,status:e.target.value.trim()?"drafted":"not_started"}:d);saveApplicationPackage(pkg,{documents:next});}}}/><button className="cs-secondary" onClick={()=>{const next=docs.map((d,i)=>i===index?{...d,status:d.status==="complete"?"drafted":"complete"}:d);saveApplicationPackage(pkg,{documents:next});}}>{doc.status==="complete"?"Mark incomplete":"Verify and mark complete"}</button></details>)}
            </details>
            <label>Internal / CEO notes<textarea rows="2" defaultValue={pkg.internal_notes||""} placeholder="Verified notes, clarifications and internal actions." onBlur={e=>{if(e.target.value!==(pkg.internal_notes||""))saveApplicationPackage(pkg,{internal_notes:e.target.value});}}/></label>
            <label>Funder submission reference<input defaultValue={pkg.confirmation_reference||""} placeholder="Receipt or application reference" onBlur={e=>{if(e.target.value!==(pkg.confirmation_reference||""))saveApplicationPackage(pkg,{confirmation_reference:e.target.value});}}/></label>
            {Array.isArray(pkg.requirements)&&pkg.requirements.length>0&&<details className="cs-history"><summary>Funder requirements ({pkg.requirements.length})</summary>{pkg.requirements.map((req,i)=><div key={i}><b>{req.requirement||String(req)}</b><small>{req.evidence||"Evidence not supplied"} · {req.mandatory===false?"Optional":"Mandatory / confirm"}</small></div>)}</details>}
            {Array.isArray(pkg.missing_information)&&pkg.missing_information.length>0&&<details className="cs-history" open><summary>Missing information ({pkg.missing_information.length})</summary>{pkg.missing_information.map((item,i)=><div key={i}><small>{item}</small></div>)}</details>}
            <div className="cs-funding-actions">
              {pkg.status!=="submitted"&&pkg.funder_decision==="pending"&&<button className="cs-secondary" disabled={preparingPackageId===pkg.id} onClick={()=>prepareApplicationWithAI(pkg)}>{preparingPackageId===pkg.id?"AI preparing…":"AI prepare / update documents"}</button>}\n              {pkg.status!=="approved_for_submission"&&pkg.status!=="submitted"&&pkg.funder_decision==="pending"&&<button className="cs-primary" onClick={()=>approveApplicationPackage(pkg)} disabled={complete!==docs.length}>CEO approve submission</button>}
              {pkg.status==="approved_for_submission"&&pkg.submission_mode==="manual"&&<button className="cs-primary" onClick={()=>markApplicationSubmitted(pkg,"manual")}>Record manual submission</button>}
              {pkg.status==="approved_for_submission"&&pkg.submission_mode==="automatic"&&<button className="cs-secondary" onClick={()=>markApplicationSubmitted(pkg,"manual")}>Use manual submission fallback</button>}
              {pkg.status==="submitted"&&pkg.funder_decision==="pending"&&<><button className="cs-primary" onClick={()=>recordFunderDecision(pkg,"accepted")}>Record acceptance</button><button className="cs-secondary" onClick={()=>recordFunderDecision(pkg,"changes_requested")}>Funder requested changes</button><button className="cs-danger" onClick={()=>recordFunderDecision(pkg,"rejected")}>Record rejection</button></>}
            </div>
            <p className="cs-muted">CEO approval is recorded separately from actual submission. Award agreements, signatures, banking details and payments always require explicit CEO authorisation.</p>
            <details className="cs-history"><summary>Application audit history ({events.length})</summary>{events.length?events.map(ev=><div key={ev.id}><b>{ev.event_type.replaceAll("_"," ")}</b><small>{prettyDate(ev.created_at)} · {JSON.stringify(ev.event_detail)}</small></div>):<span>No changes recorded yet.</span>}</details>
          </article>;
        }):<div className="cs-empty"><strong>No application packages yet.</strong><span>Choose a saved opportunity to begin.</span></div>}
      </div>}
      {tab==="daily"&&isCEO&&<div className="cs-panel"><div className="cs-daily-action"><div><h3>Company-wide daily department reports</h3><p>Builds one operational report for each department from current saved company records.</p></div><button className="cs-primary" onClick={runDaily} disabled={dailyBusy}><RefreshCw size={15}/> {dailyBusy?"Generating…":"Generate all department reports"}</button></div>{dailyStatus&&<p className="cs-notice">{dailyStatus}</p>}{dailyReports.map(r=><article className="cs-report-card" key={r.id}><div className="cs-report-top"><div><strong>{r.headline}</strong><small>{prettyDate(r.report_date)}</small></div><span className="cs-report-status approved">System report</span></div><pre>{r.report}</pre></article>)}{!dailyReports.length&&<div className="cs-empty"><BarChart3 size={24}/><strong>No daily department reports have been generated yet.</strong><span>Generate reports to see all departments together.</span></div>}</div>}
    </section>
    <footer className="cs-footer"><span>2944KNIGHT LTD · Internal company operations</span><a href="#home">Public website <ArrowUpRight size={14}/></a></footer>
  </main>;
}
