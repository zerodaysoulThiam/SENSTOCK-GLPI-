import { useState, useEffect } from "react";
import { History, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface HistoryEntry {
  id: string;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  created_at: string;
}

interface Props {
  ticketId: string;
  profiles: Record<string, string>;
}

const fieldLabels: Record<string, string> = {
  status: "Statut",
  priority: "Priorité",
  assigned_to: "Assigné à",
  category: "Catégorie",
  sub_category: "Sous-catégorie",
  subject: "Titre",
  description: "Description",
  department: "Département",
  resolution_note: "Note de résolution",
};

const statusLabels: Record<string, string> = {
  open: "Ouvert",
  assigned: "Assigné",
  in_progress: "En cours",
  pending: "En attente",
  resolved: "Résolu",
  closed: "Fermé",
  reopened: "Réouvert",
};

const priorityLabels: Record<string, string> = {
  critical: "🔴 Critique",
  high: "🟠 Haute",
  normal: "🟢 Normale",
  low: "🔵 Faible",
};

export default function TicketHistoryTab({ ticketId, profiles }: Props) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("ticket_history").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: false });
      if (data) setHistory(data as HistoryEntry[]);
      setLoading(false);
    };
    load();
  }, [ticketId]);

  const formatValue = (field: string, value: string | null): string => {
    if (!value) return "—";
    if (field === "status") return statusLabels[value] || value;
    if (field === "priority") return priorityLabels[value] || value;
    if (field === "assigned_to") return profiles[value] || value.slice(0, 8) + "...";
    if (value.length > 100) return value.slice(0, 100) + "…";
    return value;
  };

  if (loading) return <div className="flex items-center justify-center py-8"><div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-2">
      {history.map(entry => (
        <div key={entry.id} className="rounded-lg border border-border bg-card p-3 flex items-start gap-3">
          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
            <History className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-foreground">{profiles[entry.changed_by] || "Système"}</span>
              <span className="text-xs text-muted-foreground">a modifié</span>
              <span className="text-xs font-medium bg-primary/10 text-primary px-1.5 py-0.5 rounded">{fieldLabels[entry.field_name] || entry.field_name}</span>
            </div>
            <div className="flex items-center gap-2 mt-1.5 text-xs">
              <span className="px-2 py-0.5 rounded bg-destructive/10 text-destructive max-w-[200px] truncate">{formatValue(entry.field_name, entry.old_value)}</span>
              <ArrowRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
              <span className="px-2 py-0.5 rounded bg-success/10 text-success max-w-[200px] truncate">{formatValue(entry.field_name, entry.new_value)}</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">{new Date(entry.created_at).toLocaleString("fr-FR")}</p>
          </div>
        </div>
      ))}
      {history.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Aucune modification enregistrée</p>}
    </div>
  );
}
