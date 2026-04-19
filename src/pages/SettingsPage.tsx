import { Settings as SettingsIcon, Bell, Shield, Database, Clock } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="space-y-5 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Paramètres</h1>
        <p className="text-sm text-muted-foreground mt-1">Configuration de la plateforme ITSM</p>
      </div>

      {[
        {
          icon: Bell,
          title: "Notifications",
          desc: "Configurer les alertes email, push et SLA",
          items: ["Alertes SLA par email", "Notifications push navigateur", "Rappels quotidiens"],
        },
        {
          icon: Clock,
          title: "SLA",
          desc: "Définir les niveaux de service",
          items: ["Critique : 15min / 2h", "Haute : 1h / 24h", "Normale : 24h / 48h", "Faible : 48h / planifié"],
        },
        {
          icon: Shield,
          title: "Sécurité",
          desc: "Authentification et contrôle d'accès",
          items: ["Authentification 2FA", "Politique de mots de passe", "Logs d'audit"],
        },
        {
          icon: Database,
          title: "Données",
          desc: "Sauvegardes et exports",
          items: ["Sauvegarde automatique quotidienne", "Export automatique programmé", "Rétention des données : 5 ans"],
        },
      ].map((section) => (
        <div key={section.title} className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3 mb-3">
            <div className="rounded-lg bg-accent p-2">
              <section.icon className="h-4 w-4 text-accent-foreground" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
              <p className="text-xs text-muted-foreground">{section.desc}</p>
            </div>
          </div>
          <div className="space-y-2 ml-11">
            {section.items.map((item) => (
              <div key={item} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                <span className="text-sm text-foreground">{item}</span>
                <div className="h-5 w-9 rounded-full bg-primary relative cursor-pointer">
                  <div className="absolute right-0.5 top-0.5 h-4 w-4 rounded-full bg-primary-foreground" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
