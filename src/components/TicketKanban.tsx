import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PriorityBadge } from "./TicketStatusBadge";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Clock, User } from "lucide-react";

interface TicketRow {
  id: string;
  ticket_number: number;
  subject: string;
  priority: string;
  status: string;
  category: string;
  requester_id: string;
  assigned_to: string | null;
  t0_created: string;
}

interface Props {
  tickets: TicketRow[];
  profiles: Record<string, string>;
  onUpdate: () => void;
}

const COLUMNS: { key: string; label: string; color: string }[] = [
  { key: "open", label: "Ouvert", color: "border-t-info" },
  { key: "assigned", label: "Assigné", color: "border-t-primary" },
  { key: "in_progress", label: "En cours", color: "border-t-warning" },
  { key: "pending", label: "En attente", color: "border-t-muted-foreground" },
  { key: "resolved", label: "Résolu", color: "border-t-success" },
  { key: "closed", label: "Fermé", color: "border-t-muted" },
];

export default function TicketKanban({ tickets, profiles, onUpdate }: Props) {
  const navigate = useNavigate();
  const { isTechOrAbove } = useAuth();

  const onDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("ticketId", id);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("ticketId");
    if (!id) return;
    const ticket = tickets.find((t) => t.id === id);
    if (!ticket || ticket.status === newStatus) return;
    if (!isTechOrAbove) {
      toast.error("Action réservée aux techniciens");
      return;
    }
    const updates: any = { status: newStatus };
    const now = new Date().toISOString();
    if (newStatus === "in_progress" && !ticket.assigned_to) updates.t3_started = now;
    if (newStatus === "resolved") updates.t4_resolved = now;
    if (newStatus === "closed") updates.t6_closed = now;

    const { error } = await supabase.from("tickets").update(updates).eq("id", id);
    if (error) toast.error("Erreur : " + error.message);
    else {
      toast.success("Statut mis à jour");
      onUpdate();
    }
  };

  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-3 min-w-full">
        {COLUMNS.map((col) => {
          const items = tickets.filter((t) => t.status === col.key);
          return (
            <div
              key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => onDrop(e, col.key)}
              className={`rounded-xl border border-border bg-card border-t-4 ${col.color} flex flex-col min-h-[400px]`}
            >
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-border sticky top-0 bg-card rounded-t-xl">
                <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  {col.label}
                </h3>
                <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {items.length}
                </span>
              </div>
              <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[70vh]">
                {items.map((t) => (
                  <div
                    key={t.id}
                    draggable={isTechOrAbove}
                    onDragStart={(e) => onDragStart(e, t.id)}
                    onClick={() => navigate(`/tickets/${t.id}`)}
                    className={`rounded-lg border border-border bg-background p-2.5 hover:shadow-card transition-all ${
                      isTechOrAbove ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-[10px] font-bold text-primary">
                        TK-{t.ticket_number}
                      </span>
                      <PriorityBadge priority={t.priority.toUpperCase()} />
                    </div>
                    <p className="text-xs font-medium text-foreground line-clamp-2 mb-1.5">
                      {t.subject}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-2.5 w-2.5" />
                        {profiles[t.requester_id]?.split(" ")[0] || "—"}
                      </span>
                      <span className="inline-flex items-center gap-1 ml-auto">
                        <Clock className="h-2.5 w-2.5" />
                        {new Date(t.t0_created).toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="flex items-center justify-center h-24 text-[11px] text-muted-foreground italic">
                    Vide
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
