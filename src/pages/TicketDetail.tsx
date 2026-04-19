import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, User, Send, AlertTriangle, CheckCircle2, Pause, Play, UserPlus, RotateCcw, XCircle, MessageSquare, ListTodo, FileText, Lightbulb, BarChart3, History, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { StatusBadge, PriorityBadge } from "@/components/TicketStatusBadge";
import { toast } from "sonner";
import TicketTasksTab from "@/components/ticket-tabs/TicketTasksTab";
import TicketDocumentsTab from "@/components/ticket-tabs/TicketDocumentsTab";
import TicketSolutionTab from "@/components/ticket-tabs/TicketSolutionTab";
import TicketStatsTab from "@/components/ticket-tabs/TicketStatsTab";
import TicketHistoryTab from "@/components/ticket-tabs/TicketHistoryTab";
import ResponseTemplates from "@/components/ResponseTemplates";
import { useTicketPresence, PresenceAvatars } from "@/hooks/useTicketPresence";

interface TicketData {
  id: string;
  ticket_number: number;
  subject: string;
  description: string;
  category: string;
  sub_category: string | null;
  priority: string;
  status: string;
  department: string | null;
  requester_id: string;
  assigned_to: string | null;
  resolution_note: string | null;
  satisfaction_rating: number | null;
  satisfaction_comment: string | null;
  sla_response_deadline: string | null;
  sla_resolution_deadline: string | null;
  sla_breached: boolean | null;
  t0_created: string;
  t1_assigned: string | null;
  t2_taken: string | null;
  t3_started: string | null;
  t4_resolved: string | null;
  t5_validated: string | null;
  t6_closed: string | null;
}

interface Comment {
  id: string;
  content: string;
  author_id: string;
  is_internal: boolean | null;
  created_at: string;
}

type TabKey = "ticket" | "suivi" | "taches" | "documents" | "solution" | "stats" | "historique";

function SatisfactionSurvey({ ticketId, onSubmit }: { ticketId: string; onSubmit: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (rating === 0) return;
    setSubmitting(true);
    const { error } = await supabase.from("tickets").update({ satisfaction_rating: rating, satisfaction_comment: comment || null }).eq("id", ticketId);
    if (error) toast.error("Erreur"); else { toast.success("Merci pour votre évaluation !"); onSubmit(); }
    setSubmitting(false);
  };

  return (
    <div className="rounded-lg bg-card border border-border p-3 space-y-2">
      <p className="text-sm font-medium text-foreground">Évaluez la qualité du support</p>
      <div className="flex gap-1">
        {[1,2,3,4,5].map(i => (
          <button key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => setRating(i)} className="p-0.5 transition-transform hover:scale-110">
            <Star className={`h-6 w-6 transition-colors ${i <= (hover || rating) ? "text-warning fill-warning" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>
      <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Commentaire (optionnel)..." rows={2}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm resize-none" />
      <button onClick={submit} disabled={rating === 0 || submitting}
        className="px-4 py-1.5 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50">
        Envoyer
      </button>
    </div>
  );
}

const tabs: { key: TabKey; label: string; icon: any; techOnly?: boolean }[] = [
  { key: "ticket", label: "Ticket", icon: FileText },
  { key: "suivi", label: "Suivi", icon: MessageSquare },
  { key: "taches", label: "Tâches", icon: ListTodo, techOnly: true },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "solution", label: "Solution", icon: Lightbulb, techOnly: true },
  { key: "stats", label: "Statistiques", icon: BarChart3 },
  { key: "historique", label: "Historique", icon: History },
];

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, role, isTechOrAbove } = useAuth();

  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [technicians, setTechnicians] = useState<{ user_id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [resolutionNote, setResolutionNote] = useState("");
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTech, setSelectedTech] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("ticket");
  const onlineUsers = useTicketPresence(id);

  const loadData = async () => {
    if (!id) return;
    const [ticketRes, commentsRes, profilesRes] = await Promise.all([
      supabase.from("tickets").select("*").eq("id", id).single(),
      supabase.from("ticket_comments").select("*").eq("ticket_id", id).order("created_at", { ascending: true }),
      supabase.from("profiles").select("user_id, first_name, last_name"),
    ]);

    if (ticketRes.data) setTicket(ticketRes.data as TicketData);
    if (commentsRes.data) setComments(commentsRes.data as Comment[]);
    if (profilesRes.data) {
      const map: Record<string, string> = {};
      profilesRes.data.forEach((p: any) => { map[p.user_id] = `${p.first_name} ${p.last_name}`; });
      setProfiles(map);
    }

    const { data: techRoles } = await supabase.from("user_roles").select("user_id, role").in("role", ["technicien", "admin", "manager_it"]);
    if (techRoles && profilesRes.data) {
      const profileMap: Record<string, string> = {};
      profilesRes.data.forEach((p: any) => { profileMap[p.user_id] = `${p.first_name} ${p.last_name}`; });
      setTechnicians(techRoles.map(r => ({ user_id: r.user_id, name: profileMap[r.user_id] || r.user_id })));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    if (!id) return;
    const channel = supabase.channel(`ticket-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tickets", filter: `id=eq.${id}` }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "ticket_comments", filter: `ticket_id=eq.${id}` }, () => loadData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id]);

  const updateTicket = async (updates: any, action: string) => {
    if (!ticket || !user) return;
    setSubmitting(true);
    const { error } = await supabase.from("tickets").update(updates).eq("id", ticket.id);
    if (error) { toast.error("Erreur: " + error.message); }
    else {
      toast.success(action);
      await supabase.from("audit_logs").insert({ user_id: user.id, user_role: role, action, table_name: "tickets", record_id: ticket.id, old_value: { status: ticket.status }, new_value: updates });
    }
    setSubmitting(false);
  };

  const handleAssign = async () => {
    if (!selectedTech || !ticket) return;
    await updateTicket({ assigned_to: selectedTech, status: "assigned", t1_assigned: new Date().toISOString() }, "Ticket assigné");
    const { data: techProfile } = await supabase.from("profiles").select("email, first_name, last_name").eq("user_id", selectedTech).single();
    if (techProfile) {
      supabase.functions.invoke("send-transactional-email", {
        body: {
          templateName: "ticket-assigned",
          recipientEmail: techProfile.email,
          idempotencyKey: `ticket-assigned-${ticket.id}-${selectedTech}`,
          templateData: {
            ticketNumber: String(ticket.ticket_number), subject: ticket.subject, category: ticket.category, priority: ticket.priority,
            department: ticket.department || "", requesterName: profiles[ticket.requester_id] || "Utilisateur",
            assignedByName: profiles[user?.id || ""] || "Système", description: ticket.description,
            ticketUrl: `${window.location.origin}/tickets/${ticket.id}`,
          },
        },
      }).catch(console.error);
    }
    // Create notification for assigned tech
    await supabase.from("notifications").insert({
      user_id: selectedTech, type: "ticket", title: "Ticket assigné",
      message: `Le ticket #${ticket.ticket_number} "${ticket.subject}" vous a été assigné.`,
      link: `/tickets/${ticket.id}`,
    });
    setShowAssignModal(false);
    setSelectedTech("");
  };

  const handleTakeCharge = () => updateTicket({ status: "in_progress", assigned_to: user?.id, t2_taken: new Date().toISOString(), t3_started: new Date().toISOString() }, "Ticket pris en charge");
  const handlePending = () => updateTicket({ status: "pending" }, "Ticket mis en attente");
  const handleResume = () => updateTicket({ status: "in_progress", t3_started: new Date().toISOString() }, "Ticket repris");

  const handleResolve = async () => {
    await updateTicket({ status: "resolved", resolution_note: resolutionNote, t4_resolved: new Date().toISOString() }, "Ticket résolu");
    if (ticket) {
      const { data: requesterProfile } = await supabase.from("profiles").select("email, first_name, last_name").eq("user_id", ticket.requester_id).single();
      if (requesterProfile) {
        supabase.functions.invoke("send-transactional-email", {
          body: {
            templateName: "ticket-resolved", recipientEmail: requesterProfile.email,
            idempotencyKey: `ticket-resolved-${ticket.id}`,
            templateData: { ticketNumber: String(ticket.ticket_number), subject: ticket.subject, resolutionNote, resolvedBy: profiles[user?.id || ""] || "Équipe IT", ticketUrl: `${window.location.origin}/tickets/${ticket.id}` },
          },
        }).catch(console.error);
      }
      // Notification for requester
      await supabase.from("notifications").insert({
        user_id: ticket.requester_id, type: "success", title: "Ticket résolu",
        message: `Votre ticket #${ticket.ticket_number} a été résolu.`,
        link: `/tickets/${ticket.id}`,
      });
    }
    setShowResolveModal(false);
    setResolutionNote("");
  };

  const handleClose = () => updateTicket({ status: "closed", t6_closed: new Date().toISOString() }, "Ticket fermé");
  const handleReopen = () => updateTicket({ status: "reopened" }, "Ticket réouvert");
  const handleValidate = () => updateTicket({ status: "closed", t5_validated: new Date().toISOString(), t6_closed: new Date().toISOString() }, "Résolution validée et ticket fermé");

  const handleAddComment = async () => {
    if (!newComment.trim()) { toast.error("Le commentaire ne peut pas être vide"); return; }
    if (newComment.trim().length < 3) { toast.error("Le commentaire doit contenir au moins 3 caractères"); return; }
    if (newComment.trim().length > 5000) { toast.error("Le commentaire ne doit pas dépasser 5000 caractères"); return; }
    if (!user || !ticket) return;
    setSubmitting(true);
    const { error } = await supabase.from("ticket_comments").insert({ ticket_id: ticket.id, author_id: user.id, content: newComment.trim(), is_internal: isInternal });
    if (error) toast.error("Erreur: " + error.message);
    else { setNewComment(""); toast.success("Commentaire ajouté"); }
    setSubmitting(false);
  };

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString("fr-FR") : "—";

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!ticket) return <div className="text-center py-12 text-muted-foreground">Ticket introuvable</div>;

  const isRequester = user?.id === ticket.requester_id;
  const isAssigned = user?.id === ticket.assigned_to;
  const canManage = isTechOrAbove || isAssigned;
  const visibleTabs = tabs.filter(t => !t.techOnly || isTechOrAbove);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate("/tickets")} className="p-2 rounded-lg hover:bg-muted transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-primary">TK-{ticket.ticket_number}</span>
            <StatusBadge status={ticket.status.toUpperCase()} />
            <PriorityBadge priority={ticket.priority.toUpperCase()} />
            {ticket.sla_breached && (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 text-destructive px-2.5 py-0.5 text-xs font-medium">
                <AlertTriangle className="h-3 w-3" /> SLA Dépassé
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold text-foreground mt-1">{ticket.subject}</h1>
        </div>
        <PresenceAvatars users={onlineUsers} />
      </div>

      {/* Action bar — GLPI-style */}
      {canManage && (
        <div className="rounded-xl border border-border bg-card p-3 shadow-card">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground mr-2">Actions :</span>
            {(ticket.status === "open" || ticket.status === "reopened") && (
              <>
                <button onClick={() => setShowAssignModal(true)} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 text-primary px-3 py-1.5 text-xs font-medium hover:bg-primary/20 transition-colors"><UserPlus className="h-3.5 w-3.5" /> Assigner</button>
                <button onClick={handleTakeCharge} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-accent text-accent-foreground px-3 py-1.5 text-xs font-medium hover:opacity-90 transition-colors"><Play className="h-3.5 w-3.5" /> Prendre en charge</button>
              </>
            )}
            {ticket.status === "assigned" && (
              <button onClick={handleTakeCharge} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-accent text-accent-foreground px-3 py-1.5 text-xs font-medium hover:opacity-90"><Play className="h-3.5 w-3.5" /> Prendre en charge</button>
            )}
            {ticket.status === "in_progress" && (
              <>
                <button onClick={handlePending} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-warning/10 text-warning px-3 py-1.5 text-xs font-medium hover:bg-warning/20"><Pause className="h-3.5 w-3.5" /> Mettre en attente</button>
                <button onClick={() => setShowResolveModal(true)} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-success/10 text-success px-3 py-1.5 text-xs font-medium hover:bg-success/20"><CheckCircle2 className="h-3.5 w-3.5" /> Résoudre</button>
              </>
            )}
            {ticket.status === "pending" && (
              <button onClick={handleResume} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 text-primary px-3 py-1.5 text-xs font-medium hover:bg-primary/20"><Play className="h-3.5 w-3.5" /> Reprendre</button>
            )}
            {(ticket.status === "resolved" || ticket.status === "closed") && isTechOrAbove && (
              <button onClick={handleReopen} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-destructive/10 text-destructive px-3 py-1.5 text-xs font-medium hover:bg-destructive/20"><RotateCcw className="h-3.5 w-3.5" /> Réouvrir</button>
            )}
            {ticket.status !== "closed" && isTechOrAbove && (
              <button onClick={handleClose} disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-muted text-muted-foreground px-3 py-1.5 text-xs font-medium hover:bg-muted/80"><XCircle className="h-3.5 w-3.5" /> Fermer</button>
            )}
          </div>
        </div>
      )}

      {/* Validate + Satisfaction for requester */}
      {isRequester && ticket.status === "resolved" && (
        <div className="rounded-xl border border-success/30 bg-success/5 p-4 space-y-4">
          <h3 className="text-sm font-semibold text-foreground">Votre ticket a été résolu</h3>
          {ticket.resolution_note && <p className="text-sm text-muted-foreground">Note de résolution : {ticket.resolution_note}</p>}
          
          {/* Satisfaction survey */}
          {!ticket.satisfaction_rating && (
            <SatisfactionSurvey ticketId={ticket.id} onSubmit={loadData} />
          )}
          {ticket.satisfaction_rating && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Votre note :</span>
              <div className="flex gap-0.5">{[1,2,3,4,5].map(i => (
                <Star key={i} className={`h-4 w-4 ${i <= ticket.satisfaction_rating! ? "text-warning fill-warning" : "text-muted"}`} />
              ))}</div>
              {ticket.satisfaction_comment && <span className="text-xs italic ml-2">"{ticket.satisfaction_comment}"</span>}
            </div>
          )}

          <div className="flex gap-2">
            <button onClick={handleValidate} className="inline-flex items-center gap-2 rounded-lg bg-success text-white px-4 py-2 text-sm font-medium hover:opacity-90"><CheckCircle2 className="h-4 w-4" /> Valider la résolution</button>
            <button onClick={handleReopen} className="inline-flex items-center gap-2 rounded-lg bg-destructive/10 text-destructive px-3 py-2 text-sm font-medium hover:bg-destructive/20"><RotateCcw className="h-4 w-4" /> Réouvrir</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left tabs navigation — GLPI sidebar style */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            {visibleTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm font-medium transition-colors border-l-3 ${
                    isActive
                      ? "bg-primary/5 text-primary border-l-primary"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border-l-transparent"
                  }`}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  {tab.label}
                  {tab.key === "suivi" && comments.length > 0 && (
                    <span className="ml-auto text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{comments.length}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick info sidebar */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-card mt-4 space-y-3">
            <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">Détails</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Demandeur</span><span className="font-medium text-foreground">{profiles[ticket.requester_id] || "—"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Département</span><span className="font-medium text-foreground">{ticket.department || "—"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Catégorie</span><span className="font-medium text-foreground">{ticket.category}</span></div>
              {ticket.sub_category && <div className="flex justify-between"><span className="text-muted-foreground">Sous-cat.</span><span className="font-medium text-foreground">{ticket.sub_category}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">Assigné à</span><span className="font-medium text-foreground">{ticket.assigned_to ? profiles[ticket.assigned_to] || "—" : "Non assigné"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Créé le</span><span className="font-medium text-foreground">{formatDate(ticket.t0_created)}</span></div>
            </div>
          </div>
        </div>

        {/* Main content area */}
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-border bg-card shadow-card">
            <div className="border-b border-border px-5 py-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                {(() => { const t = visibleTabs.find(t => t.key === activeTab); return t ? <><t.icon className="h-4 w-4" />{t.label}</> : null; })()}
              </h3>
            </div>
            <div className="p-5">
              {/* TICKET tab */}
              {activeTab === "ticket" && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</h4>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{ticket.description}</p>
                  </div>
                  {ticket.resolution_note && (
                    <div className="rounded-lg bg-success/5 border border-success/20 p-3">
                      <h4 className="text-xs font-semibold text-success uppercase tracking-wider mb-1">Note de résolution</h4>
                      <p className="text-sm text-foreground whitespace-pre-wrap">{ticket.resolution_note}</p>
                    </div>
                  )}
                  {/* SLA info */}
                  <div className="rounded-lg bg-muted/50 p-3 space-y-1.5">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">SLA</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div><span className="text-muted-foreground">Délai réponse :</span> <span className="font-medium text-foreground">{formatDate(ticket.sla_response_deadline)}</span></div>
                      <div><span className="text-muted-foreground">Délai résolution :</span> <span className="font-medium text-foreground">{formatDate(ticket.sla_resolution_deadline)}</span></div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUIVI (comments) tab */}
              {activeTab === "suivi" && (
                <div className="space-y-4">
                  <div className="divide-y divide-border max-h-[500px] overflow-y-auto -mx-5 -mt-5">
                    {comments.map(c => (
                      <div key={c.id} className={`px-5 py-4 ${c.is_internal ? "bg-warning/5" : ""}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-foreground">{profiles[c.author_id] || "—"}</span>
                          <span className="text-xs text-muted-foreground">{formatDate(c.created_at)}</span>
                          {c.is_internal && <span className="text-xs bg-warning/10 text-warning px-2 py-0.5 rounded-full">Interne</span>}
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{c.content}</p>
                      </div>
                    ))}
                    {comments.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted-foreground">Aucun commentaire</p>}
                  </div>
                  {ticket.status !== "closed" && (
                    <div className="space-y-3 pt-4 border-t border-border">
                      <textarea value={newComment} onChange={e => setNewComment(e.target.value)}
                        placeholder="Ajouter un commentaire (min. 3 caractères)..." rows={3} maxLength={5000}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
                      <span className="text-[10px] text-muted-foreground text-right block mt-1">{newComment.length}/5000</span>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-3 flex-wrap">
                          {isTechOrAbove && (
                            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                              <input type="checkbox" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} className="rounded border-input" />
                              Note interne
                            </label>
                          )}
                          <ResponseTemplates onInsert={(text) => setNewComment((prev) => prev ? `${prev}\n${text}` : text)} />
                        </div>
                        <button onClick={handleAddComment} disabled={!newComment.trim() || submitting}
                          className="inline-flex items-center gap-2 rounded-lg gradient-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 ml-auto">
                          <Send className="h-4 w-4" /> Envoyer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TÂCHES tab */}
              {activeTab === "taches" && <TicketTasksTab ticketId={ticket.id} profiles={profiles} technicians={technicians} />}

              {/* DOCUMENTS tab */}
              {activeTab === "documents" && <TicketDocumentsTab ticketId={ticket.id} profiles={profiles} />}

              {/* SOLUTION tab */}
              {activeTab === "solution" && <TicketSolutionTab ticketId={ticket.id} profiles={profiles} />}

              {/* STATISTIQUES tab */}
              {activeTab === "stats" && <TicketStatsTab ticket={ticket} />}

              {/* HISTORIQUE tab */}
              {activeTab === "historique" && <TicketHistoryTab ticketId={ticket.id} profiles={profiles} />}
            </div>
          </div>
        </div>
      </div>

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAssignModal(false)}>
          <div className="bg-card rounded-xl border border-border p-6 w-full max-w-md shadow-lg" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-foreground mb-4">Assigner le ticket</h3>
            <select value={selectedTech} onChange={e => setSelectedTech(e.target.value)} className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm mb-4">
              <option value="">Sélectionner un technicien...</option>
              {technicians.map(t => <option key={t.user_id} value={t.user_id}>{t.name}</option>)}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowAssignModal(false)} className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:bg-muted">Annuler</button>
              <button onClick={handleAssign} disabled={!selectedTech || submitting} className="px-4 py-2 rounded-lg text-sm font-medium gradient-primary text-primary-foreground hover:opacity-90 disabled:opacity-50">Assigner</button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Modal */}
      {showResolveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowResolveModal(false)}>
          <div className="bg-card rounded-xl border border-border p-6 w-full max-w-md shadow-lg" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-foreground mb-4">Résoudre le ticket</h3>
            <textarea value={resolutionNote} onChange={e => setResolutionNote(e.target.value)}
              placeholder="Note de résolution (obligatoire)..." rows={4}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm mb-4 resize-none" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowResolveModal(false)} className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:bg-muted">Annuler</button>
              <button onClick={handleResolve} disabled={!resolutionNote.trim() || submitting} className="px-4 py-2 rounded-lg text-sm font-medium bg-success text-white hover:opacity-90 disabled:opacity-50">Confirmer la résolution</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
