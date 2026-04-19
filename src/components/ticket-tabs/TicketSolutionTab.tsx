import { useState, useEffect } from "react";
import { CheckCircle2, BookOpen, Plus, Lightbulb } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Solution {
  id: string;
  solution_type: string;
  content: string;
  kb_article_id: string | null;
  save_to_kb: boolean;
  created_by: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
}

interface Props {
  ticketId: string;
  profiles: Record<string, string>;
}

const typeLabels: Record<string, { label: string; color: string }> = {
  workaround: { label: "Contournement", color: "bg-warning/10 text-warning" },
  definitive: { label: "Définitive", color: "bg-success/10 text-success" },
  escalation: { label: "Escalade", color: "bg-destructive/10 text-destructive" },
};

export default function TicketSolutionTab({ ticketId, profiles }: Props) {
  const { user, isTechOrAbove } = useAuth();
  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ solution_type: "definitive", content: "", save_to_kb: false });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("ticket_solutions").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: false });
    if (data) setSolutions(data as Solution[]);
  };

  useEffect(() => { load(); }, [ticketId]);

  const [solError, setSolError] = useState("");

  const handleAdd = async () => {
    if (!form.content.trim()) { setSolError("La description de la solution est obligatoire"); return; }
    if (form.content.trim().length < 10) { setSolError("La description doit contenir au moins 10 caractères"); return; }
    if (!user) return;
    setSolError("");
    setSubmitting(true);
    const { error } = await supabase.from("ticket_solutions").insert({
      ticket_id: ticketId,
      solution_type: form.solution_type,
      content: form.content.trim(),
      save_to_kb: form.save_to_kb,
      created_by: user.id,
    });
    if (error) toast.error("Erreur: " + error.message);
    else { toast.success("Solution ajoutée"); setForm({ solution_type: "definitive", content: "", save_to_kb: false }); setShowForm(false); load(); }
    setSubmitting(false);
  };

  const handleApprove = async (solutionId: string) => {
    if (!user) return;
    const { error } = await supabase.from("ticket_solutions").update({ approved_by: user.id, approved_at: new Date().toISOString() }).eq("id", solutionId);
    if (error) toast.error("Erreur"); else { toast.success("Solution approuvée"); load(); }
  };

  return (
    <div className="space-y-4">
      {/* Solutions list */}
      {solutions.map(sol => {
        const typeCfg = typeLabels[sol.solution_type] || typeLabels.workaround;
        return (
          <div key={sol.id} className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-warning" />
                <span className={`text-xs font-medium px-2 py-0.5 rounded ${typeCfg.color}`}>{typeCfg.label}</span>
                {sol.approved_at && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-success/10 text-success flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Approuvée
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground">{new Date(sol.created_at).toLocaleString("fr-FR")}</span>
            </div>
            <p className="text-sm text-foreground whitespace-pre-wrap">{sol.content}</p>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Par {profiles[sol.created_by] || "—"}</span>
              <div className="flex gap-2">
                {sol.save_to_kb && (
                  <span className="flex items-center gap-1 text-primary"><BookOpen className="h-3 w-3" /> Sauvée en KB</span>
                )}
                {!sol.approved_at && isTechOrAbove && (
                  <button onClick={() => handleApprove(sol.id)} className="text-success hover:underline font-medium">Approuver</button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {solutions.length === 0 && !showForm && (
        <p className="text-center text-sm text-muted-foreground py-8">Aucune solution proposée</p>
      )}

      {/* Add form */}
      {isTechOrAbove && (
        <>
          {showForm ? (
            <div className="rounded-lg border border-border bg-card p-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Type de solution</label>
                <select value={form.solution_type} onChange={e => setForm({ ...form, solution_type: e.target.value })}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="definitive">Définitive</option>
                  <option value="workaround">Contournement</option>
                  <option value="escalation">Escalade</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Description de la solution *</label>
                <textarea value={form.content} onChange={e => { setForm({ ...form, content: e.target.value }); setSolError(""); }}
                  placeholder="Décrivez la solution appliquée (min. 10 caractères)..." rows={5} maxLength={5000}
                  className={`w-full rounded-lg border ${solError ? "border-destructive" : "border-input"} bg-background px-3 py-2 text-sm resize-y`} />
                {solError && <p className="text-xs text-destructive mt-1">{solError}</p>}
                <span className="text-[10px] text-muted-foreground text-right block">{form.content.length}/5000</span>
              </div>
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input type="checkbox" checked={form.save_to_kb} onChange={e => setForm({ ...form, save_to_kb: e.target.checked })} className="rounded border-input" />
                <BookOpen className="h-3.5 w-3.5" /> Sauvegarder dans la base de connaissances
              </label>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowForm(false)} className="px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted rounded-lg">Annuler</button>
                <button onClick={handleAdd} disabled={!form.content.trim() || submitting}
                  className="px-3 py-1.5 text-sm font-medium bg-success text-white rounded-lg hover:opacity-90 disabled:opacity-50">
                  Enregistrer la solution
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowForm(true)}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed border-border py-3 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
              <Plus className="h-4 w-4" /> Proposer une solution
            </button>
          )}
        </>
      )}
    </div>
  );
}
