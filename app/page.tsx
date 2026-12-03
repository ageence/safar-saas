import Link from "next/link";
import {
  Compass,
  Moon,
  FileText,
  Wallet,
  Sparkles,
  ArrowRight,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { INVENTRA_BRAND, getInventraWhatsAppUrl } from "@/lib/brand";
import { InventraFooter } from "@/components/inventra-brand";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col justify-between relative overflow-hidden">
      {/* Lueur dorée subtile */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[360px] rounded-full bg-amber-500/10 blur-[120px]" />

      {/* BARRE SUPÉRIEURE */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center">
            <Compass className="w-6 h-6 text-amber-400" />
          </div>
          <div className="leading-none">
            <span className="font-black text-xl tracking-tight text-white">
              SAFAR<span className="text-amber-400 font-light">.PRO</span>
            </span>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-400 mt-1">
              by {INVENTRA_BRAND.companyName}
            </p>
          </div>
        </div>

        <Link
          href="/login"
          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm transition-colors shadow-lg shadow-amber-500/15"
        >
          Connexion Agence
        </Link>
      </header>

      {/* HERO CENTRAL */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-14 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-black uppercase tracking-widest mb-6">
          <ShieldCheck className="w-4 h-4" />
          <span>{INVENTRA_BRAND.developedBy}</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
          La plateforme tout-en-un des{" "}
          <span className="text-amber-400">agences de voyage</span> en Algérie
        </h1>

        <p className="text-slate-400 text-base sm:text-lg font-medium max-w-2xl mt-5 leading-relaxed">
          Gérez vos clients, dossiers Visas, programmes Omra &amp; Hajj,
          facturation, dettes et paiements en temps réel sur un espace rapide et
          sécurisé.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 mt-9 w-full sm:w-auto">
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base flex items-center justify-center gap-2 transition-all shadow-xl shadow-amber-500/20"
          >
            <span>Accéder à mon espace</span>
            <ArrowRight className="w-5 h-5" />
          </Link>

          <a
            href={getInventraWhatsAppUrl(
              "Bonjour Inventra Tech, je souhaite une démonstration de Safar pour mon agence de voyage."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-black text-base flex items-center justify-center gap-2 transition-all"
          >
            <MessageCircle className="w-5 h-5 text-amber-400" />
            <span>Demander une démo</span>
          </a>
        </div>

        {/* 4 PILIERS CLÉS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-14 w-full text-left">
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <Moon className="w-6 h-6 text-amber-400" />
            <h3 className="font-black text-sm text-white">Omra &amp; Hajj</h3>
            <p className="text-xs text-slate-400 font-medium">
              Badges QR, Rooming List, Flight List et alertes passeport 6 mois.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <FileText className="w-6 h-6 text-amber-400" />
            <h3 className="font-black text-sm text-white">Visas &amp; OCR</h3>
            <p className="text-xs text-slate-400 font-medium">
              Scan passeport automatique, suivi RDV et liens formulaires publics.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <Wallet className="w-6 h-6 text-amber-400" />
            <h3 className="font-black text-sm text-white">Finances &amp; Dettes</h3>
            <p className="text-xs text-slate-400 font-medium">
              Factures PDF, caisse du jour et suivi des paiements partiels en DA.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <Sparkles className="w-6 h-6 text-amber-400" />
            <h3 className="font-black text-sm text-white">Safar AI</h3>
            <p className="text-xs text-slate-400 font-medium">
              Assistant intelligent connecté aux chiffres réels de votre agence.
            </p>
          </div>
        </div>
      </section>

      <InventraFooter variant="dark" />
    </main>
  );
}