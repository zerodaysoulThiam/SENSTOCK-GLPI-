import { useState, useEffect } from "react";
import { Plus, Clock, User, Trash2, CheckCircle2, Play, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Task {
  id: string;
  title: string;
  description: string;
  assigned_to: string | null;
  status: string;
  estimated_duration_minutes: number | null;
  actual_duration_minutes: number | null;
  due_date: string | null;
  created_by: string;
  created_at: string;
}

interface Props {
  ticketId: string;
  profiles: Record<string, string>;
  technicians: { user_id: string; name: string }[];
}

export default function TicketTasksTab({ ticketId, profiles, technicians }: Props) {
  const { user, isTechOrAbove } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", assigned_to: "", estimated_duration_minutes: "" });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("ticket_tasks").select("*").eq("ticket_id", ticketId).order("created_at");
    if (data) setTasks(data as Task[]);
  };

  useEffect(() => { load(); }, [ticketId]);

  const [taskErrors, setTaskErrors] = useState<string>("");

  const handleAdd = async () => {
    if (!form.title.trim()) { setTaskErrors("Le titre de la tâche est obligatoire"); return; }
    if (form.title.trim().length < 3) { setTaskErrors("Le titre doit contenir au moins 3 caractères"); return; }
    if (!user) return;
    setTaskErrors("");
    setSubmitting(true);
    const { error } = await supabase.from("ticket_tasks").insert({
      ticket_id: ticketId,
      title: form.title.trim(),
      description: form.description.trim(),
      assigned_to: form.assigned_to || null,
      estimated_duration_minutes: form.estimated_duration_minutes ? parseInt(form.estimated_duration_minutes) : null,
      created_by: user.id,
    });
    if (error) toast.error("Erreur: " + error.message);
    else { toast.success("Tâche ajoutée"); setForm({ title: "", description: "", assigned_to: "", estimated_duration_minutes: "" }); setShowForm(false); load(); }
    setSubmitting(false);
  };

  const updateStatus = async (taskId: string, status: string) => {
    const { error } = await supabase.from("ticket_tasks").update({ status }).eq("id", taskId);
    if (error) toast.error("Erreur"); else load();
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase.from("ticket_tasks").delete().eq("id", taskId);
    if (error) toast.error("Erreur"); else { toast.success("Tâche supprimée"); load(); }
  };

  const doneCount = tasks.filter(t => t.status === "done").length;
  const progress = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
    todo: { label: "À faire", color: "bg-muted text-muted-foreground", icon: Clock },
    in_progress: { label: "En cours", color: "bg-primary/10 text-primary", icon: Play },
    done: { label: "Terminé", color: "bg-success/10 text-success", icon: CheckCircle2 },
  };

  return (
    <div className="space-y-4">
      {/* Progress */}
      {tasks.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-success rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs font-medium text-muted-foreground">{doneCount}/{tasks.length} ({progress}%)</span>
        </div>
      )}

      {/* Task list */}
      <div className="space-y-2">
        {tasks.map(task => {
          const cfg = statusConfig[task.status] || statusConfig.todo;
          const Icon = cfg.icon;
          return (
            <div key={task.id} className="rounded-lg border border-border bg-card p-3 flex items-start gap-3">
              <button
                onClick={() => updateStatus(task.id, task.status === "done" ? "todo" : task.status === "todo" ? "in_progress" : "done")}
                className={`mt-0.5 flex-shrink-0 h-6 w-6 rounded-full flex items-center justify-center ${cfg.color} transition-colors`}
                title={cfg.label}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${task.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.title}</p>
                {task.description && <p className="text-xs text-muted-foreground mt-0.5">{task.description}</p>}
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                  {task.assigned_to && (
                    <span className="flex items-center gap-1"><User className="h-3 w-3" />{profiles[task.assigned_to] || "—"}</span>
                  )}
                  {task.estimated_duration_minutes && (
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{task.estimated_duration_minutes} min</span>
                  )}
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${cfg.color}`}>{cfg.label}</span>
                </div>
              </div>
              {isTechOrAbove && (
                <button onClick={() => deleteTask(task.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
        {tasks.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Aucune tâche</p>}
      </div>

      {/* Add form */}
      {isTechOrAbove && (
        <>
          {showForm ? (
            <div className="rounded-lg border border-border bg-card p-4 space-y-3">
              <input value={form.title} onChange={e => { setForm({ ...form, title: e.target.value }); setTaskErrors(""); }}
                placeholder="Titre de la tâche *" maxLength={200}
                className={`w-full h-9 rounded-lg border ${taskErrors ? "border-destructive" : "border-input"} bg-background px-3 text-sm`} />
              {taskErrors && <p className="text-xs text-destructive mt-1">{taskErrors}</p>}
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Description (optionnel)" rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm resize-none" />
              <div className="grid grid-cols-2 gap-3">
                <select value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="">Assigner à...</option>
                  {technicians.map(t => <option key={t.user_id} value={t.user_id}>{t.name}</option>)}
                </select>
                <input value={form.estimated_duration_minutes} onChange={e => setForm({ ...form, estimated_duration_minutes: e.target.value })}
                  placeholder="Durée estimée (min)" type="number" className="h-9 rounded-lg border border-input bg-background px-3 text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowForm(false)} className="px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted rounded-lg">Annuler</button>
                <button onClick={handleAdd} disabled={!form.title.trim() || submitting}
                  className="px-3 py-1.5 text-sm font-medium gradient-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50">
                  Ajouter
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowForm(true)}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed border-border py-3 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
              <Plus className="h-4 w-4" /> Ajouter une tâche
            </button>
          )}
        </>
      )}
    </div>
  );
}
