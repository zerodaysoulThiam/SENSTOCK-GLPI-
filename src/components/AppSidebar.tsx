import { NavLink, useLocation } from "react-router-dom";
import { Ticket, LogOut, Shield, Trophy, Monitor, Network, Clock, Box, Terminal } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import NotificationBell from "./NotificationBell";

import imgDashboard from "@/assets/nav/dashboard.png";
import imgTickets from "@/assets/nav/tickets.png";
import imgNewTicket from "@/assets/nav/new-ticket.png";
import imgKnowledge from "@/assets/nav/knowledge.png";
import imgAssets from "@/assets/nav/assets.png";
import imgUsers from "@/assets/nav/users.png";
import imgReports from "@/assets/nav/reports.png";
import imgAiSupport from "@/assets/nav/ai-support.png";
import imgSettings from "@/assets/nav/settings.png";

export default function AppSidebar() {
  const location = useLocation();
  const { signOut, isAdmin, isManagerOrAdmin, isTechOrAbove, role } = useAuth();

  const navItems = [
    { to: "/", img: imgDashboard, label: "Tableau de bord", show: true },
    { to: "/tickets", img: imgTickets, label: "Tickets", show: true },
    { to: "/tickets/new", img: imgNewTicket, label: "Nouveau ticket", show: true },
    { to: "/knowledge", img: imgKnowledge, label: "Base de connaissances", show: true },
    { to: "/assets", img: imgAssets, label: "Actifs IT", show: isTechOrAbove },
    { to: "/users", img: imgUsers, label: "Utilisateurs", show: isAdmin },
    { to: "/reports", img: imgReports, label: "Rapports", show: isManagerOrAdmin },
    { to: "/leaderboard", img: null as any, icon: Trophy, label: "Classement 🏆", show: isTechOrAbove },
    { to: "/noc", img: null as any, icon: Monitor, label: "NOC (live)", show: isTechOrAbove },
    { to: "/graph", img: null as any, icon: Network, label: "Carte dépendances", show: isTechOrAbove },
    { to: "/time-machine", img: null as any, icon: Clock, label: "Time machine", show: isManagerOrAdmin },
    { to: "/datacenter", img: null as any, icon: Box, label: "Datacenter 3D", show: isTechOrAbove },
    { to: "/commander", img: null as any, icon: Terminal, label: "Commander Mode", show: isManagerOrAdmin },
    { to: "/ai-support", img: imgAiSupport, label: "Support IA", show: true },
    { to: "/settings", img: imgSettings, label: "Paramètres", show: isAdmin },
  ];

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 px-6 border-b border-sidebar-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-primary">
          <Ticket className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wide text-sidebar-foreground">SENSTOCK</h1>
          <p className="text-[10px] text-sidebar-muted uppercase tracking-widest">ITSM Platform</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navItems.filter(i => i.show).map((item) => {
          const isActive = item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-sidebar-accent text-sidebar-primary"
                  : "text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
              }`}
            >
              {item.img ? (
                <img src={item.img} alt="" loading="lazy" width={28} height={28} className="h-7 w-7 flex-shrink-0 object-contain" />
              ) : item.icon ? (
                <item.icon className="h-6 w-6 flex-shrink-0 text-primary" />
              ) : (
                <Trophy className="h-6 w-6 flex-shrink-0 text-yellow-500" />
              )}
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Notifications */}
      <div className="px-3 pb-2">
        <NotificationBell />
      </div>

      {role && (
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2 text-xs text-sidebar-muted">
            <Shield className="h-3.5 w-3.5" />
            Rôle : <span className="font-medium text-sidebar-foreground capitalize">{role.replace("_", " ")}</span>
          </div>
        </div>
      )}

      <div className="border-t border-sidebar-border p-3">
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
