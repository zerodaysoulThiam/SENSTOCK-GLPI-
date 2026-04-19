import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

type Status = "loading" | "valid" | "already" | "invalid" | "success" | "error";

export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    if (!token) { setStatus("invalid"); return; }

    const supabaseUrl = (supabase as any).supabaseUrl || import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    fetch(`${supabaseUrl}/functions/v1/handle-email-unsubscribe?token=${token}`, {
      headers: { apikey: anonKey },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.valid === true) setStatus("valid");
        else if (data.reason === "already_unsubscribed") setStatus("already");
        else setStatus("invalid");
      })
      .catch(() => setStatus("invalid"));
  }, [token]);

  const handleConfirm = async () => {
    setStatus("loading");
    try {
      const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", {
        body: { token },
      });
      if (error) throw error;
      if (data?.success) setStatus("success");
      else if (data?.reason === "already_unsubscribed") setStatus("already");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full rounded-xl border border-border bg-card p-8 shadow-card text-center space-y-4">
        <h1 className="text-xl font-bold text-foreground">Désabonnement</h1>

        {status === "loading" && <p className="text-muted-foreground">Chargement...</p>}

        {status === "valid" && (
          <>
            <p className="text-muted-foreground">
              Souhaitez-vous vous désabonner des notifications par email ?
            </p>
            <button
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 rounded-lg bg-destructive px-5 py-2.5 text-sm font-medium text-destructive-foreground hover:opacity-90 transition-opacity"
            >
              Confirmer le désabonnement
            </button>
          </>
        )}

        {status === "success" && (
          <p className="text-success font-medium">✅ Vous avez été désabonné avec succès.</p>
        )}

        {status === "already" && (
          <p className="text-muted-foreground">Vous êtes déjà désabonné.</p>
        )}

        {status === "invalid" && (
          <p className="text-destructive">Lien invalide ou expiré.</p>
        )}

        {status === "error" && (
          <p className="text-destructive">Une erreur est survenue. Veuillez réessayer.</p>
        )}
      </div>
    </div>
  );
}
