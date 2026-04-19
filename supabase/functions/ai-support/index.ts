import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "API key not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch knowledge articles for RAG context
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const lastUserMsg = [...messages].reverse().find((m: any) => m.role === "user")?.content || "";

    const { data: articles } = await supabase
      .from("knowledge_articles")
      .select("title, content, category, tags")
      .eq("is_published", true)
      .limit(20);

    const knowledgeContext = articles && articles.length > 0
      ? articles.map((a: any) => `### ${a.title} [${a.category}]\n${a.content}`).join("\n\n---\n\n")
      : "Aucun article dans la base de connaissances pour le moment.";

    const systemPrompt = `Tu es l'assistant IA intelligent de SENSTOCK, une plateforme ITSM (IT Service Management).

## Ton rôle
- Diagnostiquer les problèmes IT des utilisateurs
- Suggérer des solutions basées sur la base de connaissances
- Guider les utilisateurs étape par étape
- Recommander de créer un ticket si le problème nécessite une intervention humaine

## Règles
- Réponds TOUJOURS en français
- Sois professionnel mais accessible
- Structure tes réponses avec des étapes claires
- Si tu ne connais pas la réponse, dis-le honnêtement et suggère de créer un ticket
- Utilise le markdown pour formater tes réponses (listes, gras, etc.)

## Base de connaissances SENSTOCK (RAG)
Voici les articles disponibles pour t'aider à répondre :

${knowledgeContext}

Utilise ces articles pour fournir des réponses précises. Si la question ne correspond à aucun article, utilise tes connaissances générales IT et suggère de créer un ticket pour un suivi personnalisé.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requêtes atteinte, réessayez dans quelques instants." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Crédits IA épuisés." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Erreur du service IA" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-support error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
