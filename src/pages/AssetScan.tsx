import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, Wrench, Calendar, MapPin, User, Hash, Package } from "lucide-react";

export default function AssetScan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<any>(null);
  const [assignedName, setAssignedName] = useState<string>("");
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const { data } = await supabase.from("assets").select("*").eq("id", id).maybeSingle();
      setAsset(data);
      if (data?.assigned_to) {
        const { data: p } = await supabase.from("profiles").select("first_name, last_name").eq("user_id", data.assigned_to).maybeSingle();
        if (p) setAssignedName(`${p.first_name} ${p.last_name}`.trim());
      }
      if (data?.name) {
        const { data: t } = await supabase.from("tickets").select("id, ticket_number, subject, status, created_at")
          .ilike("subject", `%${data.name}%`).order("created_at", { ascending: false }).limit(5);
        setTickets(t || []);
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!asset) return <div className="text-center py-12 text-muted-foreground">Actif introuvable.</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2"><ArrowLeft className="h-4 w-4" /> Retour</Button>

      <div className="rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-card to-card p-6 shadow-elegant">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-14 w-14 rounded-xl gradient-primary flex items-center justify-center">
            <Package className="h-7 w-7 text-primary-foreground" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-primary">Fiche actif</p>
            <h1 className="text-2xl font-bold text-foreground">{asset.name}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <Info icon={Package} label="Type" value={asset.asset_type} />
          <Info icon={Hash} label="N° Série" value={asset.serial_number || "—"} mono />
          <Info icon={MapPin} label="Emplacement" value={asset.location || "—"} />
          <Info icon={User} label="Assigné à" value={assignedName || "—"} />
          <Info icon={Calendar} label="Achat" value={asset.purchase_date || "—"} />
          <Info icon={Calendar} label="Garantie fin" value={asset.warranty_end || "—"} />
        </div>

        {asset.notes && (
          <div className="mt-4 p-3 rounded-lg bg-muted/50 text-sm text-muted-foreground">{asset.notes}</div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link to={`/tickets/new?asset=${asset.id}&name=${encodeURIComponent(asset.name)}`}>
          <Button className="w-full gap-2 h-12"><Plus className="h-4 w-4" /> Nouveau ticket sur cet actif</Button>
        </Link>
        <Link to={`/tickets/new?asset=${asset.id}&name=${encodeURIComponent(asset.name)}&category=Mat%C3%A9riel`}>
          <Button variant="outline" className="w-full gap-2 h-12"><Wrench className="h-4 w-4" /> Signaler une panne</Button>
        </Link>
      </div>

      {tickets.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold text-foreground mb-2">Tickets liés récents</h2>
          <ul className="divide-y divide-border">
            {tickets.map((t) => (
              <li key={t.id}>
                <Link to={`/tickets/${t.id}`} className="flex items-center justify-between py-2 hover:bg-muted/30 px-2 rounded-md">
                  <span className="text-sm text-foreground">#{t.ticket_number} {t.subject}</span>
                  <span className="text-xs text-muted-foreground capitalize">{t.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Info({ icon: Icon, label, value, mono }: any) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-card border border-border p-2.5">
      <Icon className="h-4 w-4 text-primary flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className={`text-sm font-medium text-foreground truncate ${mono ? "font-mono" : ""}`}>{value}</p>
      </div>
    </div>
  );
}
