import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const tools = [
  {
    type: "function",
    function: {
      name: "create_ticket",
      description: "Créer un nouveau ticket IT pour l'utilisateur courant",
      parameters: {
        type: "object",
        properties: {
          subject: { type: "string" },
          description: { type: "string" },
          category: { type: "string", enum: ["Matériel", "Logiciel", "Réseau", "Compte / Accès", "Email", "Imprimante", "Téléphonie", "Autre"] },
          priority: { type: "string", enum: ["critical", "high", "normal", "low"] },
        },
        required: ["subject", "description", "category", "priority"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_my_tickets",
      description: "Lister les tickets de l'utilisateur courant (créés ou assignés)",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["all", "open", "assigned", "in_progress", "resolved", "closed"] },
          limit: { type: "number" },
        },
        required: ["status", "limit"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_knowledge_base",
      description: "Rechercher des articles dans la base de connaissances",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_ticket_stats",
      description: "Obtenir les statistiques globales : ouverts, en cours, résolus, critiques, SLA dépassés",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "assign_ticket",
      description: "Assigner un ticket à un technicien (admin/manager uniquement)",
      parameters: {
        type: "object",
        properties: {
          ticket_id: { type: "string" },
          assignee_email: { type: "string" },
        },
        required: ["ticket_id", "assignee_email"],
        additionalProperties: false,
      },
    },
  },
];

async function executeTool(name: string, args: any, userId: string, isPrivileged: boolean) {
  const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE);
  switch (name) {
    case "create_ticket": {
      const { data: profile } = await sb.from("profiles").select("department").eq("user_id", userId).maybeSingle();
      const { data, error } = await sb.from("tickets").insert({
        subject: args.subject, description: args.description, category: args.category,
        priority: args.priority, requester_id: userId, department: profile?.department || "",
      }).select("id, ticket_number").single();
      if (error) return { error: error.message };
      return { success: true, ticket_id: data.id, ticket_number: data.ticket_number, link: `/tickets/${data.id}` };
    }
    case "list_my_tickets": {
      let q = sb.from("tickets").select("id, ticket_number, subject, status, priority, created_at")
        .or(`requester_id.eq.${userId},assigned_to.eq.${userId}`)
        .order("created_at", { ascending: false }).limit(args.limit || 10);
      if (args.status && args.status !== "all") q = q.eq("status", args.status);
      const { data, error } = await q;
      if (error) return { error: error.message };
      return { tickets: data };
    }
    case "search_knowledge_base": {
      const { data, error } = await sb.from("knowledge_articles")
        .select("id, title, category, content")
        .eq("is_published", true)
        .or(`title.ilike.%${args.query}%,content.ilike.%${args.query}%`)
        .limit(5);
      if (error) return { error: error.message };
      return { articles: data?.map((a: any) => ({ ...a, content: a.content.slice(0, 300) })) };
    }
    case "get_ticket_stats": {
      const { data } = await sb.from("tickets").select("status, priority, sla_breached");
      const stats = { total: data?.length || 0, open: 0, in_progress: 0, resolved: 0, critical: 0, sla_breached: 0 };
      data?.forEach((t: any) => {
        if (t.status === "open" || t.status === "assigned") stats.open++;
        if (t.status === "in_progress") stats.in_progress++;
        if (t.status === "resolved" || t.status === "closed") stats.resolved++;
        if (t.priority === "critical") stats.critical++;
        if (t.sla_breached) stats.sla_breached++;
      });
      return stats;
    }
    case "assign_ticket": {
      if (!isPrivileged) return { error: "Permission refusée : admin/manager uniquement" };
      const { data: prof } = await sb.from("profiles").select("user_id").eq("email", args.assignee_email).maybeSingle();
      if (!prof) return { error: "Utilisateur introuvable" };
      const { error } = await sb.from("tickets").update({ assigned_to: prof.user_id, status: "assigned", t1_assigned: new Date().toISOString() }).eq("id", args.ticket_id);
      if (error) return { error: error.message };
      return { success: true };
    }
  }
  return { error: "Outil inconnu" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Identify user
    const authHeader = req.headers.get("Authorization") || "";
    const sbAuth = createClient(SUPABASE_URL, SUPABASE_ANON, { global: { headers: { Authorization: authHeader } } });
    const { data: userData } = await sbAuth.auth.getUser();
    const userId = userData?.user?.id;
    if (!userId) return new Response(JSON.stringify({ error: "Non authentifié" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const sbSvc = createClient(SUPABASE_URL, SUPABASE_SERVICE);
    const { data: roleRow } = await sbSvc.from("user_roles").select("role").eq("user_id", userId).maybeSingle();
    const role = roleRow?.role;
    const isPrivileged = role === "admin" || role === "manager_it";

    const systemPrompt = `Tu es l'assistant ChatOps de SENSTOCK ITSM. Tu peux RÉELLEMENT effectuer des actions via les outils :
- create_ticket : crée un ticket pour l'utilisateur
- list_my_tickets : liste ses tickets
- search_knowledge_base : cherche dans la KB
- get_ticket_stats : stats globales
- assign_ticket : assigne (admin/manager)

Utilisateur courant : rôle=${role || "utilisateur"}, privilégié=${isPrivileged}.

Règles :
- Quand l'utilisateur demande "crée un ticket pour X", utilise create_ticket directement (déduis catégorie+priorité du contexte)
- Pour les questions techniques, cherche d'abord dans la KB
- Réponds en français, markdown, concis
- Après une action réussie, confirme avec un emoji ✅ et le lien si dispo
- SLA : Critique 15min/2h, Haute 1h/24h, Normale 24h/48h, Basse 48h/planifié`;

    const conversation = [{ role: "system", content: systemPrompt }, ...messages];
    const maxIterations = 5;
    let finalResponse: any = null;

    for (let i = 0; i < maxIterations; i++) {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: conversation, tools, tool_choice: "auto" }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "Trop de requêtes" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Crédits IA épuisés" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        const t = await response.text(); console.error("AI error:", response.status, t);
        return new Response(JSON.stringify({ error: "Erreur IA" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const data = await response.json();
      const msg = data.choices?.[0]?.message;
      if (!msg) break;

      if (msg.tool_calls && msg.tool_calls.length > 0) {
        conversation.push(msg);
        for (const tc of msg.tool_calls) {
          const args = JSON.parse(tc.function.arguments || "{}");
          const result = await executeTool(tc.function.name, args, userId, isPrivileged);
          conversation.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(result) });
        }
        continue;
      }

      finalResponse = msg.content || "";
      break;
    }

    return new Response(JSON.stringify({ content: finalResponse || "Aucune réponse." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("chat-assistant error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erreur inconnue" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
