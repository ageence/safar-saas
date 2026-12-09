"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  FileText,
  PlaneTakeoff,
  Moon,
  Wallet,
  Calendar,
  Phone,
  MapPin,
  MessageCircle,
  Loader2,
  CheckCircle2,
  Clock,
  AlertCircle,
  BedDouble,
  BusFront,
  Compass,
  ArrowLeft,
} from "lucide-react";
import { InventraFooter } from "@/components/inventra-brand";
import {
  trackClientDossierAction,
  type TrackedDossierResult,
} from "./actions";

type LangCode = "fr" | "ar" | "en";

const COPY: Record<
  LangCode,
  {
    brandFallback: string;
    badge: string;
    title: string;
    subtitle: string;
    placeholder: string;
    searchBtn: string;
    searching: string;
    backStore: string;
    totalLbl: string;
    paidLbl: string;
    remainLbl: string;
    settled: string;
    visasTitle: string;
    omraTitle: string;
    tripsTitle: string;
    visaWord: string;
    roomShort: string;
    noDossiers: string;
    rdvLbl: string;
    hotelLbl: string;
    busLbl: string;
    passportLbl: string;
    whatsappBtn: string;
    stepPending: string;
    stepSubmitted: string;
    stepApproved: string;
    stepRefused: string;
    notFound: string;
    connError: string;
  }
> = {
  fr: {
    brandFallback: "SAFAR.PRO — Suivi Client",
    badge: "Espace Client • Suivi en Temps Réel",
    title: "Suivez votre Dossier en 1 Clic",
    subtitle:
      "Entrez votre numéro de passeport ou de téléphone pour consulter l'état de votre Visa, votre voyage/Omra et votre solde.",
    placeholder: "Ex: 0550123456 ou N° Passeport...",
    searchBtn: "Consulter mon dossier",
    searching: "Recherche...",
    backStore: "Retour à la vitrine",
    totalLbl: "Montant Total",
    paidLbl: "Déjà Versé",
    remainLbl: "Reste à Payer",
    settled: "Soldé",
    visasTitle: "Mes Dossiers Visas",
    omraTitle: "Mes Programmes Omra & Hajj",
    tripsTitle: "Mes Voyages Organisés",
    visaWord: "Visa",
    roomShort: "Ch.",
    noDossiers: "Aucun dossier actif enregistré pour le moment.",
    rdvLbl: "Rendez-vous",
    hotelLbl: "Hôtel / Chambre",
    busLbl: "Bus",
    passportLbl: "Passeport",
    whatsappBtn: "Contacter l'agence sur WhatsApp",
    stepPending: "En attente",
    stepSubmitted: "Déposé",
    stepApproved: "Obtenu",
    stepRefused: "Refusé",
    notFound: "Aucun dossier trouvé pour ce numéro.",
    connError: "Erreur de connexion. Veuillez réessayer.",
  },
  ar: {
    brandFallback: "SAFAR.PRO — متابعة الملف",
    badge: "فضاء الزبون • متابعة مباشرة",
    title: "تتبع ملفك في ثانية واحدة",
    subtitle:
      "أدخل رقم جواز السفر أو رقم الهاتف للاطلاع على حالة التأشيرة، حجز الرحلة أو العمرة والمبلغ المتبقي.",
    placeholder: "مثال: 0550123456 أو رقم جواز السفر...",
    searchBtn: "عرض حالة ملفي",
    searching: "جاري البحث...",
    backStore: "العودة إلى الموقع",
    totalLbl: "المبلغ الإجمالي",
    paidLbl: "المبلغ المدفوع",
    remainLbl: "المبلغ المتبقي",
    settled: "خالص",
    visasTitle: "ملفات التأشيرات",
    omraTitle: "برامج العمرة والحج",
    tripsTitle: "الرحلات المنظمة",
    visaWord: "تأشيرة",
    roomShort: "غرفة",
    noDossiers: "لا توجد ملفات نشطة حالياً.",
    rdvLbl: "تاريخ الموعد",
    hotelLbl: "الفندق / الغرفة",
    busLbl: "الحافلة",
    passportLbl: "جواز السفر",
    whatsappBtn: "تواصل مع الوكالة عبر واتساب",
    stepPending: "قيد الانتظار",
    stepSubmitted: "تم الإيداع",
    stepApproved: "تم القبول",
    stepRefused: "مرفوض",
    notFound: "لم يتم العثور على أي ملف بهذا الرقم.",
    connError: "خطأ في الاتصال. يرجى المحاولة مرة أخرى.",
  },
  en: {
    brandFallback: "SAFAR.PRO — Client Tracking",
    badge: "Client Portal • Real-Time Tracking",
    title: "Track Your Application Instantly",
    subtitle:
      "Enter your passport or phone number to check your Visa status, Trip/Umrah booking, and remaining balance.",
    placeholder: "e.g. 0550123456 or Passport No...",
    searchBtn: "Check my status",
    searching: "Searching...",
    backStore: "Back to storefront",
    totalLbl: "Total Amount",
    paidLbl: "Paid",
    remainLbl: "Balance Due",
    settled: "Paid in full",
    visasTitle: "Visa Applications",
    omraTitle: "Umrah & Hajj Bookings",
    tripsTitle: "Organized Trips",
    visaWord: "Visa",
    roomShort: "Rm.",
    noDossiers: "No active bookings found yet.",
    rdvLbl: "Appointment",
    hotelLbl: "Hotel / Room",
    busLbl: "Bus",
    passportLbl: "Passport",
    whatsappBtn: "Chat with Agency on WhatsApp",
    stepPending: "Pending",
    stepSubmitted: "Submitted",
    stepApproved: "Approved",
    stepRefused: "Refused",
    notFound: "No file found for this number.",
    connError: "Connection error. Please try again.",
  },
};

function translateStatus(status: string, lang: LangCode): string {
  const s = (status || "").toUpperCase();
  const map: Record<string, { fr: string; ar: string; en: string }> = {
    EN_ATTENTE: { fr: "En attente", ar: "قيد الانتظار", en: "Pending" },
    DOC_MANQUANTS: {
      fr: "Documents manquants",
      ar: "وثائق ناقصة",
      en: "Missing docs",
    },
    EN_ATTENTE_RDV: {
      fr: "En attente de RDV",
      ar: "بانتظار الموعد",
      en: "Waiting appointment",
    },
    RNDV_PRIS: {
      fr: "Rendez-vous pris",
      ar: "تم حجز الموعد",
      en: "Appointment booked",
    },
    DEPOT_FAIT: { fr: "Dépôt effectué", ar: "تم الإيداع", en: "Submitted" },
    DEPOSE: { fr: "Déposé", ar: "تم الإيداع", en: "Submitted" },
    EN_COURS: { fr: "En cours", ar: "قيد المعالجة", en: "In progress" },
    OBTENU: { fr: "Obtenu", ar: "تم القبول", en: "Approved" },
    APPROUVE: { fr: "Approuvé", ar: "مقبول", en: "Approved" },
    REFUSE: { fr: "Refusé", ar: "مرفوض", en: "Refused" },
    CONFIRME: { fr: "Confirmé", ar: "مؤكد", en: "Confirmed" },
    PAYE: { fr: "Payé", ar: "مدفوع", en: "Paid" },
    ANNULE: { fr: "Annulé", ar: "ملغى", en: "Cancelled" },
  };
  return map[s]?.[lang] || status;
}

function toWhatsAppPhone(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) {
    digits = `213${digits.slice(1)}`;
  }
  return digits;
}

function getVisaStepIndex(status: string): number {
  const s = (status || "").toUpperCase();
  if (s === "OBTENU" || s === "APPROUVE" || s === "VALIDE") return 3;
  if (s === "DEPOSE" || s === "DEPOT_FAIT" || s === "EN_COURS") return 2;
  if (s === "REFUSE") return -1;
  return 1;
}

export function SuiviClient({
  preloadedAgency,
}: {
  preloadedAgency: {
    id: string;
    name: string;
    phone: string | null;
    address: string;
  } | null;
}) {
  const [lang, setLang] = useState<LangCode>("fr");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<TrackedDossierResult[] | null>(null);

  const t = COPY[lang];
  const isAr = lang === "ar";
  const dateLocale = lang === "en" ? "en-US" : "fr-FR";
  const fmtDA = (n: number) =>
    `${new Intl.NumberFormat("fr-DZ").format(Math.round(n || 0))} ${
      isAr ? "د.ج" : "DA"
    }`;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await trackClientDossierAction(query, preloadedAgency?.id);
      setLoading(false);
      if (!res.success || !res.results) {
        setResults(null);
        setError(res.error || t.notFound);
        return;
      }
      setResults(res.results);
    } catch {
      setLoading(false);
      setError(t.connError);
    }
  };

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="force-light min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] text-slate-800 flex flex-col font-sans"
    >
      {/* TOP BAR */}
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm flex-shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-black text-sm sm:text-base text-slate-900 truncate">
                {preloadedAgency ? preloadedAgency.name : t.brandFallback}
              </p>
              {preloadedAgency?.address && (
                <p className="text-[11px] font-bold text-slate-500 truncate hidden sm:block">
                  {preloadedAgency.address}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {preloadedAgency && (
              <Link
                href={`/agence/${preloadedAgency.id}`}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 text-xs font-black inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft
                  className={`w-3.5 h-3.5 ${isAr ? "rotate-180" : ""}`}
                />
                <span className="hidden sm:inline">{t.backStore}</span>
              </Link>
            )}

            <div className="flex bg-slate-100 p-1 rounded-xl text-[11px] font-black">
              {(["fr", "ar", "en"] as LangCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 rounded-lg uppercase transition-all ${
                    lang === code
                      ? "bg-white text-sky-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {code === "ar" ? "عربي" : code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* HERO + FORMULAIRE DE RECHERCHE */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 sm:py-14 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-black">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{t.badge}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            {t.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-500 font-medium leading-relaxed">
            {t.subtitle}
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-6 bg-white p-2.5 sm:p-3 rounded-3xl shadow-[0_16px_45px_rgba(14,116,144,0.10)] border border-slate-200 flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-sky-500 absolute start-4 top-1/2 -translate-y-1/2" />
              <input
                required
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.placeholder}
                className="w-full ps-12 pe-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white outline-none text-sm font-bold text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 disabled:opacity-60 text-white font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition-all whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.searching}</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>{t.searchBtn}</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold flex items-center justify-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* RÉSULTATS DU SUIVI */}
        {results && (
          <div className="space-y-8">
            {results.map((dossier, idx) => {
              const waPhone = toWhatsAppPhone(dossier.agency.phone);
              const totalCount =
                dossier.visas.length +
                dossier.omraBookings.length +
                dossier.bookings.length;
              const waMsg =
                lang === "ar"
                  ? `السلام عليكم ${dossier.agency.name}، أنا ${dossier.client.firstName} ${dossier.client.lastName} وأتواصل معكم بخصوص متابعة ملفي.`
                  : lang === "en"
                  ? `Hello ${dossier.agency.name}, I am ${dossier.client.firstName} ${dossier.client.lastName} contacting you regarding my booking status.`
                  : `Bonjour ${dossier.agency.name}, je suis ${dossier.client.firstName} ${dossier.client.lastName} et je vous contacte concernant le suivi de mon dossier.`;

              return (
                <div
                  key={`${dossier.agency.id}-${idx}`}
                  className="bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden"
                >
                  {/* EN-TÊTE CLIENT + AGENCE */}
                  <div className="bg-gradient-to-r from-sky-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="space-y-1.5">
                      <p className="text-xs font-black uppercase tracking-widest text-amber-300">
                        {dossier.agency.name}
                      </p>
                      <h2 className="text-2xl sm:text-3xl font-black">
                        {dossier.client.firstName} {dossier.client.lastName}
                      </h2>
                      <div className="flex flex-wrap gap-3 text-xs font-bold text-sky-100/90 pt-1">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          {dossier.client.phone}
                        </span>
                        {dossier.client.passport && (
                          <span className="font-mono uppercase">
                            • {t.passportLbl} : {dossier.client.passport}
                          </span>
                        )}
                      </div>
                    </div>

                    {waPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                          waMsg
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{t.whatsappBtn}</span>
                      </a>
                    )}
                  </div>

                  {/* SYNTHÈSE FINANCIÈRE GLOBALE */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-6 bg-slate-50/80 border-b border-slate-200/80">
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
                      <p className="text-[11px] font-black uppercase text-slate-400 flex items-center gap-1.5">
                        <Wallet className="w-3.5 h-3.5 text-slate-500" />
                        {t.totalLbl}
                      </p>
                      <p className="text-xl font-black text-slate-900 mt-1">
                        {fmtDA(dossier.summary.totalAmount)}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                      <p className="text-[11px] font-black uppercase text-emerald-700">
                        {t.paidLbl}
                      </p>
                      <p className="text-xl font-black text-emerald-700 mt-1">
                        {fmtDA(dossier.summary.totalPaid)}
                      </p>
                    </div>
                    <div
                      className={`p-4 rounded-2xl border ${
                        dossier.summary.totalRemaining > 0
                          ? "bg-rose-50/70 border-rose-200/80"
                          : "bg-emerald-50/70 border-emerald-200/80"
                      }`}
                    >
                      <p className="text-[11px] font-black uppercase text-slate-500">
                        {t.remainLbl}
                      </p>
                      <p
                        className={`text-xl font-black mt-1 ${
                          dossier.summary.totalRemaining > 0
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {dossier.summary.totalRemaining > 0
                          ? fmtDA(dossier.summary.totalRemaining)
                          : t.settled}
                      </p>
                    </div>
                  </div>

                  {/* DÉTAIL DES DOSSIERS */}
                  <div className="p-6 sm:p-8 space-y-8">
                    {totalCount === 0 && (
                      <p className="text-center py-8 text-slate-400 font-bold text-sm">
                        {t.noDossiers}
                      </p>
                    )}

                    {/* 1. VISAS */}
                    {dossier.visas.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                          <FileText className="w-5 h-5 text-indigo-600" />
                          {t.visasTitle}
                        </h3>
                        <div className="space-y-4">
                          {dossier.visas.map((v) => {
                            const step = getVisaStepIndex(v.status);
                            return (
                              <div
                                key={v.id}
                                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <span
                                      dir="ltr"
                                      className="font-mono text-[11px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg inline-block"
                                    >
                                      #{v.ref}
                                    </span>
                                    <h4 className="text-base font-black text-slate-900 mt-1">
                                      {t.visaWord} {v.country} — {v.type}
                                    </h4>
                                    {v.appointmentDate && (
                                      <p className="text-xs font-bold text-slate-600 mt-1 inline-flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                                        {t.rdvLbl} :{" "}
                                        <span dir="ltr">
                                          {new Date(
                                            v.appointmentDate
                                          ).toLocaleDateString(dateLocale)}
                                        </span>
                                      </p>
                                    )}
                                  </div>

                                  <div className="text-end">
                                    <span
                                      className={`px-3 py-1 rounded-full text-xs font-black ${
                                        step === 3
                                          ? "bg-emerald-100 text-emerald-800"
                                          : step === -1
                                          ? "bg-rose-100 text-rose-700"
                                          : "bg-amber-100 text-amber-800"
                                      }`}
                                    >
                                      {translateStatus(v.status, lang)}
                                    </span>
                                    {v.totalPrice > 0 && (
                                      <p className="text-xs font-bold text-slate-500 mt-1.5">
                                        {t.remainLbl} :{" "}
                                        <strong
                                          className={
                                            v.remaining > 0
                                              ? "text-rose-600"
                                              : "text-emerald-600"
                                          }
                                        >
                                          {v.remaining > 0
                                            ? fmtDA(v.remaining)
                                            : t.settled}
                                        </strong>
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Barre d'avancement Visa */}
                                <div className="grid grid-cols-3 gap-2 pt-2">
                                  {[
                                    { idx: 1, label: t.stepPending },
                                    { idx: 2, label: t.stepSubmitted },
                                    {
                                      idx: 3,
                                      label:
                                        step === -1
                                          ? t.stepRefused
                                          : t.stepApproved,
                                    },
                                  ].map((st) => {
                                    const active = step >= st.idx;
                                    const refused = step === -1 && st.idx === 3;
                                    return (
                                      <div key={st.idx} className="space-y-1.5">
                                        <div
                                          className={`h-2 rounded-full ${
                                            refused
                                              ? "bg-rose-500"
                                              : active
                                              ? "bg-emerald-500"
                                              : "bg-slate-200"
                                          }`}
                                        />
                                        <p className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                                          {active ? (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                          ) : (
                                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                                          )}
                                          {st.label}
                                        </p>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. OMRA */}
                    {dossier.omraBookings.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                          <Moon className="w-5 h-5 text-emerald-600" />
                          {t.omraTitle}
                        </h3>
                        <div className="space-y-4">
                          {dossier.omraBookings.map((o) => (
                            <div
                              key={o.id}
                              className="p-5 rounded-2xl bg-emerald-50/40 border border-emerald-200 space-y-3"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <span
                                    dir="ltr"
                                    className="font-mono text-[11px] font-black text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-lg inline-block"
                                  >
                                    #{o.ref}
                                  </span>
                                  <h4 className="text-base font-black text-slate-900 mt-1">
                                    {o.programTitle}
                                  </h4>
                                  <p className="text-xs font-bold text-slate-600 mt-1 inline-flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                                    <span dir="ltr">
                                      {new Date(
                                        o.departureDate
                                      ).toLocaleDateString(dateLocale)}{" "}
                                      →{" "}
                                      {new Date(
                                        o.returnDate
                                      ).toLocaleDateString(dateLocale)}
                                    </span>
                                  </p>
                                </div>

                                <div className="text-end space-y-1">
                                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                                    {t.visaWord} :{" "}
                                    {translateStatus(o.visaStatus, lang)}
                                  </span>
                                  <p className="text-xs font-bold text-slate-500">
                                    {t.remainLbl} :{" "}
                                    <strong
                                      className={
                                        o.remaining > 0
                                          ? "text-rose-600"
                                          : "text-emerald-600"
                                      }
                                    >
                                      {o.remaining > 0
                                        ? fmtDA(o.remaining)
                                        : t.settled}
                                    </strong>
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-2 pt-2 border-t border-emerald-200/60 text-xs font-bold text-slate-700">
                                {o.hotelName && (
                                  <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 inline-flex items-center gap-1.5">
                                    <BedDouble className="w-3.5 h-3.5 text-emerald-600" />
                                    {o.hotelName} ({o.roomType}
                                    {o.roomNumber
                                      ? ` • ${t.roomShort} ${o.roomNumber}`
                                      : ""}
                                    )
                                  </span>
                                )}
                                {o.busName && (
                                  <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 inline-flex items-center gap-1.5">
                                    <BusFront className="w-3.5 h-3.5 text-amber-500" />
                                    {t.busLbl} : {o.busName}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 3. VOYAGES ORGANISÉS */}
                    {dossier.bookings.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                          <PlaneTakeoff className="w-5 h-5 text-sky-600" />
                          {t.tripsTitle}
                        </h3>
                        <div className="space-y-3">
                          {dossier.bookings.map((b) => (
                            <div
                              key={b.id}
                              className="p-5 rounded-2xl bg-sky-50/40 border border-sky-200 flex flex-wrap items-center justify-between gap-4"
                            >
                              <div>
                                <span
                                  dir="ltr"
                                  className="font-mono text-[11px] font-black text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-lg inline-block"
                                >
                                  #{b.ref}
                                </span>
                                <h4 className="text-base font-black text-slate-900 mt-1">
                                  {b.title}
                                </h4>
                                <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-600 mt-1">
                                  {b.destination && (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="w-3.5 h-3.5 text-sky-500" />
                                      {b.destination}
                                    </span>
                                  )}
                                  {b.startDate && (
                                    <span className="inline-flex items-center gap-1">
                                      <Calendar className="w-3.5 h-3.5 text-amber-500" />
                                      <span dir="ltr">
                                        {new Date(
                                          b.startDate
                                        ).toLocaleDateString(dateLocale)}
                                        {b.endDate
                                          ? ` → ${new Date(
                                              b.endDate
                                            ).toLocaleDateString(dateLocale)}`
                                          : ""}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="text-end space-y-1">
                                <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-black">
                                  {translateStatus(b.status, lang)}
                                </span>
                                <p className="text-xs font-bold text-slate-500">
                                  {t.remainLbl} :{" "}
                                  <strong
                                    className={
                                      b.remaining > 0
                                        ? "text-rose-600"
                                        : "text-emerald-600"
                                    }
                                  >
                                    {b.remaining > 0
                                      ? fmtDA(b.remaining)
                                      : t.settled}
                                  </strong>
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <InventraFooter variant="light" lang={lang} />
    </div>
  );
}