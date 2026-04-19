import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text, Html } from "@react-three/drei";
import * as THREE from "three";
import { supabase } from "@/integrations/supabase/client";
import { Server, Cpu, HardDrive, Wifi } from "lucide-react";

interface AssetLite {
  id: string;
  name: string;
  asset_type: string;
  status: string;
  location: string;
  serial_number: string | null;
}

const STATUS_COLOR: Record<string, string> = {
  active: "#10b981",
  maintenance: "#f59e0b",
  retired: "#6b7280",
  stock: "#3b82f6",
};

function Rack({ position, label, units, onSelect, selectedId }: { position: [number, number, number]; label: string; units: AssetLite[]; onSelect: (a: AssetLite) => void; selectedId: string | null }) {
  const W = 2, D = 2, H = 4;
  return (
    <group position={position}>
      {/* Rack frame */}
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Front opening */}
      <mesh position={[0, H / 2, D / 2 + 0.01]}>
        <planeGeometry args={[W * 0.85, H * 0.92]} />
        <meshStandardMaterial color="#0b0f17" />
      </mesh>
      {/* Units */}
      {units.slice(0, 8).map((u, i) => {
        const isSelected = u.id === selectedId;
        const y = 0.4 + i * 0.45;
        const color = STATUS_COLOR[u.status] || "#6b7280";
        return (
          <group key={u.id} position={[0, y, D / 2 + 0.05]}>
            <mesh
              onClick={(e) => { e.stopPropagation(); onSelect(u); }}
              onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { document.body.style.cursor = "default"; }}
            >
              <boxGeometry args={[W * 0.78, 0.36, 0.1]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSelected ? 0.8 : 0.25} />
            </mesh>
            {/* LED */}
            <mesh position={[W * 0.32, 0, 0.06]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
            </mesh>
          </group>
        );
      })}
      <Text position={[0, H + 0.3, 0]} fontSize={0.25} color="#e5e7eb" anchorX="center">{label}</Text>
    </group>
  );
}

function Floor() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0a0e16" />
      </mesh>
      <gridHelper args={[40, 40, "#1e293b", "#1e293b"]} />
    </>
  );
}

function Scene({ assets, onSelect, selectedId }: { assets: AssetLite[]; onSelect: (a: AssetLite) => void; selectedId: string | null }) {
  // Group assets by location, max 8 racks
  const racks = useMemo(() => {
    const groups: Record<string, AssetLite[]> = {};
    assets.forEach((a) => {
      const key = a.location?.trim() || "Salle principale";
      (groups[key] ||= []).push(a);
    });
    return Object.entries(groups).slice(0, 12);
  }, [assets]);

  const cols = Math.ceil(Math.sqrt(racks.length || 1));
  const spacing = 4;

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 15, 10]} intensity={0.8} castShadow />
      <pointLight position={[-10, 10, -10]} intensity={0.3} color="#3b82f6" />
      <Floor />
      {racks.map(([loc, units], idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = (col - (cols - 1) / 2) * spacing;
        const z = (row - Math.floor(racks.length / cols) / 2) * spacing;
        return <Rack key={loc} position={[x, 0, z]} label={loc} units={units} onSelect={onSelect} selectedId={selectedId} />;
      })}
      <OrbitControls enableDamping dampingFactor={0.1} minDistance={5} maxDistance={40} maxPolarAngle={Math.PI / 2.1} />
    </>
  );
}

export default function Datacenter3D() {
  const [assets, setAssets] = useState<AssetLite[]>([]);
  const [selected, setSelected] = useState<AssetLite | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("assets").select("id, name, asset_type, status, location, serial_number");
      setAssets((data as any[]) || []);
      setLoading(false);
    })();
  }, []);

  const stats = useMemo(() => ({
    total: assets.length,
    active: assets.filter(a => a.status === "active").length,
    maint: assets.filter(a => a.status === "maintenance").length,
    locs: new Set(assets.map(a => a.location?.trim() || "—")).size,
  }), [assets]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><Server className="h-6 w-6 text-primary" /> Datacenter 3D</h1>
          <p className="text-sm text-muted-foreground mt-1">Visualisation immersive de l'infrastructure — clique sur un équipement</p>
        </div>
        <div className="grid grid-cols-4 gap-2 text-xs">
          <Pill label="Total" value={stats.total} />
          <Pill label="Actifs" value={stats.active} color="text-success" />
          <Pill label="Maint." value={stats.maint} color="text-warning" />
          <Pill label="Salles" value={stats.locs} color="text-primary" />
        </div>
      </div>

      <div className="relative rounded-2xl border border-border overflow-hidden bg-[#0a0e16] shadow-elegant" style={{ height: "calc(100vh - 220px)", minHeight: 480 }}>
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">Chargement de la 3D...</div>
        ) : (
          <Canvas shadows camera={{ position: [10, 10, 14], fov: 50 }}>
            <Scene assets={assets} onSelect={setSelected} selectedId={selected?.id || null} />
          </Canvas>
        )}

        {selected && (
          <div className="absolute top-4 right-4 w-72 rounded-xl border border-primary/40 bg-card/95 backdrop-blur-md p-4 shadow-elegant animate-fade-in">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-primary">Équipement</p>
                <p className="text-sm font-bold text-foreground">{selected.name}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground text-xs">✕</button>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              <Row label="Type">{selected.asset_type}</Row>
              <Row label="N° Série"><span className="font-mono">{selected.serial_number || "—"}</span></Row>
              <Row label="Emplacement">{selected.location || "—"}</Row>
              <Row label="Statut">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[selected.status] }} />
                  {selected.status}
                </span>
              </Row>
            </div>
            <a href={`/asset-scan/${selected.id}`} className="mt-3 block text-center text-xs font-medium text-primary hover:underline">Ouvrir la fiche →</a>
          </div>
        )}

        <div className="absolute bottom-4 left-4 rounded-lg bg-card/90 backdrop-blur px-3 py-2 text-[10px] text-muted-foreground border border-border">
          🖱️ Glisser : tourner • Molette : zoomer • Clic droit : déplacer
        </div>
      </div>
    </div>
  );
}

function Pill({ label, value, color = "text-foreground" }: any) {
  return (
    <div className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-center">
      <p className="text-[9px] uppercase text-muted-foreground">{label}</p>
      <p className={`text-base font-bold ${color}`}>{value}</p>
    </div>
  );
}
function Row({ label, children }: any) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground text-right">{children}</span>
    </div>
  );
}
