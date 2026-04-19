import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Activity, AlertTriangle, Zap, TrendingUp, Users, Clock, Server, Terminal } from "lucide-react";
import { Input } from "@/components/ui/input";

interface T { id: string; ticket_number: number; subject: string; status: string; priority: string; created_at: string; assigned_to: string | null; requester_id: string; sla_breached: boolean; category: string; }

const PRIORITY_COLOR: Record<string, string> = {
  critical: "text-destructive",
  high: "text-warning",
  normal: "text-primary",
  low: "text-muted-foreground",
};

export default function CommanderMode() {
  const [tickets, setTickets] = useState<T[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [now, setNow] = useState(new Date());
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const load = async () => {
      const [{ data: t }, { data: p }] = await Promise.all([
        supabase.from("tickets").select("id, ticket_number, subject, status, priority, created_at, assigned_to, requester_id, sla_breached, category").order("created_at", { ascending: false }).limit(200),
        supabase.from("profiles").select("user_id, first_name, last_name"),
      ]);
      setTickets((t as any) || []);
      const map: Record<string, string> = {};
      p?.forEach((u: any) => { map[u.user_id] = `${u.first_name?.[0] || ""}${u.last_name?.[0] || ""}`.toUpperCase() || "?"; });
      setProfiles(map);
      setLoading(false);
    };
    load();
    const ch = supabase.channel("commander").on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const stats = useMemo(() => {
    const open = tickets.filter(t => !["resolved", "closed"].includes(t.status));
    return {
      total: tickets.length,
      open: open.length,
      critical: tickets.filter(t => t.priority === "critical" && !["resolved", "closed"].includes(t.status)).length,
      sla: tickets.filter(t => t.sla_breached).length,
      assigned: tickets.filter(t => t.assigned_to).length,
      todayCount: tickets.filter(t => new Date(t.created_at).toDateString() === new Date().toDateString()).length,
    };
  }, [tickets]);

  const byCategory = useMemo(() => {
    const m: Record<string, number> = {};
    tickets.forEach(t => { if (!["resolved", "closed"].includes(t.status)) m[t.category] = (m[t.category] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [tickets]);

  const recent = useMemo(() => {
    const f = filter.toLowerCase();
    return tickets.filter(t => !f || t.subject.toLowerCase().includes(f) || String(t.ticket_number).includes(f)).slice(0, 30);
  }, [tickets, filter]);

  const critical = useMemo(() => tickets.filter(t => t.priority === "critical" && !["resolved", "closed"].includes(t.status)).slice(0, 8), [tickets]);
  const slaList = useMemo(() => tickets.filter(t => t.sla_breached && !["resolved", "closed"].includes(t.status)).slice(0, 8), [tickets]);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-3 animate-fade-in font-mono">
      {/* Top status bar */}
      <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-gradient-to-r from-primary/10 to-card px-4 py-2 text-xs">
        <div className="flex items-center gap-3">
          <Terminal className="h-4 w-4 text-primary" />
          <span className="font-bold tracking-wider text-primary">COMMANDER MODE</span>
          <span className="text-muted-foreground">SENSTOCK ITSM v2.0</span>
        </div>
        <div className="flex items-center gap-4 text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" /> LIVE</span>
          <span>{now.toLocaleString("fr-FR")}</span>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
        <Kpi icon={Activity} label="OUVERTS" value={stats.open} color="text-primary" />
        <Kpi icon={AlertTriangle} label="CRITIQUES" value={stats.critical} color="text-destructive" pulse={stats.critical > 0} />
        <Kpi icon={Zap} label="SLA KO" value={stats.sla} color="text-warning" pulse={stats.sla > 0} />
        <Kpi icon={Users} label="ASSIGNÉS" value={stats.assigned} color="text-success" />
        <Kpi icon={TrendingUp} label="AUJOURD'HUI" value={stats.todayCount} color="text-primary" />
        <Kpi icon={Server} label="TOTAL" value={stats.total} color="text-foreground" />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Live feed */}
        <div className="lg:col-span-7 rounded-lg border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-1.5">
            <span className="text-[11px] font-bold text-muted-foreground tracking-wider">▸ FLUX TICKETS</span>
            <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="filtre..." className="h-6 w-32 text-xs font-mono" />
          </div>
          <div className="max-h-[560px] overflow-auto text-[11px]">
            <table className="w-full">
              <thead className="bg-muted/20 text-muted-foreground sticky top-0">
                <tr>
                  <th className="px-2 py-1 text-left">#</th>
                  <th className="px-2 py-1 text-left">PRI</th>
                  <th className="px-2 py-1 text-left">STATUT</th>
                  <th className="px-2 py-1 text-left">SUJET</th>
                  <th className="px-2 py-1 text-left">CAT</th>
                  <th className="px-2 py-1 text-left">ASS</th>
                  <th className="px-2 py-1 text-left">AGE</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(t => (
                  <tr key={t.id} className="border-t border-border/50 hover:bg-primary/5">
                    <td className="px-2 py-1"><Link to={`/tickets/${t.id}`} className="text-primary hover:underline">{t.ticket_number}</Link></td>
                    <td className={`px-2 py-1 font-bold uppercase ${PRIORITY_COLOR[t.priority]}`}>{t.priority.slice(0, 4)}</td>
                    <td className="px-2 py-1 uppercase text-muted-foreground">{t.status.slice(0, 8)}</td>
                    <td className="px-2 py-1 text-foreground truncate max-w-[200px]">{t.subject}</td>
                    <td className="px-2 py-1 text-muted-foreground truncate max-w-[80px]">{t.category}</td>
                    <td className="px-2 py-1 text-muted-foreground">{t.assigned_to ? profiles[t.assigned_to] || "?" : "—"}</td>
                    <td className="px-2 py-1 text-muted-foreground">{ago(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-5 space-y-3">
          <Panel title="🚨 ALERTES CRITIQUES" empty="Aucune alerte critique active">
            {critical.map(t => (
              <Link key={t.id} to={`/tickets/${t.id}`} className="block px-2 py-1.5 hover:bg-destructive/10 border-l-2 border-destructive">
                <div className="flex justify-between text-[11px]">
                  <span className="text-destructive font-bold">#{t.ticket_number}</span>
                  <span className="text-muted-foreground">{ago(t.created_at)}</span>
                </div>
                <div className="text-xs text-foreground truncate">{t.subject}</div>
              </Link>
            ))}
          </Panel>

          <Panel title="⏰ SLA DÉPASSÉS" empty="Aucun SLA dépassé">
            {slaList.map(t => (
              <Link key={t.id} to={`/tickets/${t.id}`} className="block px-2 py-1.5 hover:bg-warning/10 border-l-2 border-warning">
                <div className="flex justify-between text-[11px]">
                  <span className="text-warning font-bold">#{t.ticket_number}</span>
                  <span className="text-muted-foreground">{t.priority}</span>
                </div>
                <div className="text-xs text-foreground truncate">{t.subject}</div>
              </Link>
            ))}
          </Panel>

          <Panel title="📊 RÉPARTITION CATÉGORIES" empty="—">
            {byCategory.map(([cat, n]) => {
              const max = Math.max(...byCategory.map(c => c[1]));
              return (
                <div key={cat} className="px-2 py-1">
                  <div className="flex justify-between text-[11px] mb-0.5"><span className="text-foreground">{cat}</span><span className="text-muted-foreground font-bold">{n}</span></div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary to-primary/60" style={{ width: `${(n / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, color, pulse }: any) {
  return (
    <div className={`rounded-lg border border-border bg-card px-3 py-2 ${pulse ? "animate-pulse border-destructive/50" : ""}`}>
      <div className="flex items-center justify-between">
        <span className="text-[9px] tracking-widest text-muted-foreground">{label}</span>
        <Icon className={`h-3 w-3 ${color}`} />
      </div>
      <p className={`text-2xl font-bold tabular-nums ${color}`}>{value}</p>
    </div>
  );
}

function Panel({ title, children, empty }: { title: string; children: React.ReactNode; empty: string }) {
  const isEmpty = !children || (Array.isArray(children) && children.length === 0);
  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border bg-muted/30 px-3 py-1.5 text-[11px] font-bold tracking-wider text-muted-foreground">{title}</div>
      <div className="max-h-56 overflow-auto">
        {isEmpty ? <p className="p-3 text-[11px] text-muted-foreground text-center">{empty}</p> : children}
      </div>
    </div>
  );
}

function ago(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}j`;
}
