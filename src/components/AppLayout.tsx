import { Outlet, Navigate, Link } from "react-router-dom";
import AppSidebar from "./AppSidebar";
import GlobalSearch from "./GlobalSearch";
import AIChatbot from "./AIChatbot";
import CommandPalette from "./CommandPalette";
import { useAuth } from "@/hooks/useAuth";

export default function AppLayout() {
  const { user, profile, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  const initials = profile
    ? `${profile.first_name?.[0] || ""}${profile.last_name?.[0] || ""}`.toUpperCase() || "U"
    : "U";

  const roleLabels: Record<string, string> = {
    admin: "Administrateur",
    manager_it: "Manager IT",
    technicien: "Technicien IT",
    utilisateur: "Utilisateur",
  };

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar />
      <div className="pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/80 backdrop-blur-sm px-6">
          <GlobalSearch />
          <div className="flex items-center gap-4">
            <Link
              to="/profile"
              className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted transition-colors"
              title="Mon profil"
            >
              <div className="h-8 w-8 rounded-full gradient-primary flex items-center justify-center text-xs font-bold text-primary-foreground">
                {initials}
              </div>
              <div className="text-sm">
                <p className="font-medium text-foreground">
                  {profile ? `${profile.first_name} ${profile.last_name}` : "Utilisateur"}
                </p>
                <p className="text-xs text-muted-foreground">{role ? roleLabels[role] : "En attente"}</p>
              </div>
            </Link>
          </div>
        </header>
        <main className="p-6">
          <Outlet />
        </main>
      </div>
      <CommandPalette />
      <AIChatbot />
    </div>
  );
}
