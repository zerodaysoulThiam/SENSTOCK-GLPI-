import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import {
  Ticket, Mail, Lock, User, Building2, Eye, EyeOff, Shield, Wifi, Server, Activity,
} from "lucide-react";

function AnimatedCounter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const step = target / 60;
    let current = 0;
    const timer = setInterval(() => {
      current += step;
      if (current >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(current));
    }, 30);
    return () => clearInterval(timer);
  }, [target]);
  return <span>{count.toLocaleString()}{suffix}</span>;
}

function TypingText({ texts }: { texts: string[] }) {
  const [idx, setIdx] = useState(0);
  const [displayed, setDisplayed] = useState("");
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const current = texts[idx];
    if (!deleting && displayed.length < current.length) {
      const t = setTimeout(() => setDisplayed(current.slice(0, displayed.length + 1)), 60);
      return () => clearTimeout(t);
    } else if (!deleting && displayed.length === current.length) {
      const t = setTimeout(() => setDeleting(true), 2000);
      return () => clearTimeout(t);
    } else if (deleting && displayed.length > 0) {
      const t = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 30);
      return () => clearTimeout(t);
    } else if (deleting && displayed.length === 0) {
      setDeleting(false);
      setIdx((i) => (i + 1) % texts.length);
    }
  }, [displayed, deleting, idx, texts]);
  return (
    <span className="text-blue-400 font-semibold">{displayed}<span className="animate-pulse">|</span></span>
  );
}

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [particles] = useState(() =>
    Array.from({ length: 18 }, (_, i) => ({
      id: i, x: Math.random() * 100, y: Math.random() * 100,
      size: Math.random() * 6 + 2, duration: Math.random() * 3 + 2,
    }))
  );
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        toast.error(error.message === "Invalid login credentials" ? "Email ou mot de passe incorrect" : error.message);
      } else {
        toast.success("Connexion réussie !");
        navigate("/");
      }
    } else {
      if (!firstName || !lastName) { toast.error("Veuillez remplir tous les champs"); setLoading(false); return; }
      const { error } = await signUp(email, password, firstName, lastName, department);
      if (error) toast.error(error.message);
      else { toast.success("Compte créé ! Vérifiez votre email pour confirmer."); setIsLogin(true); }
    }
    setLoading(false);
  };

  const inputClass = "h-11 w-full rounded-lg border border-white/10 bg-white/5 backdrop-blur-sm pl-10 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/60 placeholder:text-gray-400 transition-all duration-200";

  const pwStrength = password.length < 6 ? 0 : password.length < 9 ? 1 : password.length < 12 ? 2 : 3;
  const pwLabels = ["Trop court", "Faible", "Moyen", "Fort"];
  const pwColors = ["bg-red-500", "bg-red-500", "bg-yellow-500", "bg-green-500"];

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        <img src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1920&q=80" alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-blue-950/80 to-gray-950" />
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "linear-gradient(rgba(59,130,246,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.3) 1px, transparent 1px)", backgroundSize: "50px 50px" }} />
      </div>

      {/* Particles */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {particles.map((p) => (
          <div key={p.id} className="absolute rounded-full bg-blue-400 opacity-20 animate-pulse" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, animationDuration: `${p.duration}s` }} />
        ))}
      </div>

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-6 py-3 bg-black/30 backdrop-blur-sm border-b border-white/5">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
            <span>Système opérationnel</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-400">
            <Wifi className="h-3 w-3" /><span>Réseau sécurisé</span>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-6 text-xs text-gray-400">
          <div className="flex items-center gap-1"><Server className="h-3 w-3 text-blue-400" /><span><AnimatedCounter target={247} /> tickets actifs</span></div>
          <div className="flex items-center gap-1"><Activity className="h-3 w-3 text-green-400" /><span>Uptime <AnimatedCounter target={99} suffix="%" /></span></div>
          <div className="flex items-center gap-1"><Shield className="h-3 w-3 text-purple-400" /><span>TLS 1.3</span></div>
        </div>
      </div>

      {/* Left branding panel */}
      <div className="hidden lg:flex absolute left-0 top-0 bottom-0 w-2/5 flex-col items-start justify-center px-16 z-10">
        <div className="mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 shadow-lg shadow-blue-500/30 mb-6">
            <Ticket className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-5xl font-extrabold text-white tracking-tight mb-2">SENSTOCK</h1>
          <p className="text-xl text-blue-400 font-medium mb-4">ITSM Platform</p>
          <p className="text-sm text-gray-300 leading-relaxed max-w-xs min-h-[40px]">
            <TypingText texts={["Gérez vos tickets IT en temps réel", "Surveillez vos actifs numériques", "IA intégrée pour la classification", "Notifications instantanées par email", "SLA automatisés et suivi T0-T6"]} />
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
          {[
            { icon: Ticket, label: "Tickets résolus", value: 1247 },
            { icon: User, label: "Utilisateurs actifs", value: 89 },
            { icon: Server, label: "Actifs gérés", value: 342 },
            { icon: Shield, label: "SLA respectés", value: 98, suffix: "%" },
          ].map(({ icon: Icon, label, value, suffix }) => (
            <div key={label} className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm p-4">
              <Icon className="h-4 w-4 text-blue-400 mb-2" />
              <div className="text-xl font-bold text-white"><AnimatedCounter target={value} suffix={suffix} /></div>
              <p className="text-xs text-gray-400">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Auth card */}
      <div className="relative z-10 w-full max-w-md mx-4 lg:ml-auto lg:mr-24">
        <div className="lg:hidden text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 shadow-lg shadow-blue-500/30 mb-4">
            <Ticket className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white">SENSTOCK ITSM</h1>
          <p className="text-sm text-blue-400 mt-1">Plateforme de gestion des services IT</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-gray-900/70 backdrop-blur-xl p-8 shadow-2xl shadow-blue-500/10">
          <div className="flex mb-8 rounded-xl bg-white/5 p-1">
            <button onClick={() => setIsLogin(true)} className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition-all duration-200 ${isLogin ? "bg-blue-600 text-white shadow-sm shadow-blue-500/30" : "text-gray-400 hover:text-white"}`}>Connexion</button>
            <button onClick={() => setIsLogin(false)} className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition-all duration-200 ${!isLogin ? "bg-blue-600 text-white shadow-sm shadow-blue-500/30" : "text-gray-400 hover:text-white"}`}>Inscription</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="grid grid-cols-2 gap-3">
                <div className="relative"><User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input className={inputClass} placeholder="Prénom" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
                <div className="relative"><User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input className={inputClass} placeholder="Nom" value={lastName} onChange={(e) => setLastName(e.target.value)} /></div>
              </div>
            )}
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input className={inputClass} type="email" placeholder="Adresse email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input className={inputClass} type={showPassword ? "text" : "password"} placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} style={{ paddingRight: "2.5rem" }} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {!isLogin && password.length > 0 && (
              <div className="space-y-1">
                <div className="flex gap-1">
                  {[0,1,2,3].map((level) => (
                    <div key={level} className={`h-1 flex-1 rounded-full transition-all duration-300 ${pwStrength > level ? pwColors[pwStrength] : "bg-white/10"}`} />
                  ))}
                </div>
                <p className="text-xs text-gray-400">{pwLabels[pwStrength]}</p>
              </div>
            )}
            {!isLogin && (
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <select className={inputClass + " appearance-none cursor-pointer"} value={department} onChange={(e) => setDepartment(e.target.value)}>
                  <option value="" className="bg-gray-900">Département...</option>
                  {["Direction","Finance","Ressources Humaines","Production","Commercial","Comptabilité","Logistique","IT"].map(d => <option key={d} value={d} className="bg-gray-900">{d}</option>)}
                </select>
              </div>
            )}
            <button type="submit" disabled={loading} className="relative w-full h-12 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-sm font-semibold text-white hover:from-blue-500 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden group">
              <span className="relative z-10">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" /></svg>
                    Chargement...
                  </span>
                ) : isLogin ? "Se connecter" : "Créer mon compte"}
              </span>
              <div className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
            </button>
          </form>

          {isLogin && (
            <p className="text-center text-xs text-gray-500 mt-5">
              <Shield className="inline h-3 w-3 mr-1 text-blue-400" />
              L'administrateur doit valider votre compte et attribuer un rôle.
            </p>
          )}

          <div className="flex items-center justify-center gap-4 mt-6 pt-6 border-t border-white/5">
            <div className="flex items-center gap-1 text-xs text-gray-500"><Shield className="h-3 w-3 text-blue-400" /><span>Chiffrement AES-256</span></div>
            <div className="h-3 w-px bg-white/10" />
            <div className="flex items-center gap-1 text-xs text-gray-500"><Lock className="h-3 w-3 text-green-400" /><span>HTTPS/TLS 1.3</span></div>
          </div>
        </div>
        <p className="text-center text-xs text-gray-600 mt-6">© 2026 SENSTOCK · Tous droits réservés</p>
      </div>
    </div>
  );
}
