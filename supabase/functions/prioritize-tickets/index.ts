import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Fetch open tickets
    const { data: tickets } = await supabase
      .from("tickets")
      .select("id, ticket_number, subject, description, category, priority, status, t0_created, sla_resolution_deadline, sla_breached, assigned_to, department")
      .not("status", "in", "(closed,resolved)")
      .order("t0_created", { ascending: false })
      .limit(50);

    if (!tickets || tickets.length === 0) {
      return new Response(JSON.stringify({ priorities: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch technicians + their current load
    const { data: techRoles } = await supabase.from("user_roles").select("user_id").in("role", ["technicien", "manager_it"]);
    const techIds = techRoles?.map((r: any) => r.user_id) || [];
    const { data: techProfiles } = await supabase.from("profiles").select("user_id, first_name, last_name, department").in("user_id", techIds);

    const loadMap: Record<string, number> = {};
    tickets.forEach((t: any) => { if (t.assigned_to) loadMap[t.assigned_to] = (loadMap[t.assigned_to] || 0) + 1; });

    const techList = (techProfiles || []).map((p: any) => ({
      id: p.user_id,
      name: `${p.first_name} ${p.last_name}`,
      department: p.department,
      currentLoad: loadMap[p.user_id] || 0,
    }));

    const now = new Date();
    const ticketSummary = tickets.map((t: any) => {
      const ageHrs = (now.getTime() - new Date(t.t0_created).getTime()) / 3600000;
      const slaLeftHrs = t.sla_resolution_deadline ? (new Date(t.sla_resolution_deadline).getTime() - now.getTime()) / 3600000 : null;
      return { id: t.id, num: t.ticket_number, subject: t.subject, cat: t.category, prio: t.priority, status: t.status, ageHrs: Math.round(ageHrs * 10) / 10, slaLeftHrs: slaLeftHrs ? Math.round(slaLeftHrs * 10) / 10 : null, breached: t.sla_breached, assigned: !!t.assigned_to, dept: t.department };
    });

    const systemPrompt = `Tu es un expert en gestion ITSM. Analyse les tickets ouverts et retourne un classement par ordre d'urgence de traitement.

Critères:
- Priorité critique/haute en premier
- SLA dépassé ou bientôt dépassé = urgent
- Tickets non assignés en priorité
- Ancienneté du ticket
- Suggère le meilleur technicien selon: charge actuelle, département (match avec celui du ticket)

Retourne via la fonction prioritize_tickets les 8 tickets les plus urgents, classés.`;

    const userMsg = `TICKETS OUVERTS:\n${JSON.stringify(ticketSummary)}\n\nTECHNICIENS DISPONIBLES:\n${JSON.stringify(techList)}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMsg }],
        tools: [{
          type: "function",
          function: {
            name: "prioritize_tickets",
            description: "Retourne le classement urgent des tickets",
            parameters: {
              type: "object",
              properties: {
                priorities: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      ticket_id: { type: "string" },
                      rank: { type: "number", description: "1 = le plus urgent" },
                      urgency_score: { type: "number", description: "0-100" },
                      reason: { type: "string", description: "Pourquoi urgent (max 80 chars)" },
                      suggested_tech_id: { type: "string", description: "UUID du technicien recommandé ou vide" },
                      suggested_tech_name: { type: "string" },
                    },
                    required: ["ticket_id", "rank", "urgency_score", "reason", "suggested_tech_name"],
                  },
                },
              },
              required: ["priorities"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "prioritize_tickets" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Crédits IA épuisés" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await response.text();
      console.error("AI error:", t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const args = toolCall ? JSON.parse(toolCall.function.arguments) : { priorities: [] };

    // Enrich with ticket info
    const ticketMap: Record<string, any> = {};
    tickets.forEach((t: any) => { ticketMap[t.id] = t; });
    const enriched = (args.priorities || []).map((p: any) => ({
      ...p,
      ticket: ticketMap[p.ticket_id] ? {
        ticket_number: ticketMap[p.ticket_id].ticket_number,
        subject: ticketMap[p.ticket_id].subject,
        priority: ticketMap[p.ticket_id].priority,
        status: ticketMap[p.ticket_id].status,
      } : null,
    })).filter((p: any) => p.ticket).sort((a: any, b: any) => a.rank - b.rank);

    return new Response(JSON.stringify({ priorities: enriched }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("prioritize-tickets error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
