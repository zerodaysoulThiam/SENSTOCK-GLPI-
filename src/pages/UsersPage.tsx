import { useState, useEffect } from "react";
import { Users as UsersIcon, Shield, UserCheck, UserX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface UserRow {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  is_active: boolean;
}

interface RoleRow {
  user_id: string;
  role: string;
}

const roleLabels: Record<string, string> = {
  admin: "Administrateur",
  manager_it: "Manager IT",
  technicien: "Technicien IT",
  utilisateur: "Utilisateur",
};

const roleColors: Record<string, string> = {
  admin: "bg-warning/10 text-warning",
  manager_it: "bg-success/10 text-success",
  technicien: "bg-primary/10 text-primary",
  utilisateur: "bg-muted text-muted-foreground",
};

export default function UsersPage() {
  const { isAdmin, user } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<Record<string, string>>({});
  const [ticketCounts, setTicketCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data: profileData } = await supabase.from("profiles").select("*");
    if (profileData) setUsers(profileData as UserRow[]);

    const { data: roleData } = await supabase.from("user_roles").select("user_id, role");
    if (roleData) {
      const map: Record<string, string> = {};
      (roleData as RoleRow[]).forEach(r => { map[r.user_id] = r.role; });
      setRoles(map);
    }

    // Count tickets per requester
    const { data: tickets } = await supabase.from("tickets").select("requester_id");
    if (tickets) {
      const counts: Record<string, number> = {};
      tickets.forEach((t: any) => { counts[t.requester_id] = (counts[t.requester_id] || 0) + 1; });
      setTicketCounts(counts);
    }

    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const changeRole = async (userId: string, newRole: string) => {
    if (!isAdmin) { toast.error("Seul un administrateur peut changer les rôles"); return; }

    // Delete existing role then insert new one
    await supabase.from("user_roles").delete().eq("user_id", userId);
    const { error } = await supabase.from("user_roles").insert([{
      user_id: userId,
      role: newRole as "admin" | "manager_it" | "technicien" | "utilisateur",
      assigned_by: user?.id,
    }]);

    if (error) {
      toast.error("Erreur lors du changement de rôle");
      console.error(error);
    } else {
      // Audit log
      await supabase.from("audit_logs").insert({
        user_id: user?.id,
        action: "role_changed",
        table_name: "user_roles",
        record_id: userId,
        old_value: { role: roles[userId] },
        new_value: { role: newRole },
      });
      toast.success(`Rôle mis à jour : ${roleLabels[newRole]}`);
      load();
    }
  };

  const toggleActive = async (userId: string, currentlyActive: boolean) => {
    if (!isAdmin) return;
    const { error } = await supabase.from("profiles").update({ is_active: !currentlyActive }).eq("user_id", userId);
    if (error) {
      toast.error("Erreur");
    } else {
      toast.success(currentlyActive ? "Utilisateur désactivé" : "Utilisateur activé");
      load();
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const activeCount = users.filter(u => u.is_active).length;
  const inactiveCount = users.filter(u => !u.is_active).length;
  const techCount = Object.values(roles).filter(r => r === "technicien").length;

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Utilisateurs</h1>
        <p className="text-sm text-muted-foreground mt-1">Gestion des comptes et des rôles</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-card flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2"><UsersIcon className="h-5 w-5 text-primary" /></div>
          <div><p className="text-xs text-muted-foreground">Total</p><p className="text-xl font-bold text-foreground">{users.length}</p></div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card flex items-center gap-3">
          <div className="rounded-lg bg-success/10 p-2"><UserCheck className="h-5 w-5 text-success" /></div>
          <div><p className="text-xs text-muted-foreground">Actifs</p><p className="text-xl font-bold text-foreground">{activeCount}</p></div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card flex items-center gap-3">
          <div className="rounded-lg bg-destructive/10 p-2"><UserX className="h-5 w-5 text-destructive" /></div>
          <div><p className="text-xs text-muted-foreground">Inactifs</p><p className="text-xl font-bold text-foreground">{inactiveCount}</p></div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card flex items-center gap-3">
          <div className="rounded-lg bg-warning/10 p-2"><Shield className="h-5 w-5 text-warning" /></div>
          <div><p className="text-xs text-muted-foreground">Techniciens</p><p className="text-xl font-bold text-foreground">{techCount}</p></div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Nom</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Email</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Département</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Rôle</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tickets</th>
              {isAdmin && <th className="px-4 py-3 text-left font-medium text-muted-foreground">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => (
              <tr key={u.user_id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 font-medium text-foreground">{u.first_name} {u.last_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.department || "—"}</td>
                <td className="px-4 py-3">
                  {isAdmin ? (
                    <select
                      value={roles[u.user_id] || "utilisateur"}
                      onChange={(e) => changeRole(u.user_id, e.target.value)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium border-0 cursor-pointer ${roleColors[roles[u.user_id] || "utilisateur"]}`}
                    >
                      <option value="admin">Administrateur</option>
                      <option value="manager_it">Manager IT</option>
                      <option value="technicien">Technicien IT</option>
                      <option value="utilisateur">Utilisateur</option>
                    </select>
                  ) : (
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${roleColors[roles[u.user_id] || "utilisateur"]}`}>
                      {roleLabels[roles[u.user_id] || "utilisateur"]}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${u.is_active ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                    {u.is_active ? "Actif" : "Inactif"}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{ticketCounts[u.user_id] || 0}</td>
                {isAdmin && (
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(u.user_id, u.is_active)}
                      className={`text-xs font-medium px-2 py-1 rounded ${u.is_active ? "text-destructive hover:bg-destructive/10" : "text-success hover:bg-success/10"} transition-colors`}
                    >
                      {u.is_active ? "Désactiver" : "Activer"}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm">Aucun utilisateur inscrit</div>
        )}
      </div>
    </div>
  );
}
