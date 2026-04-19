import { useEffect, useState } from "react";
import { BarChart3, Download, FileSpreadsheet, FileText, File } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { supabase } from "@/integrations/supabase/client";

export default function Reports() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("tickets").select("*").order("t0_created", { ascending: true });
      if (data) setTickets(data);
      setLoading(false);
    };
    load();
  }, []);

  // Group by month
  const monthlyMap: Record<string, { tickets: number; resolved: number }> = {};
  tickets.forEach(t => {
    const d = new Date(t.t0_created);
    const key = d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
    if (!monthlyMap[key]) monthlyMap[key] = { tickets: 0, resolved: 0 };
    monthlyMap[key].tickets++;
    if (t.status === "resolved" || t.status === "closed") monthlyMap[key].resolved++;
  });
  const monthlyData = Object.entries(monthlyMap).map(([month, v]) => ({
    month, tickets: v.tickets, resolved: v.resolved, sla: v.tickets > 0 ? Math.round((v.resolved / v.tickets) * 100) : 0,
  }));

  const exportCSV = () => {
    if (tickets.length === 0) return;
    const headers = ["ID", "Sujet", "Catégorie", "Priorité", "Statut", "Date création", "Date résolution"];
    const rows = tickets.map(t => [
      `TK-${t.ticket_number}`, t.subject, t.category, t.priority, t.status,
      new Date(t.t0_created).toLocaleString("fr-FR"),
      t.t4_resolved ? new Date(t.t4_resolved).toLocaleString("fr-FR") : "",
    ]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `tickets_export_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Rapports</h1>
          <p className="text-sm text-muted-foreground mt-1">Analyse et export des données IT</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCSV} className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors">
            <FileText className="h-4 w-4 text-primary" /> CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <h3 className="text-sm font-semibold text-foreground mb-4">Volume mensuel de tickets</h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(215, 15%, 50%)" }} />
                <YAxis tick={{ fontSize: 12, fill: "hsl(215, 15%, 50%)" }} />
                <Tooltip />
                <Bar dataKey="tickets" fill="hsl(210, 100%, 50%)" radius={[4, 4, 0, 0]} name="Créés" />
                <Bar dataKey="resolved" fill="hsl(142, 72%, 42%)" radius={[4, 4, 0, 0]} name="Résolus" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Aucune donnée</p>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <h3 className="text-sm font-semibold text-foreground mb-4">Taux résolution (%)</h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(215, 15%, 50%)" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "hsl(215, 15%, 50%)" }} />
                <Tooltip />
                <Line type="monotone" dataKey="sla" stroke="hsl(210, 100%, 50%)" strokeWidth={2} dot={{ r: 4 }} name="Résolution %" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Aucune donnée</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <h3 className="text-sm font-semibold text-foreground mb-3">Résumé</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">{tickets.length}</p>
            <p className="text-xs text-muted-foreground">Total tickets</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-success">{tickets.filter(t => ["resolved", "closed"].includes(t.status)).length}</p>
            <p className="text-xs text-muted-foreground">Résolus</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-warning">{tickets.filter(t => t.status === "pending").length}</p>
            <p className="text-xs text-muted-foreground">En attente</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-destructive">{tickets.filter(t => t.sla_breached).length}</p>
            <p className="text-xs text-muted-foreground">SLA dépassé</p>
          </div>
        </div>
      </div>
    </div>
  );
}
