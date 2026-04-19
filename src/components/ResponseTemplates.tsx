import { useEffect, useState } from "react";
import { Sparkles, Plus, X, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Template {
  id: string;
  title: string;
  content: string;
  category: string | null;
  is_global: boolean | null;
  created_by: string;
}

interface Props {
  onInsert: (content: string) => void;
}

export default function ResponseTemplates({ onInsert }: Props) {
  const { user, isTechOrAbove, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");
  const [isGlobal, setIsGlobal] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    const { data } = await supabase
      .from("response_templates")
      .select("*")
      .order("title", { ascending: true });
    if (data) setTemplates(data as Template[]);
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const create = async () => {
    if (!user) return;
    if (title.trim().length < 3) {
      toast.error("Titre trop court (min. 3 caractères)");
      return;
    }
    if (content.trim().length < 5) {
      toast.error("Contenu trop court (min. 5 caractères)");
      return;
    }
    const { error } = await supabase.from("response_templates").insert({
      title: title.trim(),
      content: content.trim(),
      category,
      is_global: isAdmin ? isGlobal : false,
      created_by: user.id,
    });
    if (error) {
      toast.error("Erreur : " + error.message);
      return;
    }
    toast.success("Template créé");
    setTitle("");
    setContent("");
    setCategory("general");
    setIsGlobal(false);
    setShowCreate(false);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Supprimer ce template ?")) return;
    const { error } = await supabase.from("response_templates").delete().eq("id", id);
    if (error) toast.error("Erreur : " + error.message);
    else {
      toast.success("Template supprimé");
      load();
    }
  };

  const filtered = templates.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.category || "").toLowerCase().includes(search.toLowerCase())
  );

  if (!isTechOrAbove) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-accent text-accent-foreground px-3 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity"
      >
        <Sparkles className="h-3.5 w-3.5" />
        Templates
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full mb-2 left-0 z-50 w-96 rounded-xl border border-border bg-card shadow-elevated overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
              <h4 className="text-sm font-semibold text-foreground">Templates de réponses</h4>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowCreate(!showCreate)}
                  className="p-1.5 rounded hover:bg-muted text-primary"
                  title="Créer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setOpen(false)} className="p-1.5 rounded hover:bg-muted">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {showCreate && (
              <div className="px-4 py-3 border-b border-border bg-muted/30 space-y-2">
                <input
                  type="text"
                  placeholder="Titre du template"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
                />
                <textarea
                  placeholder="Contenu de la réponse..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={3}
                  className="w-full rounded border border-input bg-background px-2 py-1.5 text-xs resize-none"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="flex-1 h-7 rounded border border-input bg-background px-2 text-xs"
                  >
                    <option value="general">Général</option>
                    <option value="acknowledgment">Accusé réception</option>
                    <option value="resolution">Résolution</option>
                    <option value="info-request">Demande info</option>
                    <option value="closure">Clôture</option>
                  </select>
                  {isAdmin && (
                    <label className="flex items-center gap-1 text-xs text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={isGlobal}
                        onChange={(e) => setIsGlobal(e.target.checked)}
                      />
                      Global
                    </label>
                  )}
                  <button
                    onClick={create}
                    className="px-2.5 py-1 rounded bg-primary text-primary-foreground text-xs font-medium"
                  >
                    Créer
                  </button>
                </div>
              </div>
            )}

            <div className="px-3 py-2 border-b border-border">
              <input
                type="text"
                placeholder="Rechercher..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-7 rounded border border-input bg-background px-2 text-xs"
              />
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-border">
              {filtered.length === 0 && (
                <p className="text-center text-xs text-muted-foreground py-6">
                  Aucun template. Cliquez sur + pour créer.
                </p>
              )}
              {filtered.map((t) => (
                <div key={t.id} className="px-3 py-2 hover:bg-muted/50 group">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => {
                        onInsert(t.content);
                        setOpen(false);
                        toast.success("Template inséré");
                      }}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-foreground">{t.title}</p>
                        {t.is_global && (
                          <span className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                            Global
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                        {t.content}
                      </p>
                    </button>
                    {(t.created_by === user?.id || isAdmin) && (
                      <button
                        onClick={() => remove(t.id)}
                        className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
