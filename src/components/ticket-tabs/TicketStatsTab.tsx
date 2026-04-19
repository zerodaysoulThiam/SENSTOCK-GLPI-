import { Clock, AlertTriangle, CheckCircle2, Timer, TrendingUp } from "lucide-react";

interface Props {
  ticket: {
    t0_created: string;
    t1_assigned: string | null;
    t2_taken: string | null;
    t3_started: string | null;
    t4_resolved: string | null;
    t5_validated: string | null;
    t6_closed: string | null;
    sla_response_deadline: string | null;
    sla_resolution_deadline: string | null;
    sla_breached: boolean | null;
    priority: string;
    status: string;
  };
}

const diffMs = (a: string | null, b: string | null) => {
  if (!a || !b) return null;
  return new Date(b).getTime() - new Date(a).getTime();
};

const formatDuration = (ms: number | null) => {
  if (ms === null) return "—";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "< 1 min";
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}min`;
  const days = Math.floor(hrs / 24);
  return `${days}j ${hrs % 24}h`;
};

const slaTargets: Record<string, { response: number; resolution: number }> = {
  critical: { response: 15, resolution: 120 },
  high: { response: 60, resolution: 1440 },
  normal: { response: 1440, resolution: 2880 },
  low: { response: 2880, resolution: 10080 },
};

export default function TicketStatsTab({ ticket }: Props) {
  const reactionTime = diffMs(ticket.t0_created, ticket.t1_assigned || ticket.t2_taken);
  const interventionTime = diffMs(ticket.t3_started, ticket.t4_resolved);
  const totalTime = diffMs(ticket.t0_created, ticket.t6_closed || ticket.t4_resolved);
  const waitTime = diffMs(ticket.t1_assigned, ticket.t2_taken);

  const sla = slaTargets[ticket.priority] || slaTargets.normal;
  const responseOk = reactionTime !== null ? reactionTime <= sla.response * 60000 : null;
  const resolutionOk = totalTime !== null ? totalTime <= sla.resolution * 60000 : null;

  const now = new Date().getTime();
  const slaResponseRemaining = ticket.sla_response_deadline ? new Date(ticket.sla_response_deadline).getTime() - now : null;
  const slaResolutionRemaining = ticket.sla_resolution_deadline ? new Date(ticket.sla_resolution_deadline).getTime() - now : null;

  const metrics = [
    { label: "Temps de réaction", value: formatDuration(reactionTime), icon: Timer, desc: "Création → Première prise en charge" },
    { label: "Temps d'attente", value: formatDuration(waitTime), icon: Clock, desc: "Assignation → Prise en charge effective" },
    { label: "Temps d'intervention", value: formatDuration(interventionTime), icon: TrendingUp, desc: "Début intervention → Résolution" },
    { label: "Temps total", value: formatDuration(totalTime), icon: CheckCircle2, desc: "Création → Clôture/Résolution" },
  ];

  return (
    <div className="space-y-6">
      {/* SLA Status */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> Respect SLA
        </h4>
        <div className="grid grid-cols-2 gap-4">
          <div className={`rounded-lg p-3 ${responseOk === null ? "bg-muted" : responseOk ? "bg-success/10" : "bg-destructive/10"}`}>
            <p className="text-xs text-muted-foreground">Réponse (cible : {sla.response} min)</p>
            <p className={`text-lg font-bold mt-1 ${responseOk === null ? "text-muted-foreground" : responseOk ? "text-success" : "text-destructive"}`}>
              {formatDuration(reactionTime)}
            </p>
            {responseOk !== null && (
              <p className={`text-xs mt-0.5 ${responseOk ? "text-success" : "text-destructive"}`}>
                {responseOk ? "✓ Dans les délais" : "✗ SLA dépassé"}
              </p>
            )}
          </div>
          <div className={`rounded-lg p-3 ${resolutionOk === null ? "bg-muted" : resolutionOk ? "bg-success/10" : "bg-destructive/10"}`}>
            <p className="text-xs text-muted-foreground">Résolution (cible : {sla.resolution} min)</p>
            <p className={`text-lg font-bold mt-1 ${resolutionOk === null ? "text-muted-foreground" : resolutionOk ? "text-success" : "text-destructive"}`}>
              {formatDuration(totalTime)}
            </p>
            {resolutionOk !== null && (
              <p className={`text-xs mt-0.5 ${resolutionOk ? "text-success" : "text-destructive"}`}>
                {resolutionOk ? "✓ Dans les délais" : "✗ SLA dépassé"}
              </p>
            )}
          </div>
        </div>
        {!["closed", "resolved"].includes(ticket.status) && (
          <div className="grid grid-cols-2 gap-4">
            {slaResponseRemaining !== null && slaResponseRemaining > 0 && !ticket.t1_assigned && (
              <div className="rounded-lg p-2 bg-warning/10">
                <p className="text-xs text-warning font-medium">⏱ Réponse restant : {formatDuration(slaResponseRemaining)}</p>
              </div>
            )}
            {slaResolutionRemaining !== null && !ticket.t4_resolved && (
              <div className={`rounded-lg p-2 ${slaResolutionRemaining > 0 ? "bg-warning/10" : "bg-destructive/10"}`}>
                <p className={`text-xs font-medium ${slaResolutionRemaining > 0 ? "text-warning" : "text-destructive"}`}>
                  ⏱ Résolution : {slaResolutionRemaining > 0 ? formatDuration(slaResolutionRemaining) + " restant" : "DÉPASSÉ de " + formatDuration(Math.abs(slaResolutionRemaining))}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3">
        {metrics.map(m => (
          <div key={m.label} className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-center gap-2 mb-1">
              <m.icon className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium text-foreground">{m.label}</span>
            </div>
            <p className="text-lg font-bold text-foreground">{m.value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{m.desc}</p>
          </div>
        ))}
      </div>

      {/* Timeline */}
      <div className="rounded-lg border border-border bg-card p-4">
        <h4 className="text-sm font-semibold text-foreground mb-3">Chronologie</h4>
        <div className="space-y-2">
          {[
            { label: "T0 — Création", date: ticket.t0_created },
            { label: "T1 — Assignation", date: ticket.t1_assigned },
            { label: "T2 — Prise en charge", date: ticket.t2_taken },
            { label: "T3 — Début intervention", date: ticket.t3_started },
            { label: "T4 — Résolution", date: ticket.t4_resolved },
            { label: "T5 — Validation", date: ticket.t5_validated },
            { label: "T6 — Clôture", date: ticket.t6_closed },
          ].map((step, i, arr) => {
            const prev = i > 0 ? arr[i - 1].date : null;
            const delta = step.date && prev ? diffMs(prev, step.date) : null;
            return (
              <div key={step.label} className={`flex items-center gap-3 py-1.5 ${step.date ? "text-foreground" : "text-muted-foreground/40"}`}>
                <div className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${step.date ? "bg-primary" : "bg-muted"}`} />
                <span className="text-xs font-medium w-40">{step.label}</span>
                <span className="text-xs flex-1">{step.date ? new Date(step.date).toLocaleString("fr-FR") : "—"}</span>
                {delta !== null && <span className="text-xs text-muted-foreground">+{formatDuration(delta)}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
