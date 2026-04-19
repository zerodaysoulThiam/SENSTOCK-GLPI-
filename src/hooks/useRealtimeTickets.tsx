import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import confetti from "canvas-confetti";
import { toast } from "sonner";

/**
 * Listens to ticket changes in realtime.
 * - Triggers confetti when a critical/high ticket transitions to resolved/closed.
 * - Calls onChange so parent can refetch.
 */
export function useRealtimeTickets(onChange?: () => void) {
  useEffect(() => {
    const channel = supabase
      .channel("tickets-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tickets" },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const oldRow: any = payload.old;
            const newRow: any = payload.new;
            const becameResolved =
              ["resolved", "closed"].includes(newRow.status) &&
              !["resolved", "closed"].includes(oldRow.status);
            if (becameResolved) {
              if (["critical", "high"].includes(newRow.priority)) {
                confetti({
                  particleCount: 150,
                  spread: 90,
                  origin: { y: 0.6 },
                  colors: ["#3B82F6", "#22C55E", "#F59E0B", "#EC4899"],
                });
                toast.success(`🎉 Ticket #${newRow.ticket_number} résolu !`, {
                  description: newRow.subject,
                });
              }
            }
          }
          onChange?.();
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [onChange]);
}
