import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const departments: Record<string, string> = {
  "Film Production": "Assess story, format, production readiness, crew, locations, schedule, budget assumptions, risks and next production steps.",
  "Finance and Funding": "Research suitable grants, funds, investors and financing routes. Never promise returns or commit the company to financing.",
  "Sponsorship and Partnerships": "Identify relevant sponsors, brands, institutions and collaboration prospects. Prepare fit assessments and draft partnership approaches only.",
  "Marketing and PR": "Develop audience positioning, campaign ideas, press angles, content plans and brand visibility recommendations.",
  "Research and Opportunities": "Find relevant film opportunities, grants, labs, competitions, festivals, markets and industry calls. Include deadlines and source links where available.",
  "Legal and Administration": "Flag legal, rights, permits, contracts, insurance, compliance and administrative questions. Do not present output as legal advice.",
  "Human Resources": "Identify likely crew and skills needs, role descriptions, recruitment priorities and team development actions.",
  "Distribution and Film Festivals": "Assess distribution routes, target festivals, eligibility questions, submission materials and release strategy."
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Use POST." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const openAiKey = Deno.env.get("OPENAI_API_KEY");
  if (!supabaseUrl || !serviceKey) return jsonResponse({ error: "Supabase server configuration is missing." }, 500);
  if (!openAiKey) return jsonResponse({ error: "OPENAI_API_KEY secret is not configured yet." }, 503);

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return jsonResponse({ error: "Authentication required." }, 401);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  if (token !== serviceKey) {
    const { data: userData, error: authError } = await admin.auth.getUser(token);
    if (authError || !userData.user) return jsonResponse({ error: "Invalid session." }, 401);
    const { data: profile } = await admin.from("profiles").select("role").eq("id", userData.user.id).single();
    if (!profile || !["ceo", "admin"].includes(profile.role)) return jsonResponse({ error: "CEO or administrator access required." }, 403);
  }

  let requestedJobId: string | null = null;
  try {
    const body = await req.json().catch(() => ({}));
    requestedJobId = typeof body.job_id === "string" ? body.job_id : null;
  } catch { /* use pending queue */ }

  let query = admin.from("ai_agent_jobs").select("id,project_id,department,job_type,attempts").eq("status", "pending").lte("next_run_at", new Date().toISOString()).order("created_at", { ascending: true }).limit(5);
  if (requestedJobId) query = admin.from("ai_agent_jobs").select("id,project_id,department,job_type,attempts").eq("id", requestedJobId).eq("status", "pending").limit(1);
  const { data: jobs, error: queueError } = await query;
  if (queueError) return jsonResponse({ error: queueError.message }, 500);
  if (!jobs?.length) return jsonResponse({ message: "No pending AI department jobs.", processed: 0 });

  const outcomes = [];
  for (const job of jobs) {
    const { data: project, error: projectError } = await admin.from("projects").select("id,title,category,status,summary,created_at").eq("id", job.project_id).single();
    if (projectError || !project) {
      await admin.from("ai_agent_jobs").update({ status: "failed", last_error: "Project not found." }).eq("id", job.id);
      outcomes.push({ job_id: job.id, status: "failed", error: "Project not found." });
      continue;
    }

    // Atomically claim the job so a manual CEO run and the scheduled worker cannot process it twice.
    const { data: claimed, error: claimError } = await admin.from("ai_agent_jobs")
      .update({ status: "processing", attempts: job.attempts + 1, updated_at: new Date().toISOString() })
      .eq("id", job.id).eq("status", "pending").select("id").maybeSingle();
    if (claimError || !claimed) {
      outcomes.push({ job_id: job.id, status: "skipped", reason: "Already claimed by another worker." });
      continue;
    }
    const { data: run, error: runError } = await admin.from("ai_agent_runs").insert({
      job_id: job.id, project_id: project.id, department: job.department, status: "running"
    }).select("id").single();
    if (runError || !run) {
      await admin.from("ai_agent_jobs").update({ status: "failed", last_error: runError?.message || "Could not create run." }).eq("id", job.id);
      outcomes.push({ job_id: job.id, status: "failed", error: runError?.message });
      continue;
    }

    const task = departments[job.department] || "Review the project and suggest practical next steps.";
    const instructions = `You are the ${job.department} department of 2944KNIGHT LTD, a film and creative production company based in Rwanda working internationally.
Your assignment: ${task}
Review this project and produce useful, realistic work. Use web search for current opportunities and factual claims when relevant. Prefer official funder, festival, institution and organization sources. Never invent organizations, contacts, deadlines, eligibility rules or URLs. If something cannot be verified, label it "needs verification". Consider Rwanda-based applicants and international eligibility.
Return ONLY valid JSON in this exact shape:
{"overview":"short assessment","priority_actions":[{"title":"...","summary":"...","proposed_action":"...","source_url":null,"evidence":"..."}],"opportunities":[{"title":"...","organization":"...","summary":"...","deadline":null,"source_url":null,"eligibility":"..."}],"risks":["..."],"questions_for_ceo":["..."]}
Use 2-5 practical items at most. Do not send messages, submit applications, publish content, make purchases, sign agreements or contact anyone. All recommendations are drafts for CEO review.`;

    try {
      const aiResponse = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": `Bearer ${openAiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-6.2-astra",
          tools: [{ type: "web_search" }],
          input: [{ role: "system", content: instructions }, { role: "user", content: `Project details:\nTitle: ${project.title}\nCategory: ${project.category}\nStatus: ${project.status}\nSummary: ${project.summary || "Not provided"}\nDepartment: ${job.department}\nWork type: ${job.job_type}` }]
        })
      });
      const aiBody = await aiResponse.json();
      if (!aiResponse.ok) throw new Error(aiBody?.error?.message || `OpenAI request failed (${aiResponse.status}).`);
      const outputText = aiBody.output_text || (aiBody.output || []).flatMap((item: any) => item.content || []).map((part: any) => part.text || "").join("\n");
      const cleaned = outputText.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
      const result = JSON.parse(cleaned);
      const approvals = [
        ...(Array.isArray(result.priority_actions) ? result.priority_actions.map((item: any) => ({ ...item, item_type: "department_action" })) : []),
        ...(Array.isArray(result.opportunities) ? result.opportunities.map((item: any) => ({ ...item, item_type: "opportunity" })) : [])
      ];
      if (approvals.length) {
        const rows = approvals.map((item: any) => ({
          project_id: project.id, agent_run_id: run.id, department: job.department,
          item_type: item.item_type, title: String(item.title || "AI recommendation").slice(0, 300),
          summary: String(item.summary || item.evidence || "").slice(0, 5000),
          source_url: item.source_url || null, proposed_action: item.proposed_action || null,
          details: item
        }));
        const { error: approvalError } = await admin.from("ceo_approvals").insert(rows);
        if (approvalError) throw approvalError;
      }
      await admin.from("ai_agent_runs").update({ status: "completed", result, completed_at: new Date().toISOString() }).eq("id", run.id);
      await admin.from("ai_agent_jobs").update({
        status: "pending",
        next_run_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        last_error: null,
        updated_at: new Date().toISOString()
      }).eq("id", job.id);
      outcomes.push({ job_id: job.id, department: job.department, status: "completed", approvals_created: approvals.length });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown agent error";
      await admin.from("ai_agent_runs").update({ status: "failed", error: message, completed_at: new Date().toISOString() }).eq("id", run.id);
      const retry = job.attempts + 1 < 4;
      await admin.from("ai_agent_jobs").update({
        status: retry ? "pending" : "failed",
        next_run_at: new Date(Date.now() + Math.min(6, job.attempts + 1) * 30 * 60 * 1000).toISOString(),
        last_error: message,
        updated_at: new Date().toISOString()
      }).eq("id", job.id);
      outcomes.push({ job_id: job.id, department: job.department, status: "failed", error: message });
    }
  }

  return jsonResponse({ processed: outcomes.length, outcomes });
});
