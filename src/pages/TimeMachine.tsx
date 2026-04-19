import { useEffect, useMemo, useState, useRef } from "react";
import { Play, Pause, SkipBack, SkipForward, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface T { id: string; ticket_number: number; subject: string; priority: string; status: string; t0_created: string; t4_resolved: string | null; }

export default function TimeMachine() {
  const [tickets, setTickets] = useState<T[]>([]);
  const [day, setDay] = useState(30);
  const [playing, setPlaying] = useState(false);
  const playRef = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - 30 * 86400000).toISOString();
      const { data } = await supabase.from("tickets")
        .select("id, ticket_number, subject, priority, status, t0_created, t4_resolved")
        .gte("t0_created", since).order("t0_created");
      if (data) setTickets(data as T[]);
    })();
  }, []);

  useEffect(() => {
    if (playing) {
      playRef.current = window.setInterval(() => {
        setDay(d => d <= 0 ? 30 : d - 1);
      }, 600);
    } else if (playRef.current) {
      clearInterval(playRef.current);
    }
    return () => { if (playRef.current) clearInterval(playRef.current); };
  }, [playing]);

  const refDate = useMemo(() => new Date(Date.now() - day * 86400000), [day]);
  const refLabel = refDate.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });

  const snapshot = useMemo(() => {
    const refMs = refDate.getTime();
    return tickets.filter(t => new Date(t.t0_created).getTime() <= refMs).map(t => {
      const isResolved = t.t4_resolved && new Date(t.t4_resolved).getTime() <= refMs;
      return { ...t, _activeStatus: isResolved ? "resolved" : "open" };
    });
  }, [tickets, refDate]);

  const open = snapshot.filter((s: any) => s._activeStatus === "open");
  const resolved = snapshot.filter((s: any) => s._activeStatus === "resolved");
  const critical = open.filter(o => o.priority === "critical");

  // Build sparkline data : tickets ouverts par jour sur 30j
  const spark = useMemo(() => {
    const arr: number[] = [];
    for (let d = 30; d >= 0; d--) {
      const ms = Date.now() - d * 86400000;
      const c = tickets.filter(t => {
        const created = new Date(t.t0_created).getTime();
        const res = t.t4_resolved ? new Date(t.t4_resolved).getTime() : Infinity;
        return created <= ms && res > ms;
      }).length;
      arr.push(c);
    }
    return arr;
  }, [tickets]);

  const maxSpark = Math.max(...spark, 1);

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Clock className="h-7 w-7 text-primary" /> Time-machine des tickets
        </h1>
        <p className="text-sm text-muted-foreground">Voyagez dans le passé : reconstruisez l'état du parc à n'importe quel jour des 30 derniers jours.</p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="text-center mb-4">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">État du système au</div>
          <div className="text-3xl font-black text-foreground mt-1">{refLabel}</div>
          <div className="text-xs text-muted-foreground">Il y a {day} jour{day > 1 ? "s" : ""}</div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-5">
          <Card label="Ouverts" value={open.length} color="text-primary" />
          <Card label="Critiques" value={critical.length} color="text-destructive" />
          <Card label="Résolus cumul" value={resolved.length} color="text-success" />
        </div>

        {/* Sparkline */}
        <div className="mb-5">
          <p className="text-xs text-muted-foreground mb-2">Tickets ouverts sur 30 jours</p>
          <div className="flex items-end gap-0.5 h-20 relative">
            {spark.map((v, i) => {
              const isCurrent = i === (30 - day);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                  <div
                    className={cn(
                      "w-full rounded-sm transition-all",
                      isCurrent ? "bg-primary shadow-[0_0_12px_hsl(var(--primary))]" : "bg-primary/30"
                    )}
                    style={{ height: `${(v / maxSpark) * 100}%`, minHeight: "2px" }}
                    title={`J-${30 - i} : ${v}`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button size="icon" variant="outline" onClick={() => setDay(30)}><SkipBack className="h-4 w-4" /></Button>
          <Button size="icon" onClick={() => setPlaying(p => !p)}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="outline" onClick={() => setDay(0)}><SkipForward className="h-4 w-4" /></Button>
          <div className="flex-1">
            <Slider value={[30 - day]} onValueChange={(v) => { setPlaying(false); setDay(30 - v[0]); }} max={30} step={1} />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>J-30</span><span>Aujourd'hui</span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <h2 className="text-sm font-semibold">Tickets ouverts à cette date ({open.length})</h2>
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-border">
          {open.slice(0, 50).map(t => (
            <div key={t.id} className="px-4 py-2 flex items-center gap-3 text-sm hover:bg-muted/30">
              <span className="font-mono text-xs text-muted-foreground">#{t.ticket_number}</span>
              <span className="flex-1 truncate text-foreground">{t.subject}</span>
              <span className={cn("text-xs px-2 py-0.5 rounded-full",
                t.priority === "critical" ? "bg-destructive/10 text-destructive" :
                t.priority === "high" ? "bg-warning/10 text-warning" :
                "bg-muted text-muted-foreground")}>{t.priority}</span>
            </div>
          ))}
          {open.length === 0 && <div className="text-center py-12 text-muted-foreground text-sm">Aucun ticket ouvert à cette date</div>}
        </div>
      </div>
    </div>
  );
}

function Card({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3 text-center">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("text-3xl font-black", color)}>{value}</div>
    </div>
  );
}
