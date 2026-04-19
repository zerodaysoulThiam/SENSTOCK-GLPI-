import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { User, Mail, Phone, Building, Lock, Save, Shield } from "lucide-react";

export default function Profile() {
  const { user, profile, role } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);

  const [stats, setStats] = useState({ created: 0, assigned: 0, resolved: 0 });

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || "");
      setLastName(profile.last_name || "");
      setPhone(profile.phone || "");
      setDepartment(profile.department || "");
    }
  }, [profile]);

  useEffect(() => {
    const loadStats = async () => {
      if (!user) return;
      const [c, a, r] = await Promise.all([
        supabase.from("tickets").select("id", { count: "exact", head: true }).eq("requester_id", user.id),
        supabase.from("tickets").select("id", { count: "exact", head: true }).eq("assigned_to", user.id),
        supabase.from("tickets").select("id", { count: "exact", head: true }).eq("assigned_to", user.id).in("status", ["resolved", "closed"]),
      ]);
      setStats({
        created: c.count || 0,
        assigned: a.count || 0,
        resolved: r.count || 0,
      });
    };
    loadStats();
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      toast.error("Prénom et nom requis (min. 2 caractères)");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim(),
        department: department.trim(),
      })
      .eq("user_id", user.id);
    if (error) toast.error("Erreur : " + error.message);
    else toast.success("Profil mis à jour");
    setSaving(false);
  };

  const changePassword = async () => {
    if (newPassword.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }
    setChangingPwd(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) toast.error("Erreur : " + error.message);
    else {
      toast.success("Mot de passe changé");
      setNewPassword("");
      setConfirmPassword("");
    }
    setChangingPwd(false);
  };

  const initials = `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "U";
  const roleLabels: Record<string, string> = {
    admin: "Administrateur",
    manager_it: "Manager IT",
    technicien: "Technicien IT",
    utilisateur: "Utilisateur",
  };

  return (
    <div className="space-y-5 animate-fade-in max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Mon profil</h1>
        <p className="text-sm text-muted-foreground mt-1">Gérez vos informations personnelles et paramètres</p>
      </div>

      {/* Header card */}
      <div className="rounded-xl border border-border bg-card shadow-card p-6">
        <div className="flex items-center gap-5">
          <div className="h-20 w-20 rounded-full gradient-primary flex items-center justify-center text-2xl font-bold text-primary-foreground shadow-elevated">
            {initials}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-foreground">{firstName} {lastName}</h2>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
              <Mail className="h-3.5 w-3.5" /> {profile?.email}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full">
                <Shield className="h-3 w-3" /> {role ? roleLabels[role] : "—"}
              </span>
              {department && (
                <span className="inline-flex items-center gap-1 text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-full">
                  <Building className="h-3 w-3" /> {department}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-border">
          <div className="text-center">
            <p className="text-2xl font-bold text-foreground">{stats.created}</p>
            <p className="text-xs text-muted-foreground">Tickets créés</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-foreground">{stats.assigned}</p>
            <p className="text-xs text-muted-foreground">Assignés</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-success">{stats.resolved}</p>
            <p className="text-xs text-muted-foreground">Résolus</p>
          </div>
        </div>
      </div>

      {/* Edit profile */}
      <div className="rounded-xl border border-border bg-card shadow-card p-6">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-4">
          <User className="h-4 w-4" /> Informations personnelles
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Prénom</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Nom</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block flex items-center gap-1.5">
              <Phone className="h-3 w-3" /> Téléphone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+221 ..."
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block flex items-center gap-1.5">
              <Building className="h-3 w-3" /> Département
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <button
            onClick={saveProfile}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg gradient-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            <Save className="h-4 w-4" /> {saving ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
      </div>

      {/* Change password */}
      <div className="rounded-xl border border-border bg-card shadow-card p-6">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-4">
          <Lock className="h-4 w-4" /> Sécurité — Changer le mot de passe
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">
              Nouveau mot de passe
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min. 8 caractères"
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Confirmer</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <button
            onClick={changePassword}
            disabled={changingPwd || !newPassword}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" /> {changingPwd ? "..." : "Changer le mot de passe"}
          </button>
        </div>
      </div>
    </div>
  );
}
