"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, User, Loader2, AlertCircle, ShieldCheck } from "lucide-react";
import { ownerLoginAction } from "@/app/actions/owner-licenses";
import { InventraFooter } from "@/components/inventra-brand";

export default function OwnerLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await ownerLoginAction(username, password);
      setLoading(false);

      if (!res.success) {
        setError(res.error || "Identifiants propriétaire invalides.");
        return;
      }

      router.push("/owner");
      router.refresh();
    } catch {
      setLoading(false);
      setError("Erreur de connexion au panneau propriétaire.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between p-4 pt-10">
      <div className="w-full max-w-md my-auto bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 md:p-10 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8 text-amber-400" />
          </div>
          <p className="text-[11px] font-black uppercase tracking-widest text-amber-400">
            Espace Privé Propriétaire
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
            SAFAR<span className="text-amber-400 font-light">.PRO</span> LICENSES
          </h1>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-amber-400/80">
            by Inventra Tech
          </p>
          <p className="text-slate-400 text-xs font-medium pt-1">
            Gestion commerciale des agences clientes, clés de licence et abonnements.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-black uppercase text-slate-400">
              Identifiant Propriétaire
            </label>
            <div className="relative mt-1.5">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                required
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="owner"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm focus:border-amber-400 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase text-slate-400">
              Mot de passe
            </label>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm focus:border-amber-400 outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connexion...</span>
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>Accéder au Panneau Abonnements</span>
              </>
            )}
          </button>
        </form>
      </div>

      <div className="w-full mt-6">
        <InventraFooter variant="compact" />
      </div>
    </div>
  );
}