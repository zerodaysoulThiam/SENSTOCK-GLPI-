import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface PresenceUser {
  user_id: string;
  name: string;
  color: string;
  online_at: string;
}

const COLORS = ["#3B82F6", "#22C55E", "#F59E0B", "#EC4899", "#A855F7", "#06B6D4", "#EF4444", "#84CC16"];

function colorFromId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return COLORS[Math.abs(h) % COLORS.length];
}

/**
 * Tracks who is currently viewing the same ticket via Supabase Presence.
 * Returns the list of online users (excluding the current user) with assigned colors.
 */
export function useTicketPresence(ticketId: string | undefined) {
  const { user, profile } = useAuth();
  const [users, setUsers] = useState<PresenceUser[]>([]);
  const channelRef = useRef<any>(null);

  useEffect(() => {
    if (!ticketId || !user) return;

    const channel = supabase.channel(`ticket-presence-${ticketId}`, {
      config: { presence: { key: user.id } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as any;
        const all: PresenceUser[] = [];
        Object.entries(state).forEach(([uid, metas]: any) => {
          const m = metas[0];
          if (uid !== user.id) all.push(m);
        });
        setUsers(all);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: user.id,
            name: profile ? `${profile.first_name} ${profile.last_name}`.trim() || "Utilisateur" : "Utilisateur",
            color: colorFromId(user.id),
            online_at: new Date().toISOString(),
          });
        }
      });

    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, [ticketId, user, profile]);

  return users;
}

export function PresenceAvatars({ users }: { users: PresenceUser[] }) {
  if (users.length === 0) return null;
  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-muted-foreground mr-1">En ligne :</span>
      <div className="flex -space-x-2">
        {users.slice(0, 5).map((u) => (
          <div
            key={u.user_id}
            title={u.name}
            className={cn(
              "h-7 w-7 rounded-full border-2 border-card flex items-center justify-center text-xs font-bold text-white shadow-sm",
              "ring-2 ring-success/50 animate-pulse"
            )}
            style={{ backgroundColor: u.color }}
          >
            {u.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
          </div>
        ))}
        {users.length > 5 && (
          <div className="h-7 w-7 rounded-full border-2 border-card bg-muted flex items-center justify-center text-xs font-bold text-foreground">
            +{users.length - 5}
          </div>
        )}
      </div>
    </div>
  );
}
