import { useState, useEffect } from "react";
import { Bell, Check, CheckCheck, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
    if (data) setNotifications(data as Notification[]);
  };

  useEffect(() => {
    load();
    if (!user) return;
    const channel = supabase.channel("user-notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, (payload) => {
        const newNotif = payload.new as Notification;
        setNotifications(prev => [newNotif, ...prev].slice(0, 20));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  // Group notifications by ticket link (collapse multiple events on the same ticket)
  const grouped = (() => {
    const map = new Map<string, { latest: Notification; count: number; unreadCount: number; items: Notification[] }>();
    for (const n of notifications) {
      const key = n.link || n.id;
      const existing = map.get(key);
      if (existing) {
        existing.count++;
        if (!n.is_read) existing.unreadCount++;
        existing.items.push(n);
      } else {
        map.set(key, { latest: n, count: 1, unreadCount: n.is_read ? 0 : 1, items: [n] });
      }
    }
    return Array.from(map.values());
  })();

  const markRead = async (ids: string[]) => {
    if (ids.length === 0) return;
    await supabase.from("notifications").update({ is_read: true }).in("id", ids);
    setNotifications(prev => prev.map(n => ids.includes(n.id) ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    if (!user) return;
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
    await markRead(unreadIds);
  };

  const handleClick = (group: { latest: Notification; items: Notification[] }) => {
    markRead(group.items.filter(n => !n.is_read).map(n => n.id));
    if (group.latest.link) { navigate(group.latest.link); setOpen(false); }
  };

  const typeColors: Record<string, string> = {
    ticket: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    error: "bg-destructive",
    info: "bg-info",
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative p-2 rounded-lg hover:bg-sidebar-accent transition-colors text-sidebar-muted hover:text-sidebar-foreground">
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4.5 min-w-[18px] flex items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white px-1">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-full ml-2 bottom-0 z-50 w-80 rounded-xl border border-border bg-card shadow-elevated overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <CheckCheck className="h-3 w-3" /> Tout lire
                  </button>
                )}
                <button onClick={() => setOpen(false)} className="p-1 rounded hover:bg-muted ml-1">
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-border">
              {grouped.map(g => (
                <button key={g.latest.id} onClick={() => handleClick(g)}
                  className={`w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors ${g.unreadCount > 0 ? "bg-primary/5" : ""}`}>
                  <div className="flex items-start gap-2.5">
                    <div className={`h-2 w-2 rounded-full mt-1.5 flex-shrink-0 ${typeColors[g.latest.type] || "bg-muted"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className={`text-xs flex-1 truncate ${g.unreadCount > 0 ? "font-semibold text-foreground" : "font-medium text-muted-foreground"}`}>{g.latest.title}</p>
                        {g.count > 1 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary flex-shrink-0">×{g.count}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{g.latest.message}</p>
                      <p className="text-[10px] text-muted-foreground/70 mt-1">{new Date(g.latest.created_at).toLocaleString("fr-FR")}</p>
                    </div>
                  </div>
                </button>
              ))}
              {grouped.length === 0 && <p className="text-center text-xs text-muted-foreground py-6">Aucune notification</p>}
            </div>

          </div>
        </>
      )}
    </div>
  );
}
