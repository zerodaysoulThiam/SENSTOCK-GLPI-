import { useEffect, useState } from "react";
import { Sparkles, RefreshCw, AlertTriangle, ArrowRight, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { PriorityBadge } from "./TicketStatusBadge";
import { toast } from "sonner";

interface PriorityItem {
  ticket_id: string;
  rank: number;
  urgency_score: number;
  reason: string;
  suggested_tech_id?: string;
  suggested_tech_name: string;
  ticket: { ticket_number: number; subject: string; priority: string; status: string } | null;
}

export default function AIPriorityPanel() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PriorityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastRun, setLastRun] = useState<Date | null>(null);

  const analyze = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("prioritize-tickets");
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setItems(data?.priorities || []);
      setLastRun(new Date());
    } catch (e: any) {
      toast.error("Analyse IA échouée", { description: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { analyze(); }, []);

  const assignTech = async (ticketId: string, techId: string, techName: string) => {
    const { error } = await supabase.from("tickets").update({ assigned_to: techId, status: "assigned", t1_assigned: new Date().toISOString() }).eq("id", ticketId);
    if (error) toast.error("Erreur d'assignation");
    else { toast.success(`Assigné à ${techName}`); analyze(); }
  };

  const scoreColor = (s: number) => s >= 80 ? "text-destructive" : s >= 60 ? "text-warning" : "text-primary";

  return (
    <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
      <div className="border-b border-border px-4 py-3 flex items-center justify-between bg-gradient-to-r from-primary/5 to-transparent">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Priorisation IA</h3>
            <p className="text-[11px] text-muted-foreground">{lastRun ? `Analysé à ${lastRun.toLocaleTimeString("fr-FR")}` : "Calcul en cours…"}</p>
          </div>
        </div>
        <button onClick={analyze} disabled={loading} className="p-2 rounded-lg hover:bg-muted transition-colors disabled:opacity-50" title="Réanalyser">
          <RefreshCw className={`h-4 w-4 text-muted-foreground ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="divide-y divide-border max-h-[480px] overflow-y-auto">
        {loading && items.length === 0 && (
          <div className="p-8 text-center">
            <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-muted-foreground">L'IA analyse vos tickets…</p>
          </div>
        )}
        {!loading && items.length === 0 && (
          <div className="p-8 text-center text-sm text-muted-foreground">Aucun ticket urgent à prioriser</div>
        )}
        {items.map((item, idx) => (
          <div key={item.ticket_id} className="p-3 hover:bg-muted/30 transition-colors">
            <div className="flex items-start gap-3">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${idx === 0 ? "bg-destructive text-destructive-foreground" : idx < 3 ? "bg-warning text-warning-foreground" : "bg-muted text-muted-foreground"}`}>
                {item.rank}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <button onClick={() => navigate(`/tickets/${item.ticket_id}`)} className="font-mono text-xs font-medium text-primary hover:underline">
                    TK-{item.ticket?.ticket_number}
                  </button>
                  {item.ticket && <PriorityBadge priority={item.ticket.priority.toUpperCase()} />}
                  <span className={`ml-auto text-xs font-bold ${scoreColor(item.urgency_score)}`}>
                    {item.urgency_score}/100
                  </span>
                </div>
                <p className="text-sm text-foreground truncate">{item.ticket?.subject}</p>
                <p className="text-[11px] text-muted-foreground mt-1 flex items-start gap-1">
                  <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span>{item.reason}</span>
                </p>
                {item.suggested_tech_id && item.suggested_tech_name && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Suggéré:</span>
                    <span className="text-[11px] font-medium text-foreground">{item.suggested_tech_name}</span>
                    <button onClick={() => assignTech(item.ticket_id, item.suggested_tech_id!, item.suggested_tech_name)}
                      className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                      <UserPlus className="h-3 w-3" /> Assigner
                    </button>
                  </div>
                )}
                <button onClick={() => navigate(`/tickets/${item.ticket_id}`)} className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-primary hover:underline">
                  Ouvrir <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
