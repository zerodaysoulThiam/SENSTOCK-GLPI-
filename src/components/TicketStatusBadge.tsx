const statusConfig: Record<string, { label: string; className: string }> = {
  OPEN: { label: "Ouvert", className: "bg-primary/10 text-primary border-primary/20" },
  ASSIGNED: { label: "Assigné", className: "bg-info/10 text-info border-info/20" },
  IN_PROGRESS: { label: "En cours", className: "bg-warning/10 text-warning border-warning/20" },
  PENDING: { label: "En attente", className: "bg-muted text-muted-foreground border-border" },
  RESOLVED: { label: "Résolu", className: "bg-success/10 text-success border-success/20" },
  CLOSED: { label: "Fermé", className: "bg-secondary text-secondary-foreground border-border" },
  REOPENED: { label: "Réouvert", className: "bg-destructive/10 text-destructive border-destructive/20" },
};

const priorityConfig: Record<string, { label: string; className: string }> = {
  CRITICAL: { label: "Critique", className: "bg-destructive/10 text-destructive" },
  HIGH: { label: "Haute", className: "bg-warning/10 text-warning" },
  NORMAL: { label: "Normale", className: "bg-primary/10 text-primary" },
  LOW: { label: "Faible", className: "bg-muted text-muted-foreground" },
};

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || statusConfig.OPEN;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const config = priorityConfig[priority] || priorityConfig.NORMAL;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}
