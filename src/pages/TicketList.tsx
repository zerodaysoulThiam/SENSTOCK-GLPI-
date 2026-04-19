import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Filter, Plus, LayoutGrid, List } from "lucide-react";
import { StatusBadge, PriorityBadge } from "../components/TicketStatusBadge";
import TicketKanban from "../components/TicketKanban";
import { supabase } from "@/integrations/supabase/client";

interface TicketRow {
  id: string;
  ticket_number: number;
  subject: string;
  category: string;
  priority: string;
  status: string;
  department: string;
  t0_created: string;
  requester_id: string;
  assigned_to: string | null;
}

export default function TicketList() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "kanban">(
    (localStorage.getItem("ticketsView") as "list" | "kanban") || "list"
  );

  const switchView = (v: "list" | "kanban") => {
    setView(v);
    localStorage.setItem("ticketsView", v);
  };

  const reload = async () => {
    const { data: ticketData } = await supabase.from("tickets").select("*").order("t0_created", { ascending: false });
    if (ticketData) setTickets(ticketData as TicketRow[]);
  };

  useEffect(() => {
    const load = async () => {
      const { data: ticketData } = await supabase.from("tickets").select("*").order("t0_created", { ascending: false });
      if (ticketData) setTickets(ticketData as TicketRow[]);

      const { data: profileData } = await supabase.from("profiles").select("user_id, first_name, last_name");
      if (profileData) {
        const map: Record<string, string> = {};
        profileData.forEach((p: any) => { map[p.user_id] = `${p.first_name} ${p.last_name}`; });
        setProfiles(map);
      }
      setLoading(false);
    };
    load();

    const channel = supabase.channel("tickets-list").on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, () => { load(); }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = tickets.filter((t) => {
    const requesterName = profiles[t.requester_id] || "";
    const matchSearch =
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      `TK-${t.ticket_number}`.toLowerCase().includes(search.toLowerCase()) ||
      requesterName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "ALL" || t.status === statusFilter.toLowerCase();
    const matchPriority = priorityFilter === "ALL" || t.priority === priorityFilter.toLowerCase();
    return matchSearch && matchStatus && matchPriority;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tickets</h1>
          <p className="text-sm text-muted-foreground mt-1">Gestion des incidents et demandes</p>
        </div>
        <Link to="/tickets/new" className="inline-flex items-center gap-2 rounded-lg gradient-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
          <Plus className="h-4 w-4" /> Nouveau ticket
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input type="text" placeholder="Rechercher par ID, titre, demandeur..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-card pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="ALL">Tous statuts</option>
          <option value="OPEN">Ouvert</option>
          <option value="ASSIGNED">Assigné</option>
          <option value="IN_PROGRESS">En cours</option>
          <option value="PENDING">En attente</option>
          <option value="RESOLVED">Résolu</option>
          <option value="CLOSED">Fermé</option>
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 rounded-lg border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="ALL">Toutes priorités</option>
          <option value="CRITICAL">Critique</option>
          <option value="HIGH">Haute</option>
          <option value="NORMAL">Normale</option>
          <option value="LOW">Faible</option>
        </select>
        <div className="ml-auto inline-flex items-center rounded-lg border border-input bg-card overflow-hidden">
          <button
            onClick={() => switchView("list")}
            className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <List className="h-3.5 w-3.5" /> Liste
          </button>
          <button
            onClick={() => switchView("kanban")}
            className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              view === "kanban" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Kanban
          </button>
        </div>
      </div>

      {view === "kanban" ? (
        <TicketKanban tickets={filtered as any} profiles={profiles} onUpdate={reload} />
      ) : (
      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">ID</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Titre</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Demandeur</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Catégorie</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Priorité</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Assigné</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => navigate(`/tickets/${ticket.id}`)}>
                  <td className="px-4 py-3 font-mono text-xs font-medium text-primary">TK-{ticket.ticket_number}</td>
                  <td className="px-4 py-3 font-medium text-foreground max-w-[280px] truncate">{ticket.subject}</td>
                  <td className="px-4 py-3 text-muted-foreground">{profiles[ticket.requester_id] || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{ticket.category}</td>
                  <td className="px-4 py-3"><PriorityBadge priority={ticket.priority.toUpperCase()} /></td>
                  <td className="px-4 py-3"><StatusBadge status={ticket.status.toUpperCase()} /></td>
                  <td className="px-4 py-3 text-muted-foreground">{ticket.assigned_to ? profiles[ticket.assigned_to] || "—" : "—"}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(ticket.t0_created).toLocaleDateString("fr-FR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Filter className="h-8 w-8 mb-2" />
            <p className="text-sm">Aucun ticket trouvé</p>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
