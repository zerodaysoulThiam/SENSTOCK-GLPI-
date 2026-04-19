import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import * as d3 from "d3-force";
import { Network, Loader2 } from "lucide-react";

interface Node extends d3.SimulationNodeDatum {
  id: string;
  type: "ticket" | "user" | "asset";
  label: string;
  status?: string;
  priority?: string;
}
interface Link extends d3.SimulationLinkDatum<Node> { kind: string; }

const colors: Record<string, string> = {
  ticket: "#3B82F6",
  user: "#22C55E",
  asset: "#F59E0B",
};

export default function DependencyGraph() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState<Node | null>(null);
  const [filter, setFilter] = useState<"all" | "ticket" | "user" | "asset">("all");

  useEffect(() => {
    (async () => {
      const [{ data: tickets }, { data: profiles }, { data: assets }] = await Promise.all([
        supabase.from("tickets").select("id, ticket_number, subject, status, priority, requester_id, assigned_to").limit(80),
        supabase.from("profiles").select("user_id, first_name, last_name"),
        supabase.from("assets").select("id, name, assigned_to"),
      ]);

      const nodes: Node[] = [];
      const links: Link[] = [];
      const seenUser = new Set<string>();
      const seenAsset = new Set<string>();

      (tickets || []).forEach((t: any) => {
        nodes.push({ id: `t-${t.id}`, type: "ticket", label: `#${t.ticket_number} ${t.subject.slice(0, 30)}`, status: t.status, priority: t.priority });
        if (t.requester_id) {
          if (!seenUser.has(t.requester_id)) {
            const p = profiles?.find((x: any) => x.user_id === t.requester_id);
            nodes.push({ id: `u-${t.requester_id}`, type: "user", label: p ? `${p.first_name} ${p.last_name}` : "Utilisateur" });
            seenUser.add(t.requester_id);
          }
          links.push({ source: `t-${t.id}`, target: `u-${t.requester_id}`, kind: "requested_by" });
        }
        if (t.assigned_to) {
          if (!seenUser.has(t.assigned_to)) {
            const p = profiles?.find((x: any) => x.user_id === t.assigned_to);
            nodes.push({ id: `u-${t.assigned_to}`, type: "user", label: p ? `${p.first_name} ${p.last_name}` : "Tech" });
            seenUser.add(t.assigned_to);
          }
          links.push({ source: `t-${t.id}`, target: `u-${t.assigned_to}`, kind: "assigned_to" });
        }
      });

      (assets || []).forEach((a: any) => {
        nodes.push({ id: `a-${a.id}`, type: "asset", label: a.name });
        seenAsset.add(a.id);
        if (a.assigned_to && seenUser.has(a.assigned_to)) {
          links.push({ source: `a-${a.id}`, target: `u-${a.assigned_to}`, kind: "owned_by" });
        }
      });

      setLoading(false);
      runSim(nodes, links);
    })();
  }, []);

  const runSim = (nodes: Node[], links: Link[]) => {
    if (!svgRef.current) return;
    const svg = svgRef.current;
    const w = svg.clientWidth;
    const h = svg.clientHeight;

    const sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((d: any) => d.id).distance(70))
      .force("charge", d3.forceManyBody().strength(-180))
      .force("center", d3.forceCenter(w / 2, h / 2))
      .force("collide", d3.forceCollide(20));

    sim.on("tick", () => {
      svg.querySelectorAll(".gline").forEach((el, i) => {
        const l = links[i] as any;
        if (l.source.x !== undefined) {
          el.setAttribute("x1", l.source.x); el.setAttribute("y1", l.source.y);
          el.setAttribute("x2", l.target.x); el.setAttribute("y2", l.target.y);
        }
      });
      svg.querySelectorAll(".gnode").forEach((el, i) => {
        const n = nodes[i] as any;
        el.setAttribute("transform", `translate(${n.x},${n.y})`);
      });
    });

    // Render via React state-less DOM injection
    const linkLayer = svg.querySelector(".links")!;
    const nodeLayer = svg.querySelector(".nodes")!;
    linkLayer.innerHTML = ""; nodeLayer.innerHTML = "";
    links.forEach(() => {
      const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
      l.setAttribute("class", "gline");
      l.setAttribute("stroke", "hsl(var(--border))");
      l.setAttribute("stroke-width", "1");
      linkLayer.appendChild(l);
    });
    nodes.forEach((n) => {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "gnode cursor-pointer");
      const r = n.type === "ticket" ? 8 : n.type === "user" ? 10 : 9;
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("r", String(r));
      c.setAttribute("fill", colors[n.type]);
      c.setAttribute("stroke", "white");
      c.setAttribute("stroke-width", "1.5");
      if (n.priority === "critical") {
        c.setAttribute("stroke", "hsl(var(--destructive))");
        c.setAttribute("stroke-width", "3");
      }
      g.appendChild(c);
      g.addEventListener("mouseenter", () => setHover(n));
      g.addEventListener("mouseleave", () => setHover(null));
      nodeLayer.appendChild(g);
    });
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Network className="h-7 w-7 text-primary" /> Carte des dépendances</h1>
          <p className="text-sm text-muted-foreground">Visualisation des relations tickets ↔ utilisateurs ↔ actifs</p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full" style={{background: colors.ticket}} /> Ticket</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full" style={{background: colors.user}} /> User</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full" style={{background: colors.asset}} /> Actif</span>
        </div>
      </div>
      <div className="relative rounded-xl border border-border bg-card shadow-card overflow-hidden" style={{ height: "70vh" }}>
        {loading && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}
        <svg ref={svgRef} className="w-full h-full">
          <g className="links" />
          <g className="nodes" />
        </svg>
        {hover && (
          <div className="absolute top-4 left-4 rounded-lg bg-popover border border-border shadow-elegant px-3 py-2 text-sm pointer-events-none">
            <p className="text-xs text-muted-foreground capitalize">{hover.type}</p>
            <p className="font-medium text-foreground">{hover.label}</p>
            {hover.priority && <p className="text-xs text-muted-foreground mt-1">Priorité : {hover.priority}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
