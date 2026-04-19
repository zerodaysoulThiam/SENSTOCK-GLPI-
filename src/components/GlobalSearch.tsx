import { useState, useRef, useEffect } from "react";
import { Search, Ticket, User, Monitor, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface SearchResult {
  type: "ticket" | "user" | "asset";
  id: string;
  title: string;
  subtitle: string;
  link: string;
}

export default function GlobalSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const doSearch = async (q: string) => {
    if (q.length < 2) { setResults([]); return; }
    setLoading(true);
    const items: SearchResult[] = [];

    // Search tickets
    const { data: tickets } = await supabase.from("tickets").select("id, ticket_number, subject, status, category").or(`subject.ilike.%${q}%,category.ilike.%${q}%`).limit(5);
    // Also search by ticket number
    const tkNum = q.replace(/\D/g, "");
    if (tkNum) {
      const { data: byNum } = await supabase.from("tickets").select("id, ticket_number, subject, status, category").eq("ticket_number", parseInt(tkNum)).limit(3);
      if (byNum) byNum.forEach(t => { if (!tickets?.find(x => x.id === t.id)) tickets?.push(t); });
    }
    tickets?.forEach(t => items.push({ type: "ticket", id: t.id, title: `TK-${t.ticket_number} — ${t.subject}`, subtitle: `${t.category} • ${t.status}`, link: `/tickets/${t.id}` }));

    // Search profiles
    const { data: profiles } = await supabase.from("profiles").select("user_id, first_name, last_name, email, department").or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`).limit(5);
    profiles?.forEach(p => items.push({ type: "user", id: p.user_id, title: `${p.first_name} ${p.last_name}`, subtitle: `${p.email} • ${p.department || ""}`, link: `/users` }));

    // Search assets
    const { data: assets } = await supabase.from("assets").select("id, name, asset_type, serial_number, status").or(`name.ilike.%${q}%,serial_number.ilike.%${q}%,asset_type.ilike.%${q}%`).limit(5);
    assets?.forEach(a => items.push({ type: "asset", id: a.id, title: a.name, subtitle: `${a.asset_type} • ${a.serial_number || ""} • ${a.status}`, link: `/assets` }));

    setResults(items);
    setLoading(false);
  };

  const handleChange = (val: string) => {
    setQuery(val);
    setOpen(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 300);
  };

  const icons = { ticket: Ticket, user: User, asset: Monitor };

  return (
    <div ref={ref} className="relative w-80">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        placeholder="Rechercher tickets, utilisateurs, actifs..."
        value={query}
        onChange={e => handleChange(e.target.value)}
        onFocus={() => query.length >= 2 && setOpen(true)}
        className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
      {query && (
        <button onClick={() => { setQuery(""); setResults([]); setOpen(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (query.length >= 2) && (
        <div className="absolute top-full left-0 right-0 mt-1 rounded-xl border border-border bg-card shadow-lg z-50 max-h-[400px] overflow-y-auto">
          {loading && <div className="p-4 text-center text-sm text-muted-foreground">Recherche...</div>}
          {!loading && results.length === 0 && <div className="p-4 text-center text-sm text-muted-foreground">Aucun résultat pour "{query}"</div>}
          {!loading && results.length > 0 && (
            <div className="divide-y divide-border">
              {results.map((r, i) => {
                const Icon = icons[r.type];
                return (
                  <button key={`${r.type}-${r.id}-${i}`} onClick={() => { navigate(r.link); setOpen(false); setQuery(""); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      r.type === "ticket" ? "bg-primary/10 text-primary" : r.type === "user" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                    }`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{r.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{r.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
