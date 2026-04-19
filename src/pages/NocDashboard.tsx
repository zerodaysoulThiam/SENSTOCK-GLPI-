import { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Clock, Maximize2, Minimize2, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTickets } from "@/hooks/useRealtimeTickets";
import { cn } from "@/lib/utils";

interface TicketLite {
  id: string; ticket_number: number; subject: string; status: string;
  priority: string; sla_breached: boolean | null; t0_created: string;
  assigned_to: string | null;
}

export default function NocDashboard() {
  const [tickets, setTickets] = useState<TicketLite[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [now, setNow] = useState(Date.now());
  const [fullscreen, setFullscreen] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("tickets")
      .select("id, ticket_number, subject, status, priority, sla_breached, t0_created, assigned_to")
      .order("t0_created", { ascending: false }).limit(200);
    if (data) setTickets(data as any);
    const { data: p } = await supabase.from("profiles").select("user_id, first_name, last_name");
    if (p) {
      const m: Record<string, string> = {};
      p.forEach((x: any) => m[x.user_id] = `${x.first_name[0] || ""}${x.last_name[0] || ""}`);
      setProfiles(m);
    }
  };

  useEffect(() => { load(); }, []);
  useRealtimeTickets(load);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const open = tickets.filter(t => !["closed", "resolved"].includes(t.status));
  const critical = open.filter(t => t.priority === "critical");
  const high = open.filter(t => t.priority === "high");
  const breached = tickets.filter(t => t.sla_breached);
  const last24h = tickets.filter(t => Date.now() - new Date(t.t0_created).getTime() < 86400000);
  const resolvedToday = tickets.filter(t => t.status === "resolved" && new Date(t.t0_created).toDateString() === new Date().toDateString());

  const toggleFs = () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen(); setFullscreen(true); }
    else { document.exitFullscreen(); setFullscreen(false); }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] -m-6 p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="h-3 w-3 rounded-full bg-green-400 animate-pulse shadow-[0_0_12px_rgba(74,222,128,0.8)]" />
          <h1 className="text-3xl font-black tracking-wider">SENSTOCK NOC</h1>
          <span className="text-xs font-mono text-blue-300">{new Date(now).toLocaleTimeString("fr-FR")}</span>
        </div>
        <button onClick={toggleFs} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition">
          {fullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <KpiCard label="Tickets ouverts" value={open.length} icon={<Activity className="h-6 w-6" />} color="from-blue-500 to-cyan-500" pulse={open.length > 20} />
        <KpiCard label="🚨 Critiques" value={critical.length} icon={<Zap className="h-6 w-6" />} color="from-red-500 to-orange-500" pulse={critical.length > 0} />
        <KpiCard label="SLA dépassés" value={breached.length} icon={<AlertTriangle className="h-6 w-6" />} color="from-amber-500 to-yellow-500" pulse={breached.length > 0} />
        <KpiCard label="Résolus aujourd'hui" value={resolvedToday.length} icon={<CheckCircle2 className="h-6 w-6" />} color="from-emerald-500 to-green-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white/5 backdrop-blur border border-white/10 p-5">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">🔥 Tickets prioritaires</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {[...critical, ...high].slice(0, 10).map(t => (
              <div key={t.id} className={cn("rounded-lg p-3 flex items-center justify-between border-l-4 animate-fade-in",
                t.priority === "critical" ? "bg-red-500/10 border-red-500" : "bg-orange-500/10 border-orange-500")}>
                <div className="min-w-0">
                  <p className="font-mono text-xs text-blue-300">#{t.ticket_number}</p>
                  <p className="font-semibold truncate">{t.subject}</p>
                  <p className="text-xs text-blue-200/70">{Math.floor((now - new Date(t.t0_created).getTime()) / 60000)} min · {t.status}</p>
                </div>
                <div className="h-9 w-9 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {t.assigned_to ? profiles[t.assigned_to] || "?" : "—"}
                </div>
              </div>
            ))}
            {critical.length === 0 && high.length === 0 && (
              <div className="text-center py-12 text-emerald-300">✅ Aucun ticket prioritaire</div>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white/5 backdrop-blur border border-white/10 p-5">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Clock className="h-5 w-5" /> Activité 24h</h2>
          <div className="text-6xl font-black bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">{last24h.length}</div>
          <p className="text-sm text-blue-200/70 mb-4">tickets créés en 24h</p>
          <div className="grid grid-cols-3 gap-3 text-center">
            <Stat val={last24h.filter(t => t.priority === "critical").length} label="Critiques" />
            <Stat val={last24h.filter(t => t.priority === "high").length} label="Hautes" />
            <Stat val={last24h.filter(t => ["normal", "low"].includes(t.priority)).length} label="Normales" />
          </div>
          <div className="mt-6 grid grid-cols-7 gap-1">
            {Array.from({ length: 24 }).map((_, h) => {
              const count = tickets.filter(t => {
                const d = new Date(t.t0_created);
                return Date.now() - d.getTime() < 86400000 && d.getHours() === h;
              }).length;
              const max = Math.max(...Array.from({length: 24}).map((_, hh) => tickets.filter(t => {
                const d = new Date(t.t0_created);
                return Date.now() - d.getTime() < 86400000 && d.getHours() === hh;
              }).length), 1);
              return (
                <div key={h} className="flex flex-col items-center gap-1">
                  <div className="w-full bg-white/5 rounded-sm overflow-hidden h-12 flex items-end">
                    <div className="w-full bg-gradient-to-t from-cyan-500 to-blue-400 transition-all" style={{ height: `${(count / max) * 100}%` }} />
                  </div>
                  <span className="text-[9px] text-blue-300/60 font-mono">{h}h</span>
                </div>
              );
            }).slice(0, 24)}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, icon, color, pulse }: any) {
  return (
    <div className={cn("rounded-2xl p-5 bg-gradient-to-br shadow-elegant relative overflow-hidden", color, pulse && "animate-pulse")}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium opacity-90">{label}</span>
        {icon}
      </div>
      <div className="text-5xl font-black">{value}</div>
    </div>
  );
}

function Stat({ val, label }: { val: number; label: string }) {
  return (
    <div className="rounded-lg bg-white/5 p-3">
      <div className="text-2xl font-bold">{val}</div>
      <div className="text-xs text-blue-200/70">{label}</div>
    </div>
  );
}
