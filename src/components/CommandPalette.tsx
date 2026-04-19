import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { LayoutDashboard, Ticket, Plus, BookOpen, Monitor, Users, BarChart3, Bot, Settings, User, Trophy, Search, Network, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface TicketHit { id: string; ticket_number: number; subject: string; }

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tickets, setTickets] = useState<TicketHit[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (!open || !query.trim()) { setTickets([]); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from("tickets")
        .select("id, ticket_number, subject")
        .ilike("subject", `%${query}%`)
        .limit(5);
      if (data) setTickets(data as TicketHit[]);
    }, 200);
    return () => clearTimeout(t);
  }, [query, open]);

  const go = (path: string) => { setOpen(false); navigate(path); };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Tapez une commande ou cherchez un ticket..." value={query} onValueChange={setQuery} />
      <CommandList>
        <CommandEmpty>Aucun résultat.</CommandEmpty>

        {tickets.length > 0 && (
          <>
            <CommandGroup heading="Tickets">
              {tickets.map((t) => (
                <CommandItem key={t.id} onSelect={() => go(`/tickets/${t.id}`)}>
                  <Search className="mr-2 h-4 w-4" />
                  <span className="font-mono text-xs mr-2 text-muted-foreground">#{t.ticket_number}</span>
                  {t.subject}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Actions rapides">
          <CommandItem onSelect={() => go("/tickets/new")}><Plus className="mr-2 h-4 w-4" />Créer un ticket</CommandItem>
          <CommandItem onSelect={() => go("/ai-support")}><Bot className="mr-2 h-4 w-4" />Support IA</CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => go("/")}><LayoutDashboard className="mr-2 h-4 w-4" />Dashboard</CommandItem>
          <CommandItem onSelect={() => go("/tickets")}><Ticket className="mr-2 h-4 w-4" />Tickets</CommandItem>
          <CommandItem onSelect={() => go("/knowledge")}><BookOpen className="mr-2 h-4 w-4" />Base de connaissances</CommandItem>
          <CommandItem onSelect={() => go("/assets")}><Monitor className="mr-2 h-4 w-4" />Actifs IT</CommandItem>
          <CommandItem onSelect={() => go("/users")}><Users className="mr-2 h-4 w-4" />Utilisateurs</CommandItem>
          <CommandItem onSelect={() => go("/reports")}><BarChart3 className="mr-2 h-4 w-4" />Rapports</CommandItem>
          <CommandItem onSelect={() => go("/leaderboard")}><Trophy className="mr-2 h-4 w-4" />Classement techs</CommandItem>
          <CommandItem onSelect={() => go("/noc")}><Monitor className="mr-2 h-4 w-4" />Dashboard NOC</CommandItem>
          <CommandItem onSelect={() => go("/graph")}><Network className="mr-2 h-4 w-4" />Carte des dépendances</CommandItem>
          <CommandItem onSelect={() => go("/time-machine")}><Clock className="mr-2 h-4 w-4" />Time machine</CommandItem>
          <CommandItem onSelect={() => go("/profile")}><User className="mr-2 h-4 w-4" />Mon profil</CommandItem>
          <CommandItem onSelect={() => go("/settings")}><Settings className="mr-2 h-4 w-4" />Paramètres</CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
