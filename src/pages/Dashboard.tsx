import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ticket, CheckCircle2, AlertTriangle, BarChart3, TrendingUp, Clock, Users, Star,
  Eye, UsersRound, Globe, Calendar, StickyNote, XCircle, ChevronRight,
} from "lucide-react";
import StatCard from "../components/StatCard";
import imgOpenTickets from "@/assets/dashboard/open-tickets.png";
import imgResolved from "@/assets/dashboard/resolved.png";
import imgUrgent from "@/assets/dashboard/urgent.png";
import imgSla from "@/assets/dashboard/sla.png";
import { StatusBadge, PriorityBadge } from "../components/TicketStatusBadge";
import AIPriorityPanel from "../components/AIPriorityPanel";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRealtimeTickets } from "@/hooks/useRealtimeTickets";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend,
} from "recharts";

interface TicketRow {
  id: string;
  ticket_number: number;
  subject: string;
  category: string;
  priority: string;
  status: string;
  department: string;
  t0_created: string;
  t4_resolved: string | null;
  requester_id: string;
  assigned_to: string | null;
  sla_breached: boolean | null;
  satisfaction_rating: number | null;
  description: string;
}

type ViewTab = "personal" | "group" | "global" | "stats";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, role, isTechOrAbove, isManagerOrAdmin, profile } = useAuth();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [activeView, setActiveView] = useState<ViewTab>("personal");

  const load = async () => {
    const { data: ticketData } = await supabase.from("tickets").select("*").order("t0_created", { ascending: false });
    if (ticketData) setTickets(ticketData as TicketRow[]);
    const { data: profileData } = await supabase.from("profiles").select("user_id, first_name, last_name, department");
    if (profileData) {
      const map: Record<string, string> = {};
      profileData.forEach((p: any) => { map[p.user_id] = `${p.first_name} ${p.last_name}`; });
      setProfiles(map);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useRealtimeTickets(load);

  // Computed data
  const myTickets = tickets.filter(t => t.requester_id === user?.id);
  const myAssigned = tickets.filter(t => t.assigned_to === user?.id);
  const myDeptTickets = tickets.filter(t => t.department === profile?.department && profile?.department);
  const openTickets = tickets.filter(t => !["closed", "resolved"].includes(t.status));
  const todayStr = new Date().toISOString().split("T")[0];
  const resolvedToday = tickets.filter(t => t.status === "resolved" && t.t0_created?.startsWith(todayStr)).length;
  const urgentTickets = tickets.filter(t => !["closed", "resolved"].includes(t.status) && ["critical", "high"].includes(t.priority));
  const slaBreached = tickets.filter(t => t.sla_breached).length;
  const slaCompliance = tickets.length > 0 ? Math.round(((tickets.length - slaBreached) / tickets.length) * 100) : 100;
  const resolvedTickets = tickets.filter(t => t.t4_resolved);
  const avgResolutionMs = resolvedTickets.length > 0
    ? resolvedTickets.reduce((sum, t) => sum + (new Date(t.t4_resolved!).getTime() - new Date(t.t0_created).getTime()), 0) / resolvedTickets.length : 0;
  const avgResolutionHrs = Math.round(avgResolutionMs / 3600000);
  const ratedTickets = tickets.filter(t => t.satisfaction_rating != null);
  const avgCSAT = ratedTickets.length > 0 ? (ratedTickets.reduce((s, t) => s + (t.satisfaction_rating || 0), 0) / ratedTickets.length).toFixed(1) : "—";

  // GLPI-style ticket groups
  const myOpenTickets = myTickets.filter(t => !["closed", "resolved"].includes(t.status));
  const myRejectedSolutions = myTickets.filter(t => t.status === "reopened");
  const ticketsToProcess = myAssigned.filter(t => ["assigned", "open"].includes(t.status));
  const ticketsInProgress = myAssigned.filter(t => t.status === "in_progress");
  const ticketsPending = myAssigned.filter(t => t.status === "pending");
  const ticketsToValidate = myTickets.filter(t => t.status === "resolved");

  // Charts data
  const catCounts: Record<string, number> = {};
  tickets.forEach(t => { catCounts[t.category] = (catCounts[t.category] || 0) + 1; });
  const catColors = ["hsl(210, 100%, 50%)", "hsl(210, 100%, 65%)", "hsl(142, 72%, 42%)", "hsl(38, 92%, 50%)", "hsl(0, 84%, 60%)"];
  const categoryData = Object.entries(catCounts).map(([name, value], i) => ({ name, value, fill: catColors[i % catColors.length] }));

  const statusCounts: Record<string, number> = {};
  tickets.forEach(t => { statusCounts[t.status] = (statusCounts[t.status] || 0) + 1; });
  const statusColors: Record<string, string> = { open: "hsl(210, 100%, 50%)", assigned: "hsl(210, 100%, 65%)", in_progress: "hsl(38, 92%, 50%)", pending: "hsl(215, 15%, 50%)", resolved: "hsl(142, 72%, 42%)", closed: "hsl(215, 15%, 70%)", reopened: "hsl(0, 84%, 60%)" };
  const statusLabels: Record<string, string> = { open: "Ouvert", assigned: "Assigné", in_progress: "En cours", pending: "En attente", resolved: "Résolu", closed: "Fermé", reopened: "Réouvert" };
  const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name: statusLabels[name] || name, value, fill: statusColors[name] || "#999" }));

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return { date: d.toISOString().split("T")[0], label: d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }), created: 0, resolved: 0 };
  });
  tickets.forEach(t => {
    const dateStr = t.t0_created.split("T")[0];
    const day = last7Days.find(d => d.date === dateStr);
    if (day) day.created++;
    if (t.t4_resolved) { const resDay = last7Days.find(d => d.date === t.t4_resolved!.split("T")[0]); if (resDay) resDay.resolved++; }
  });

  const techLoad: Record<string, number> = {};
  openTickets.forEach(t => { if (t.assigned_to) techLoad[t.assigned_to] = (techLoad[t.assigned_to] || 0) + 1; });
  const techLoadData = Object.entries(techLoad).map(([id, count]) => ({ name: profiles[id] || id.slice(0, 8), tickets: count })).sort((a, b) => b.tickets - a.tickets).slice(0, 8);

  const priorityCounts: Record<string, number> = {};
  openTickets.forEach(t => { priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1; });
  const priorityColors: Record<string, string> = { critical: "hsl(0, 84%, 60%)", high: "hsl(25, 95%, 53%)", normal: "hsl(142, 72%, 42%)", low: "hsl(210, 100%, 50%)" };
  const priorityLabels: Record<string, string> = { critical: "Critique", high: "Haute", normal: "Normale", low: "Faible" };
  const priorityData = Object.entries(priorityCounts).map(([name, value]) => ({ name: priorityLabels[name] || name, value, fill: priorityColors[name] || "#999" }));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const viewTabs = [
    { key: "personal" as const, label: "Vue personnelle", icon: Eye },
    { key: "group" as const, label: "Vue groupe", icon: UsersRound },
    { key: "global" as const, label: "Vue globale", icon: Globe },
    { key: "stats" as const, label: "Statistiques", icon: BarChart3 },
  ];

  const TicketTable = ({ title, items, badge }: { title: string; items: TicketRow[]; badge?: string }) => (
    <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
      <div className="border-b border-border px-4 py-3 flex items-center justify-between bg-muted/30">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <span className="inline-flex items-center justify-center h-5 min-w-[20px] rounded-full bg-primary text-primary-foreground text-[10px] font-bold px-1.5">
          {items.length}
        </span>
      </div>
      {items.length > 0 ? (
        <div className="divide-y divide-border">
          <div className="grid grid-cols-12 gap-2 px-4 py-2 text-[11px] font-medium text-muted-foreground uppercase tracking-wider bg-muted/20">
            <div className="col-span-1">ID</div>
            <div className="col-span-3">Demandeur</div>
            <div className="col-span-2">Catégorie</div>
            <div className="col-span-4">Description</div>
            <div className="col-span-1">Priorité</div>
            <div className="col-span-1">Statut</div>
          </div>
          {items.slice(0, 10).map(ticket => (
            <div key={ticket.id} className="grid grid-cols-12 gap-2 px-4 py-2.5 hover:bg-muted/30 transition-colors cursor-pointer items-center"
              onClick={() => navigate(`/tickets/${ticket.id}`)}>
              <div className="col-span-1 font-mono text-xs font-medium text-primary">TK-{ticket.ticket_number}</div>
              <div className="col-span-3 text-sm text-foreground truncate">{profiles[ticket.requester_id] || "—"}</div>
              <div className="col-span-2 text-xs text-muted-foreground">{ticket.category}</div>
              <div className="col-span-4 text-xs text-muted-foreground truncate">{ticket.subject}</div>
              <div className="col-span-1"><PriorityBadge priority={ticket.priority.toUpperCase()} /></div>
              <div className="col-span-1"><StatusBadge status={ticket.status.toUpperCase()} /></div>
            </div>
          ))}
          {items.length > 10 && (
            <div className="px-4 py-2 text-center">
              <button onClick={() => navigate("/tickets")} className="text-xs text-primary hover:underline flex items-center gap-1 mx-auto">
                Voir tous ({items.length}) <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="px-4 py-6 text-center text-sm text-muted-foreground">Aucun ticket</div>
      )}
    </div>
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Accueil</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {profile ? `${profile.first_name} ${profile.last_name}` : "Utilisateur"} — SENSTOCK ITSM
          </p>
        </div>
      </div>

      {/* GLPI-style view tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-muted/50 p-1 w-fit border border-border">
        {viewTabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveView(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all ${
                activeView === tab.key
                  ? "bg-card text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ===== VUE PERSONNELLE ===== */}
      {activeView === "personal" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: ticket lists */}
          <div className="lg:col-span-2 space-y-4">
            {myRejectedSolutions.length > 0 && (
              <TicketTable title="Vos tickets ayant une solution rejetée" items={myRejectedSolutions} />
            )}
            {isTechOrAbove && ticketsToProcess.length > 0 && (
              <TicketTable title="Tickets à traiter" items={ticketsToProcess} />
            )}
            {ticketsToValidate.length > 0 && (
              <TicketTable title="Tickets résolus — à valider" items={ticketsToValidate} />
            )}
            {isTechOrAbove && ticketsInProgress.length > 0 && (
              <TicketTable title="Tickets en cours" items={ticketsInProgress} />
            )}
            {isTechOrAbove && ticketsPending.length > 0 && (
              <TicketTable title="Tickets en attente" items={ticketsPending} />
            )}
            {myOpenTickets.length > 0 && (
              <TicketTable title="Vos tickets ouverts" items={myOpenTickets} />
            )}
            {myRejectedSolutions.length === 0 && ticketsToProcess.length === 0 && ticketsToValidate.length === 0 && ticketsInProgress.length === 0 && ticketsPending.length === 0 && myOpenTickets.length === 0 && (
              <div className="rounded-xl border border-border bg-card p-12 text-center shadow-card">
                <CheckCircle2 className="h-12 w-12 text-success mx-auto mb-3 opacity-50" />
                <h3 className="text-lg font-semibold text-foreground">Tout est à jour</h3>
                <p className="text-sm text-muted-foreground mt-1">Aucun ticket nécessitant votre attention</p>
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-4">
            {isTechOrAbove && <AIPriorityPanel />}
            {/* Planning */}
            <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
              <div className="border-b border-border px-4 py-3 bg-muted/30">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><Calendar className="h-4 w-4" /> Votre planning</h3>
              </div>
              <div className="p-4">
                {isTechOrAbove && myAssigned.filter(t => !["closed", "resolved"].includes(t.status)).length > 0 ? (
                  <div className="space-y-2">
                    {myAssigned.filter(t => !["closed", "resolved"].includes(t.status)).slice(0, 5).map(t => (
                      <div key={t.id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-muted/50 rounded-lg p-2 transition-colors" onClick={() => navigate(`/tickets/${t.id}`)}>
                        <div className={`h-2 w-2 rounded-full flex-shrink-0 ${t.priority === "critical" ? "bg-destructive" : t.priority === "high" ? "bg-warning" : "bg-primary"}`} />
                        <span className="font-mono text-primary font-medium">TK-{t.ticket_number}</span>
                        <span className="text-foreground truncate flex-1">{t.subject}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">Aucun événement à afficher</p>
                )}
              </div>
            </div>

            {/* Quick stats */}
            <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
              <div className="border-b border-border px-4 py-3 bg-muted/30">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><BarChart3 className="h-4 w-4" /> Résumé</h3>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Mes tickets ouverts</span>
                  <span className="font-bold text-foreground">{myOpenTickets.length}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">À valider</span>
                  <span className="font-bold text-success">{ticketsToValidate.length}</span>
                </div>
                {isTechOrAbove && (
                  <>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Assignés à moi</span>
                      <span className="font-bold text-primary">{myAssigned.filter(t => !["closed", "resolved"].includes(t.status)).length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">En attente</span>
                      <span className="font-bold text-warning">{ticketsPending.length}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Satisfaction - if requester */}
            {!isTechOrAbove && ratedTickets.filter(t => t.requester_id === user?.id).length > 0 && (
              <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
                <div className="border-b border-border px-4 py-3 bg-muted/30">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><Star className="h-4 w-4" /> Vos évaluations</h3>
                </div>
                <div className="p-4 text-center">
                  <div className="text-3xl font-bold text-foreground">{avgCSAT}</div>
                  <div className="text-xs text-muted-foreground mt-1">Note moyenne</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== VUE GROUPE ===== */}
      {activeView === "group" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-card">
            <h3 className="text-sm font-semibold text-foreground mb-1">Département : {profile?.department || "Non défini"}</h3>
            <p className="text-xs text-muted-foreground">{myDeptTickets.length} ticket(s) au total dans ce département</p>
          </div>
          <TicketTable title={`Tickets ouverts — ${profile?.department || "Mon département"}`} items={myDeptTickets.filter(t => !["closed", "resolved"].includes(t.status))} />
          <TicketTable title={`Tickets résolus récemment — ${profile?.department || "Mon département"}`} items={myDeptTickets.filter(t => t.status === "resolved").slice(0, 10)} />
        </div>
      )}

      {/* ===== VUE GLOBALE ===== */}
      {activeView === "global" && (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard title="Tickets ouverts" value={openTickets.length} subtitle={`Sur ${tickets.length}`} icon={Ticket} image={imgOpenTickets} variant="primary" />
            <StatCard title="Résolus aujourd'hui" value={resolvedToday} icon={CheckCircle2} image={imgResolved} variant="success" />
            <StatCard title="Urgents" value={urgentTickets.length} icon={AlertTriangle} image={imgUrgent} variant="destructive" />
            <StatCard title="Conformité SLA" value={`${slaCompliance}%`} icon={Clock} image={imgSla} variant={slaCompliance >= 90 ? "success" : "destructive"} />
            <StatCard title="Résolution moy." value={avgResolutionHrs > 0 ? `${avgResolutionHrs}h` : "—"} icon={TrendingUp} />
            <StatCard title="CSAT" value={avgCSAT} icon={Star} variant={Number(avgCSAT) >= 4 ? "success" : undefined} />
          </div>

          {/* Urgent tickets */}
          {urgentTickets.length > 0 && (
            <TicketTable title={`Tickets urgents (${urgentTickets.length})`} items={urgentTickets} />
          )}

          {/* All open tickets */}
          <TicketTable title="Tous les tickets ouverts" items={openTickets} />
        </div>
      )}

      {/* ===== STATISTIQUES ===== */}
      {activeView === "stats" && (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard title="Tickets ouverts" value={openTickets.length} subtitle={`Sur ${tickets.length}`} icon={Ticket} image={imgOpenTickets} variant="primary" />
            <StatCard title="Résolus aujourd'hui" value={resolvedToday} icon={CheckCircle2} image={imgResolved} variant="success" />
            <StatCard title="Urgents" value={urgentTickets.length} icon={AlertTriangle} image={imgUrgent} variant="destructive" />
            <StatCard title="Conformité SLA" value={`${slaCompliance}%`} icon={Clock} image={imgSla} variant={slaCompliance >= 90 ? "success" : "destructive"} />
            <StatCard title="Résolution moy." value={avgResolutionHrs > 0 ? `${avgResolutionHrs}h` : "—"} icon={TrendingUp} />
            <StatCard title="CSAT" value={avgCSAT} icon={Star} variant={Number(avgCSAT) >= 4 ? "success" : undefined} />
          </div>

          {/* Charts row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="text-sm font-semibold text-foreground mb-4">Tendance sur 7 jours</h3>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={last7Days}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(215, 15%, 50%)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(215, 15%, 50%)" }} />
                  <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid hsl(214, 32%, 91%)", fontSize: "12px" }} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Area type="monotone" dataKey="created" fill="hsl(210, 100%, 50%)" fillOpacity={0.1} stroke="hsl(210, 100%, 50%)" strokeWidth={2} name="Créés" />
                  <Area type="monotone" dataKey="resolved" fill="hsl(142, 72%, 42%)" fillOpacity={0.1} stroke="hsl(142, 72%, 42%)" strokeWidth={2} name="Résolus" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="text-sm font-semibold text-foreground mb-4">Par statut</h3>
              {statusData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart><Pie data={statusData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" strokeWidth={2} stroke="hsl(0, 0%, 100%)">{statusData.map((e, i) => <Cell key={i} fill={e.fill} />)}</Pie><Tooltip /></PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1 mt-2">{statusData.map(c => (
                    <div key={c.name} className="flex items-center justify-between text-xs"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.fill }} /><span className="text-muted-foreground">{c.name}</span></div><span className="font-medium text-foreground">{c.value}</span></div>
                  ))}</div>
                </>
              ) : <p className="text-sm text-muted-foreground text-center py-8">Aucune donnée</p>}
            </div>
          </div>

          {/* Charts row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2"><Users className="h-4 w-4" /> Charge techniciens</h3>
              {techLoadData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={techLoadData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(215, 15%, 50%)" }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: "hsl(215, 15%, 50%)" }} width={80} />
                    <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                    <Bar dataKey="tickets" fill="hsl(210, 100%, 50%)" radius={[0, 4, 4, 0]} name="Tickets actifs" />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-sm text-muted-foreground text-center py-8">Aucun ticket assigné</p>}
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="text-sm font-semibold text-foreground mb-4">Par catégorie</h3>
              {categoryData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart><Pie data={categoryData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" strokeWidth={2} stroke="hsl(0, 0%, 100%)">{categoryData.map((e, i) => <Cell key={i} fill={e.fill} />)}</Pie><Tooltip /></PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1 mt-2">{categoryData.map(c => (
                    <div key={c.name} className="flex items-center justify-between text-xs"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.fill }} /><span className="text-muted-foreground">{c.name}</span></div><span className="font-medium text-foreground">{c.value}</span></div>
                  ))}</div>
                </>
              ) : <p className="text-sm text-muted-foreground text-center py-8">Aucune donnée</p>}
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> Par priorité (ouverts)</h3>
              {priorityData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart><Pie data={priorityData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" strokeWidth={2} stroke="hsl(0, 0%, 100%)">{priorityData.map((e, i) => <Cell key={i} fill={e.fill} />)}</Pie><Tooltip /></PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1 mt-2">{priorityData.map(c => (
                    <div key={c.name} className="flex items-center justify-between text-xs"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.fill }} /><span className="text-muted-foreground">{c.name}</span></div><span className="font-medium text-foreground">{c.value}</span></div>
                  ))}</div>
                </>
              ) : <p className="text-sm text-muted-foreground text-center py-8">Aucun ticket ouvert</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
