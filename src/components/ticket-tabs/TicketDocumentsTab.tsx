import { useState, useEffect, useRef } from "react";
import { Upload, File, Trash2, Download, FileText, Image, FileArchive } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Doc {
  id: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  storage_path: string;
  uploaded_by: string;
  created_at: string;
}

interface Props {
  ticketId: string;
  profiles: Record<string, string>;
}

const fileIcon = (mime: string | null) => {
  if (!mime) return FileText;
  if (mime.startsWith("image/")) return Image;
  if (mime.includes("zip") || mime.includes("archive")) return FileArchive;
  return FileText;
};

const formatSize = (bytes: number | null) => {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

export default function TicketDocumentsTab({ ticketId, profiles }: Props) {
  const { user, isTechOrAbove } = useAuth();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const { data } = await supabase.from("ticket_documents").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: false });
    if (data) setDocs(data as Doc[]);
  };

  useEffect(() => { load(); }, [ticketId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !user) return;
    setUploading(true);

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} dépasse 10 MB`);
        continue;
      }
      const path = `${ticketId}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("ticket-attachments").upload(path, file);
      if (uploadError) { toast.error(`Erreur upload ${file.name}`); continue; }

      const { error: dbError } = await supabase.from("ticket_documents").insert({
        ticket_id: ticketId,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        storage_path: path,
        uploaded_by: user.id,
      });
      if (dbError) toast.error("Erreur enregistrement");
    }
    toast.success("Fichier(s) uploadé(s)");
    load();
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDownload = async (doc: Doc) => {
    const { data } = await supabase.storage.from("ticket-attachments").createSignedUrl(doc.storage_path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  const handleDelete = async (doc: Doc) => {
    await supabase.storage.from("ticket-attachments").remove([doc.storage_path]);
    const { error } = await supabase.from("ticket_documents").delete().eq("id", doc.id);
    if (error) toast.error("Erreur"); else { toast.success("Fichier supprimé"); load(); }
  };

  return (
    <div className="space-y-4">
      {/* Upload zone */}
      <div
        onClick={() => fileRef.current?.click()}
        className="rounded-lg border-2 border-dashed border-border p-6 text-center cursor-pointer hover:bg-muted/50 transition-colors"
      >
        <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">{uploading ? "Envoi en cours..." : "Cliquez ou glissez des fichiers ici"}</p>
        <p className="text-xs text-muted-foreground mt-1">Max 10 MB par fichier</p>
        <input ref={fileRef} type="file" multiple className="hidden" onChange={handleUpload} />
      </div>

      {/* Documents list */}
      <div className="space-y-2">
        {docs.map(doc => {
          const Icon = fileIcon(doc.mime_type);
          return (
            <div key={doc.id} className="rounded-lg border border-border bg-card p-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{doc.file_name}</p>
                <p className="text-xs text-muted-foreground">{formatSize(doc.file_size)} — {profiles[doc.uploaded_by] || "—"} — {new Date(doc.created_at).toLocaleString("fr-FR")}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => handleDownload(doc)} className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                  <Download className="h-4 w-4" />
                </button>
                {(user?.id === doc.uploaded_by || isTechOrAbove) && (
                  <button onClick={() => handleDelete(doc)} className="p-1.5 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {docs.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Aucun document</p>}
      </div>
    </div>
  );
}
