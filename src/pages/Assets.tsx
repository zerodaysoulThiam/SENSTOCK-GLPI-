import { useState, useEffect } from "react";
import { Monitor, Printer, Server, Smartphone, Laptop, HardDrive, Plus, Wifi, Tablet, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AssetRow {
  id: string;
  name: string;
  asset_type: string;
  serial_number: string | null;
  status: string;
  assigned_to: string | null;
  location: string;
  purchase_date: string | null;
  warranty_end: string | null;
  notes: string;
}

const statusLabels: Record<string, string> = {
  active: "En service",
  maintenance: "En maintenance",
  retired: "Retiré",
  stock: "En stock",
};

const statusColors: Record<string, string> = {
  active: "bg-success/10 text-success",
  maintenance: "bg-warning/10 text-warning",
  retired: "bg-muted text-muted-foreground",
  stock: "bg-primary/10 text-primary",
};

const ASSET_TYPES = [
  { value: "Ordinateur portable", icon: Laptop },
  { value: "Ordinateur de bureau", icon: Monitor },
  { value: "Imprimante", icon: Printer },
  { value: "Serveur", icon: Server },
  { value: "Téléphone", icon: Smartphone },
  { value: "Tablette", icon: Tablet },
  { value: "Réseau", icon: Wifi },
  { value: "Stockage", icon: HardDrive },
];

const getTypeIcon = (type: string) => {
  const found = ASSET_TYPES.find(t => t.value.toLowerCase() === type?.toLowerCase());
  return found?.icon || Monitor;
};

interface ProfileLite { user_id: string; first_name: string; last_name: string; }

export default function Assets() {
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [profileList, setProfileList] = useState<ProfileLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [qrAsset, setQrAsset] = useState<AssetRow | null>(null);
  const { isTechOrAbove } = useAuth();

  const [form, setForm] = useState({
    name: "",
    asset_type: "Ordinateur portable",
    serial_number: "",
    status: "stock" as "active" | "maintenance" | "retired" | "stock",
    assigned_to: "none",
    location: "",
    purchase_date: "",
    warranty_end: "",
    notes: "",
  });

  const loadAll = async () => {
    const [{ data }, { data: profileData }] = await Promise.all([
      supabase.from("assets").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("user_id, first_name, last_name").order("first_name"),
    ]);
    if (data) setAssets(data as AssetRow[]);
    if (profileData) {
      const map: Record<string, string> = {};
      profileData.forEach((p: any) => { map[p.user_id] = `${p.first_name} ${p.last_name}`.trim(); });
      setProfiles(map);
      setProfileList(profileData as ProfileLite[]);
    }
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, []);

  const resetForm = () => setForm({
    name: "", asset_type: "Ordinateur portable", serial_number: "", status: "stock",
    assigned_to: "none", location: "", purchase_date: "", warranty_end: "", notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.asset_type.trim()) {
      toast.error("Nom et type d'appareil requis");
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      asset_type: form.asset_type,
      serial_number: form.serial_number.trim() || null,
      status: form.status,
      assigned_to: form.assigned_to === "none" ? null : form.assigned_to,
      location: form.location.trim(),
      purchase_date: form.purchase_date || null,
      warranty_end: form.warranty_end || null,
      notes: form.notes.trim(),
    };
    const { error } = await supabase.from("assets").insert(payload);
    setSaving(false);
    if (error) {
      toast.error("Erreur : " + error.message);
      return;
    }
    toast.success("Appareil ajouté au parc");
    setOpen(false);
    resetForm();
    loadAll();
  };

  const counts = {
    total: assets.length,
    active: assets.filter(a => a.status === "active").length,
    maintenance: assets.filter(a => a.status === "maintenance").length,
    stock: assets.filter(a => a.status === "stock").length,
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Actifs IT</h1>
          <p className="text-sm text-muted-foreground mt-1">Inventaire et suivi des équipements informatiques</p>
        </div>
        {isTechOrAbove && (
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Ajouter un appareil
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Nouvel appareil</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Nom de l'appareil *</Label>
                    <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex : PC-DEV-042" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="type">Type *</Label>
                    <Select value={form.asset_type} onValueChange={(v) => setForm({ ...form, asset_type: v })}>
                      <SelectTrigger id="type"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ASSET_TYPES.map((t) => {
                          const Icon = t.icon;
                          return (
                            <SelectItem key={t.value} value={t.value}>
                              <span className="flex items-center gap-2"><Icon className="h-4 w-4" /> {t.value}</span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="serial">N° de série</Label>
                    <Input id="serial" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} placeholder="Ex : SN123456789" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="status">Statut</Label>
                    <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
                      <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stock">En stock</SelectItem>
                        <SelectItem value="active">En service</SelectItem>
                        <SelectItem value="maintenance">En maintenance</SelectItem>
                        <SelectItem value="retired">Retiré</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="assigned">Assigné à</Label>
                    <Select value={form.assigned_to} onValueChange={(v) => setForm({ ...form, assigned_to: v })}>
                      <SelectTrigger id="assigned"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">— Personne —</SelectItem>
                        {profileList.map((p) => (
                          <SelectItem key={p.user_id} value={p.user_id}>{p.first_name} {p.last_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="location">Emplacement</Label>
                    <Input id="location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Ex : Bureau 305, Étage 2" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="purchase">Date d'achat</Label>
                    <Input id="purchase" type="date" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="warranty">Fin de garantie</Label>
                    <Input id="warranty" type="date" value={form.warranty_end} onChange={(e) => setForm({ ...form, warranty_end: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Informations complémentaires..." rows={3} />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
                  <Button type="submit" disabled={saving}>{saving ? "Enregistrement..." : "Ajouter au parc"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: "Total actifs", value: counts.total, color: "text-primary" },
          { label: "En service", value: counts.active, color: "text-success" },
          { label: "En maintenance", value: counts.maintenance, color: "text-warning" },
          { label: "En stock", value: counts.stock, color: "text-primary" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-4 shadow-card">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Équipement</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">N° Série</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Assigné à</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Emplacement</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">QR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {assets.map((asset) => {
              const TypeIcon = getTypeIcon(asset.asset_type);
              return (
                <tr key={asset.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-foreground">
                    <span className="flex items-center gap-2">
                      <TypeIcon className="h-4 w-4 text-primary" />
                      {asset.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{asset.asset_type}</td>
                  <td className="px-4 py-3 text-xs font-mono text-muted-foreground">{asset.serial_number || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{asset.assigned_to ? profiles[asset.assigned_to] || "—" : "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{asset.location || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[asset.status] || ""}`}>
                      {statusLabels[asset.status] || asset.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setQrAsset(asset)} title="Afficher QR code">
                      <QrCode className="h-4 w-4 text-primary" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {assets.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm">Aucun actif enregistré</div>
        )}
      </div>

      <Dialog open={!!qrAsset} onOpenChange={(o) => !o && setQrAsset(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>QR Code — {qrAsset?.name}</DialogTitle>
          </DialogHeader>
          {qrAsset && (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="rounded-lg bg-white p-4 shadow-card">
                <QRCodeSVG
                  value={`${window.location.origin}/tickets/new?asset=${qrAsset.id}&name=${encodeURIComponent(qrAsset.name)}`}
                  size={200}
                  level="M"
                />
              </div>
              <p className="text-xs text-center text-muted-foreground">
                Scannez ce code pour créer un ticket lié à <span className="font-medium text-foreground">{qrAsset.name}</span>.
              </p>
              <p className="text-xs font-mono text-muted-foreground">SN : {qrAsset.serial_number || "—"}</p>
              <Button onClick={() => window.print()} variant="outline" className="w-full">Imprimer l'étiquette</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
