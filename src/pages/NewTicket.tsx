import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Sparkles, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const categories = [
  { value: "hardware", label: "Matériel", subs: ["PC", "Imprimante", "Écran", "Téléphone", "Autre"] },
  { value: "software", label: "Logiciel", subs: ["Installation", "Mise à jour", "Bug", "Licence", "Autre"] },
  { value: "network", label: "Réseau", subs: ["Internet", "VPN", "Wi-Fi", "Serveur", "Autre"] },
  { value: "account", label: "Compte", subs: ["Création", "Réinitialisation", "Permissions", "Désactivation"] },
  { value: "other", label: "Autre", subs: ["Demande spéciale", "Amélioration", "Question"] },
];

type FormErrors = Partial<Record<"subject" | "category" | "description", string>>;

export default function NewTicket() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [aiReasoning, setAiReasoning] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({
    subject: "",
    category: "",
    subcategory: "",
    priority: "normal" as "critical" | "high" | "normal" | "low",
    department: "",
    description: "",
  });

  const selectedCat = categories.find((c) => c.value === form.category);

  const validate = (f = form): FormErrors => {
    const e: FormErrors = {};
    if (!f.subject.trim()) e.subject = "Le titre est obligatoire";
    else if (f.subject.trim().length < 5) e.subject = "Le titre doit contenir au moins 5 caractères";
    else if (f.subject.trim().length > 200) e.subject = "Le titre ne doit pas dépasser 200 caractères";
    if (!f.category) e.category = "Veuillez sélectionner une catégorie";
    if (!f.description.trim()) e.description = "La description est obligatoire";
    else if (f.description.trim().length < 10) e.description = "La description doit contenir au moins 10 caractères";
    else if (f.description.trim().length > 5000) e.description = "La description ne doit pas dépasser 5000 caractères";
    return e;
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(validate());
  };

  const updateField = (field: string, value: string) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (touched[field]) setErrors(validate(updated));
  };

  const handleAIClassify = async () => {
    if (!form.subject && !form.description) {
      toast.error("Remplissez au moins le titre ou la description");
      return;
    }
    setClassifying(true);
    setAiReasoning("");
    try {
      const { data, error } = await supabase.functions.invoke("classify-ticket", {
        body: { subject: form.subject, description: form.description },
      });
      if (error) throw error;
      if (data) {
        const updated = {
          ...form,
          category: data.category || form.category,
          subcategory: data.sub_category || form.subcategory,
          priority: data.priority || form.priority,
        };
        setForm(updated);
        setErrors(validate(updated));
        setAiReasoning(data.reasoning || "");
        toast.success("Classification IA appliquée");
      }
    } catch (e: any) {
      console.error(e);
      toast.error("Erreur classification IA");
    }
    setClassifying(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ subject: true, category: true, description: true });
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      toast.error("Veuillez corriger les erreurs avant de soumettre");
      return;
    }
    if (!user) { toast.error("Vous devez être connecté"); return; }

    setLoading(true);
    const { data: ticketData, error } = await supabase.from("tickets").insert({
      requester_id: user.id,
      subject: form.subject.trim(),
      category: form.category,
      sub_category: form.subcategory,
      priority: form.priority,
      description: form.description.trim(),
      department: form.department || profile?.department || "",
    }).select("id, ticket_number").single();

    if (error) {
      toast.error("Erreur lors de la création du ticket");
      console.error(error);
    } else {
      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action: "ticket_created",
        table_name: "tickets",
        new_value: { subject: form.subject, category: form.category, priority: form.priority },
      });

      const slaMap: Record<string, { response: string; resolution: string }> = {
        critical: { response: "15 min", resolution: "2h" },
        high: { response: "1h", resolution: "24h" },
        normal: { response: "24h", resolution: "48h" },
        low: { response: "48h", resolution: "planifié" },
      };
      const sla = slaMap[form.priority] || slaMap.normal;

      const { data: itRoles } = await supabase.from("user_roles").select("user_id").in("role", ["admin", "manager_it", "technicien"]);
      if (itRoles && itRoles.length > 0) {
        const { data: itProfiles } = await supabase.from("profiles").select("email, user_id").in("user_id", itRoles.map(r => r.user_id));
        const requesterName = profile ? `${profile.first_name} ${profile.last_name}` : user.email;
        const ticketUrl = `${window.location.origin}/tickets/${ticketData?.id || ""}`;

        for (const p of itProfiles || []) {
          supabase.functions.invoke("send-transactional-email", {
            body: {
              templateName: "new-ticket-it",
              recipientEmail: p.email,
              idempotencyKey: `new-ticket-${Date.now()}-${p.user_id}`,
              templateData: {
                ticketNumber: String(ticketData?.ticket_number || "Nouveau"),
                subject: form.subject, category: form.category, priority: form.priority,
                department: form.department || profile?.department || "",
                requesterName, requesterEmail: user.email,
                description: form.description, slaResponse: sla.response, slaResolution: sla.resolution, ticketUrl,
              },
            },
          }).catch(console.error);

          supabase.from("notifications").insert({
            user_id: p.user_id, type: "ticket", title: "Nouveau ticket",
            message: `#${ticketData?.ticket_number || ""} — ${form.subject}`,
            link: `/tickets/${ticketData?.id || ""}`,
          }).then();
        }
      }

      toast.success("Ticket créé avec succès !", { description: "Un technicien sera assigné sous peu." });
      navigate("/tickets");
    }
    setLoading(false);
  };

  const inputClass = (field?: string) => {
    const hasError = field && touched[field] && errors[field as keyof FormErrors];
    return `h-10 w-full rounded-lg border ${hasError ? "border-destructive ring-1 ring-destructive/30" : "border-input"} bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground transition-colors`;
  };

  const FieldError = ({ field }: { field: keyof FormErrors }) => {
    if (!touched[field] || !errors[field]) return null;
    return (
      <p className="flex items-center gap-1 text-xs text-destructive mt-1 animate-fade-in">
        <AlertCircle className="h-3 w-3" /> {errors[field]}
      </p>
    );
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Nouveau ticket</h1>
        <p className="text-sm text-muted-foreground mt-1">Décrivez votre problème ou demande</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-card" noValidate>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">Titre <span className="text-destructive">*</span></label>
          <input className={inputClass("subject")} placeholder="Décrivez brièvement le problème (min. 5 caractères)"
            value={form.subject} onChange={(e) => updateField("subject", e.target.value)} onBlur={() => handleBlur("subject")}
            maxLength={200} />
          <div className="flex justify-between mt-1">
            <FieldError field="subject" />
            <span className="text-[10px] text-muted-foreground ml-auto">{form.subject.length}/200</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">Description détaillée <span className="text-destructive">*</span></label>
          <textarea className={`w-full rounded-lg border ${touched.description && errors.description ? "border-destructive ring-1 ring-destructive/30" : "border-input"} bg-card px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground min-h-[120px] resize-y transition-colors`}
            placeholder="Décrivez en détail le problème rencontré (min. 10 caractères)..." value={form.description}
            onChange={(e) => updateField("description", e.target.value)} onBlur={() => handleBlur("description")}
            maxLength={5000} />
          <div className="flex justify-between mt-1">
            <FieldError field="description" />
            <span className="text-[10px] text-muted-foreground ml-auto">{form.description.length}/5000</span>
          </div>
        </div>

        {/* AI Classification button */}
        <button type="button" onClick={handleAIClassify} disabled={classifying || (!form.subject && !form.description)}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 py-2.5 text-sm font-medium text-primary hover:bg-primary/10 transition-colors disabled:opacity-50">
          {classifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {classifying ? "Analyse IA en cours..." : "🤖 Classifier automatiquement avec l'IA"}
        </button>

        {aiReasoning && (
          <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
            <p className="text-xs font-medium text-primary mb-1">💡 Suggestion IA</p>
            <p className="text-xs text-muted-foreground">{aiReasoning}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Catégorie <span className="text-destructive">*</span></label>
            <select className={inputClass("category")} value={form.category}
              onChange={(e) => { updateField("category", e.target.value); setForm(f => ({ ...f, category: e.target.value, subcategory: "" })); }}
              onBlur={() => handleBlur("category")}>
              <option value="">Sélectionner...</option>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <FieldError field="category" />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Sous-catégorie</label>
            <select className={inputClass()} value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} disabled={!selectedCat}>
              <option value="">Sélectionner...</option>
              {selectedCat?.subs.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Priorité <span className="text-destructive">*</span></label>
            <select className={inputClass()} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as any })}>
              <option value="critical">🔴 Critique — Système bloqué</option>
              <option value="high">🟠 Haute — Impact métier</option>
              <option value="normal">🟢 Normale — Demande standard</option>
              <option value="low">🔵 Faible — Amélioration</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Département</label>
            <select className={inputClass()} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option value="">Sélectionner...</option>
              <option value="Direction">Direction</option>
              <option value="Finance">Finance</option>
              <option value="RH">Ressources Humaines</option>
              <option value="Production">Production</option>
              <option value="Commercial">Commercial</option>
              <option value="Comptabilité">Comptabilité</option>
              <option value="Logistique">Logistique</option>
            </select>
          </div>
        </div>

        {form.priority && (
          <div className="rounded-lg bg-accent/50 border border-accent p-3">
            <p className="text-xs font-medium text-accent-foreground mb-1">SLA applicable</p>
            <p className="text-xs text-muted-foreground">
              {form.priority === "critical" && "⚡ Réponse : 15 min — Résolution : 2h"}
              {form.priority === "high" && "🔥 Réponse : 1h — Résolution : 24h"}
              {form.priority === "normal" && "📋 Réponse : 24h — Résolution : 48h"}
              {form.priority === "low" && "📝 Réponse : 48h — Résolution : planifié"}
            </p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate("/tickets")} className="rounded-lg border border-input px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">Annuler</button>
          <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-lg gradient-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">
            <Send className="h-4 w-4" /> {loading ? "Envoi..." : "Soumettre le ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}
