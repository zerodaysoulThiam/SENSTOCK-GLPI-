import { useEffect, useState } from "react";
import { Trophy, Medal, Award, Flame, Zap, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface TechStats {
  user_id: string;
  name: string;
  resolved: number;
  avgMinutes: number | null;
  satisfaction: number | null;
  streak: number;
  badges: string[];
}

const podiumColors = [
  "bg-gradient-to-br from-yellow-400 to-amber-600 text-white",
  "bg-gradient-to-br from-slate-300 to-slate-500 text-white",
  "bg-gradient-to-br from-amber-600 to-amber-800 text-white",
];

export default function Leaderboard() {
  const [stats, setStats] = useState<TechStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      // Get techs/managers/admins
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("role", ["technicien", "manager_it", "admin"]);
      const techIds = Array.from(new Set((roles || []).map((r: any) => r.user_id)));
      if (techIds.length === 0) { setLoading(false); return; }

      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name")
        .in("user_id", techIds);

      const { data: tickets } = await supabase
        .from("tickets")
        .select("assigned_to, status, t2_taken, t4_resolved, satisfaction_rating, ticket_number")
        .in("status", ["resolved", "closed"])
        .not("assigned_to", "is", null);

      const map = new Map<string, TechStats>();
      (profilesData || []).forEach((p: any) => {
        map.set(p.user_id, {
          user_id: p.user_id,
          name: `${p.first_name} ${p.last_name}`.trim() || "Sans nom",
          resolved: 0,
          avgMinutes: null,
          satisfaction: null,
          streak: 0,
          badges: [],
        });
      });

      const durations: Record<string, number[]> = {};
      const ratings: Record<string, number[]> = {};

      (tickets || []).forEach((t: any) => {
        const s = map.get(t.assigned_to);
        if (!s) return;
        s.resolved++;
        if (t.t2_taken && t.t4_resolved) {
          const d = (new Date(t.t4_resolved).getTime() - new Date(t.t2_taken).getTime()) / 60000;
          if (d > 0) (durations[t.assigned_to] ||= []).push(d);
        }
        if (t.satisfaction_rating) (ratings[t.assigned_to] ||= []).push(t.satisfaction_rating);
      });

      map.forEach((s, uid) => {
        const ds = durations[uid];
        if (ds?.length) s.avgMinutes = Math.round(ds.reduce((a, b) => a + b, 0) / ds.length);
        const rs = ratings[uid];
        if (rs?.length) s.satisfaction = +(rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(1);
        s.streak = Math.min(s.resolved, 7);
        if (s.resolved >= 50) s.badges.push("🏆 Légende");
        if (s.resolved >= 20) s.badges.push("⚡ Foudre");
        if (s.resolved >= 10) s.badges.push("🎯 Pro");
        if (s.satisfaction && s.satisfaction >= 4.5) s.badges.push("⭐ Star");
        if (s.avgMinutes && s.avgMinutes < 60) s.badges.push("🚀 Rapide");
      });

      const sorted = Array.from(map.values()).sort((a, b) => b.resolved - a.resolved);
      setStats(sorted);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const top3 = stats.slice(0, 3);
  const rest = stats.slice(3);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Trophy className="h-7 w-7 text-yellow-500" /> Classement des techniciens
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Performance, badges et streaks</p>
      </div>

      {top3.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {top3.map((tech, i) => (
            <div key={tech.user_id} className={cn("rounded-2xl p-5 shadow-elegant", podiumColors[i])}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-4xl font-black">#{i + 1}</div>
                {i === 0 && <Trophy className="h-8 w-8" />}
                {i === 1 && <Medal className="h-8 w-8" />}
                {i === 2 && <Award className="h-8 w-8" />}
              </div>
              <h3 className="text-lg font-bold truncate">{tech.name}</h3>
              <p className="text-3xl font-black mt-2">{tech.resolved} <span className="text-sm font-normal opacity-90">résolus</span></p>
              <div className="flex flex-wrap gap-1 mt-3">
                {tech.badges.map((b) => (
                  <span key={b} className="text-xs bg-white/20 backdrop-blur rounded-full px-2 py-0.5">{b}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">#</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Technicien</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Résolus</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Temps moyen</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Satisfaction</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Streak</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Badges</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rest.map((t, i) => (
              <tr key={t.user_id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-mono text-muted-foreground">#{i + 4}</td>
                <td className="px-4 py-3 font-medium text-foreground">{t.name}</td>
                <td className="px-4 py-3"><span className="inline-flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-primary" />{t.resolved}</span></td>
                <td className="px-4 py-3 text-muted-foreground">{t.avgMinutes ? `${t.avgMinutes} min` : "—"}</td>
                <td className="px-4 py-3">{t.satisfaction ? <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 text-yellow-500" />{t.satisfaction}</span> : "—"}</td>
                <td className="px-4 py-3"><span className="inline-flex items-center gap-1 text-orange-500"><Flame className="h-3.5 w-3.5" />{t.streak}j</span></td>
                <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{t.badges.map((b) => <span key={b} className="text-xs bg-muted rounded-full px-2 py-0.5">{b}</span>)}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {stats.length === 0 && <div className="text-center py-12 text-muted-foreground text-sm">Aucun technicien actif</div>}
      </div>
    </div>
  );
}
