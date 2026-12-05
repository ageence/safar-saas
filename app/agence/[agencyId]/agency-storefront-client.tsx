"use client";

import { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  PlaneTakeoff,
  Moon,
  FileText,
  Calendar,
  Users,
  MessageCircle,
  ArrowRight,
  Share2,
  Check,
  Sparkles,
  Globe,
  ShieldCheck,
  Building2,
} from "lucide-react";
import { InventraFooter } from "@/components/inventra-brand";

type LangCode = "fr" | "ar" | "en";

const COPY: Record<
  LangCode,
  {
    officialBadge: string;
    heroSubtitle: string;
    whatsappBtn: string;
    callBtn: string;
    shareBtn: string;
    copied: string;
    tabAll: string;
    tabTrips: string;
    tabOmra: string;
    tabVisas: string;
    tripsTitle: string;
    tripsSub: string;
    omraTitle: string;
    omraSub: string;
    visasTitle: string;
    visasSub: string;
    bookOffer: string;
    bookOmraWa: string;
    applyVisa: string;
    generalVisaTitle: string;
    generalVisaDesc: string;
    generalVisaBtn: string;
    seatsLeft: string;
    departure: string;
    returnLbl: string;
    days: string;
    fromPrice: string;
    noOffers: string;
    noOmra: string;
    statsTrips: string;
    statsOmra: string;
    statsVisas: string;
  }
> = {
  fr: {
    officialBadge: "Agence Agréée • Réservation en Ligne",
    heroSubtitle:
      "Découvrez tous nos voyages organisés, programmes Omra & Hajj et services de traitement de dossiers Visas.",
    whatsappBtn: "Contacter sur WhatsApp",
    callBtn: "Appeler l'agence",
    shareBtn: "Partager la vitrine",
    copied: "Lien copié !",
    tabAll: "Tout voir",
    tabTrips: "Voyages",
    tabOmra: "Omra & Hajj",
    tabVisas: "Visas",
    tripsTitle: "Voyages Organisés & Séjours",
    tripsSub: "Réservez votre place en ligne en quelques secondes.",
    omraTitle: "Programmes Omra & Hajj",
    omraSub: "Départs encadrés avec hôtels sélectionnés et accompagnement complet.",
    visasTitle: "Services & Demandes de Visa",
    visasSub: "Déposez votre dossier directement en ligne auprès de notre équipe.",
    bookOffer: "Voir & Réserver",
    bookOmraWa: "Réserver via WhatsApp",
    applyVisa: "Déposer mon dossier",
    generalVisaTitle: "Demande de Visa Personnalisée",
    generalVisaDesc:
      "Schengen, Turquie, Dubaï, Canada, Royaume-Uni... Remplissez notre formulaire rapide et un conseiller vous rappelle.",
    generalVisaBtn: "Lancer une demande de Visa",
    seatsLeft: "places restantes",
    departure: "Départ",
    returnLbl: "Retour",
    days: "jours",
    fromPrice: "Tarif",
    noOffers: "Aucune offre voyage publiée pour le moment.",
    noOmra: "Aucun programme Omra programmé pour le moment.",
    statsTrips: "Voyages",
    statsOmra: "Programmes Omra",
    statsVisas: "Dossiers Visas",
  },
  ar: {
    officialBadge: "وكالة سياحية معتمدة • حجز مباشر",
    heroSubtitle:
      "اكتشف جميع رحلاتنا المنظمة، برامج العمرة والحج وخدمات معالجة ملفات التأشيرات بكل ثقة واحترافية.",
    whatsappBtn: "تواصل عبر واتساب",
    callBtn: "اتصل بالوكالة",
    shareBtn: "مشاركة الموقع",
    copied: "تم نسخ الرابط!",
    tabAll: "عرض الكل",
    tabTrips: "الرحلات",
    tabOmra: "العمرة والحج",
    tabVisas: "التأشيرات",
    tripsTitle: "الرحلات المنظمة والسياحية",
    tripsSub: "احجز مقعدك مباشرة عبر الإنترنت في ثوانٍ.",
    omraTitle: "برامج العمرة والحج",
    omraSub: "رحلات مؤطرة مع فنادق مختارة ومرافقة كاملة للمعتمرين.",
    visasTitle: "خدمات وطلبات التأشيرة",
    visasSub: "أرسل ملفك مباشرة عبر الإنترنت لفريقنا المختص.",
    bookOffer: "التفاصيل والحجز",
    bookOmraWa: "حجز عبر واتساب",
    applyVisa: "تقديم الطلب",
    generalVisaTitle: "طلب تأشيرة مخصص لجميع الوجهات",
    generalVisaDesc:
      "شنغن، تركيا، دبي، كندا، بريطانيا... املأ الاستمارة السريعة وسيتواصل معك مستشارنا فوراً.",
    generalVisaBtn: "ابدأ طلب التأشيرة الآن",
    seatsLeft: "مقاعد متبقية",
    departure: "الذهاب",
    returnLbl: "العودة",
    days: "أيام",
    fromPrice: "السعر",
    noOffers: "لا توجد رحلات منشورة حالياً.",
    noOmra: "لا توجد برامج عمرة مبرمجة حالياً.",
    statsTrips: "رحلات متاحة",
    statsOmra: "برامج عمرة",
    statsVisas: "خدمات التأشيرة",
  },
  en: {
    officialBadge: "Official Travel Agency • Online Booking",
    heroSubtitle:
      "Explore all our organized trips, Omra & Hajj packages, and fast visa processing services.",
    whatsappBtn: "Chat on WhatsApp",
    callBtn: "Call Agency",
    shareBtn: "Share Storefront",
    copied: "Link copied!",
    tabAll: "View All",
    tabTrips: "Trips",
    tabOmra: "Omra & Hajj",
    tabVisas: "Visas",
    tripsTitle: "Organized Trips & Tours",
    tripsSub: "Book your seat online in seconds.",
    omraTitle: "Omra & Hajj Packages",
    omraSub: "Guided departures with selected hotels and full support.",
    visasTitle: "Visa Services & Applications",
    visasSub: "Submit your visa request online directly to our team.",
    bookOffer: "View & Book",
    bookOmraWa: "Book via WhatsApp",
    applyVisa: "Apply Now",
    generalVisaTitle: "Custom Visa Application",
    generalVisaDesc:
      "Schengen, Turkey, Dubai, Canada, UK... Fill out our quick form and our advisor will contact you.",
    generalVisaBtn: "Start Visa Application",
    seatsLeft: "seats left",
    departure: "Departure",
    returnLbl: "Return",
    days: "days",
    fromPrice: "Price",
    noOffers: "No trips published yet.",
    noOmra: "No Omra programs scheduled yet.",
    statsTrips: "Trips",
    statsOmra: "Omra Packages",
    statsVisas: "Visa Services",
  },
};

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

function getDurationDays(start?: string | null, end?: string | null): number | null {
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null;
  return Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)));
}

const FALLBACK_TRIP_IMG =
  "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=1200&auto=format&fit=crop";

export function AgencyStorefrontClient({
  agency,
  offers,
  omraPrograms,
  visaCampaigns,
}: {
  agency: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string;
  };
  offers: {
    id: string;
    title: string;
    destination: string;
    price: number;
    imageUrl: string | null;
    availableSeats: number | null;
    totalSpots: number | null;
    startDate: string | null;
    endDate: string | null;
  }[];
  omraPrograms: {
    id: string;
    title: string;
    price: number;
    departureDate: string | null;
    returnDate: string | null;
  }[];
  visaCampaigns: {
    id: string;
    slug: string;
    title: string;
    country: string;
    price: number;
    description: string;
  }[];
}) {
  const [lang, setLang] = useState<LangCode>("fr");
  const [activeTab, setActiveTab] = useState<"ALL" | "TRIPS" | "OMRA" | "VISAS">("ALL");
  const [copied, setCopied] = useState(false);

  const t = COPY[lang];
  const isAr = lang === "ar";
  const waPhone = toWhatsAppPhone(agency.phone);

  const formatDA = (amount: number) =>
    `${new Intl.NumberFormat("fr-DZ").format(amount)} DA`;

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (!url) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: agency.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        // ignore
      }
    }
  };

  const showTrips = activeTab === "ALL" || activeTab === "TRIPS";
  const showOmra = activeTab === "ALL" || activeTab === "OMRA";
  const showVisas = activeTab === "ALL" || activeTab === "VISAS";

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen bg-[#020617] text-slate-100 flex flex-col font-sans"
    >
      {/* HERO VITRINE AGENCE */}
      <header className="relative overflow-hidden border-b border-amber-400/15 bg-gradient-to-b from-slate-900 via-[#050d1f] to-[#020617]">
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full bg-amber-500/10 blur-[130px]" />

        <div className="relative z-10 max-w-6xl mx-auto px-5 py-6">
          {/* TOP BAR : LANGUES & PARTAGE */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-black">
              <ShieldCheck className="w-4 h-4" />
              <span>{t.officialBadge}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{copied ? t.copied : t.shareBtn}</span>
              </button>

              <div className="flex bg-slate-950/90 border border-slate-800 p-1 rounded-xl text-xs font-black">
                {(["fr", "ar", "en"] as LangCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2.5 py-1 rounded-lg uppercase transition-colors ${
                      lang === code
                        ? "bg-amber-400 text-slate-950"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {code === "ar" ? "عربي" : code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* IDENTITÉ DE L'AGENCE */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8">
            <div className="space-y-4 max-w-3xl">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-3xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shadow-xl shadow-amber-500/20 flex-shrink-0">
                  <Building2 className="w-8 h-8 md:w-10 md:h-10" />
                </div>
                <div>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                    {agency.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs sm:text-sm font-bold text-slate-300">
                    {agency.address && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0" />
                        {agency.address}
                      </span>
                    )}
                    {agency.phone && (
                      <a
                        href={`tel:${agency.phone}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors"
                      >
                        <Phone className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        {agency.phone}
                      </a>
                    )}
                    {agency.email && (
                      <a
                        href={`mailto:${agency.email}`}
                        className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors"
                      >
                        <Mail className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                        {agency.email}
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <p className="text-slate-400 text-sm sm:text-base font-medium leading-relaxed">
                {t.heroSubtitle}
              </p>
            </div>

            {/* BOUTONS ACTION DIRECTS */}
            <div className="flex flex-wrap gap-3">
              {waPhone && (
                <a
                  href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                    `Bonjour ${agency.name}, je vous contacte depuis votre vitrine en ligne.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{t.whatsappBtn}</span>
                </a>
              )}
              {agency.phone && (
                <a
                  href={`tel:${agency.phone}`}
                  className="px-6 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-black text-sm inline-flex items-center gap-2 transition-all"
                >
                  <Phone className="w-4 h-4 text-amber-400" />
                  <span>{t.callBtn}</span>
                </a>
              )}
            </div>
          </div>

          {/* COMPTEURS + FILTRES */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-white/10">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "ALL", label: t.tabAll },
                  { id: "TRIPS", label: `${t.tabTrips} (${offers.length})` },
                  { id: "OMRA", label: `${t.tabOmra} (${omraPrograms.length})` },
                  { id: "VISAS", label: t.tabVisas },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                    activeTab === item.id
                      ? "bg-amber-400 text-slate-950 shadow-md"
                      : "bg-slate-900 border border-slate-800 text-slate-300 hover:border-amber-400/40"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-5 text-xs font-bold text-slate-400">
              <span>
                <strong className="text-white">{offers.length}</strong> {t.statsTrips}
              </span>
              <span>
                <strong className="text-emerald-400">{omraPrograms.length}</strong>{" "}
                {t.statsOmra}
              </span>
              <span>
                <strong className="text-amber-400">
                  {Math.max(1, visaCampaigns.length)}
                </strong>{" "}
                {t.statsVisas}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* CONTENU PRINCIPAL */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-12 space-y-16">
        {/* SECTION 1 : VOYAGES ORGANISÉS */}
        {showTrips && (
          <section className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/10 border border-amber-400/30 text-amber-400 flex items-center justify-center flex-shrink-0">
                <PlaneTakeoff className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.tripsTitle}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-400">
                  {t.tripsSub}
                </p>
              </div>
            </div>

            {offers.length === 0 ? (
              <div className="p-10 rounded-3xl bg-slate-900/60 border border-slate-800 text-center text-slate-400 font-bold text-sm">
                {t.noOffers}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {offers.map((offer) => (
                  <div
                    key={offer.id}
                    className="group rounded-[2rem] bg-slate-900/90 border border-slate-800 hover:border-amber-400/50 overflow-hidden shadow-xl flex flex-col transition-all hover:-translate-y-1"
                  >
                    <div className="relative h-48 overflow-hidden bg-slate-950">
                      <img
                        src={offer.imageUrl || FALLBACK_TRIP_IMG}
                        alt={offer.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                      {offer.destination && (
                        <span className="absolute top-3.5 start-3.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 text-xs font-black text-white inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-400" />
                          {offer.destination}
                        </span>
                      )}
                      {offer.availableSeats !== null && (
                        <span className="absolute bottom-3 end-3.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-black text-emerald-300 inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {offer.availableSeats} {t.seatsLeft}
                        </span>
                      )}
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <h3 className="text-lg font-black text-white leading-snug">
                          {offer.title}
                        </h3>
                        {offer.startDate && (
                          <p className="text-xs font-bold text-slate-400 mt-2 inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-amber-400" />
                            {new Date(offer.startDate).toLocaleDateString("fr-FR")}
                            {offer.endDate
                              ? ` → ${new Date(offer.endDate).toLocaleDateString("fr-FR")}`
                              : ""}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                            {t.fromPrice}
                          </p>
                          <p className="text-xl font-black text-amber-400">
                            {formatDA(offer.price)}
                          </p>
                        </div>

                        <Link
                          href={`/offre/${offer.id}`}
                          className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>{t.bookOffer}</span>
                          <ArrowRight
                            className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`}
                          />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* SECTION 2 : PROGRAMMES OMRA & HAJJ */}
        {showOmra && (
          <section className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0">
                <Moon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.omraTitle}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-400">
                  {t.omraSub}
                </p>
              </div>
            </div>

            {omraPrograms.length === 0 ? (
              <div className="p-10 rounded-3xl bg-slate-900/60 border border-slate-800 text-center text-slate-400 font-bold text-sm">
                {t.noOmra}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {omraPrograms.map((prog) => {
                  const duration = getDurationDays(
                    prog.departureDate,
                    prog.returnDate
                  );
                  const depTxt = prog.departureDate
                    ? new Date(prog.departureDate).toLocaleDateString("fr-FR")
                    : "—";
                  const retTxt = prog.returnDate
                    ? new Date(prog.returnDate).toLocaleDateString("fr-FR")
                    : "—";
                  const waOmraUrl = waPhone
                    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(
                        `Salam ${agency.name}, je souhaite réserver ou avoir plus d'informations sur le programme Omra : ${prog.title} (Départ ${depTxt}).`
                      )}`
                    : null;

                  return (
                    <div
                      key={prog.id}
                      className="rounded-[2rem] bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/35 border border-emerald-500/25 hover:border-emerald-400/50 p-6 sm:p-7 shadow-xl flex flex-col justify-between gap-6 transition-all"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-black uppercase inline-flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" /> Omra
                          </span>
                          {duration && (
                            <span className="text-xs font-black text-amber-300 bg-amber-400/10 px-3 py-1 rounded-full">
                              {duration} {t.days}
                            </span>
                          )}
                        </div>

                        <h3 className="text-xl font-black text-white">
                          {prog.title}
                        </h3>

                        <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-300">
                          <span className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                            {t.departure} : {depTxt}
                          </span>
                          <span className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-amber-400" />
                            {t.returnLbl} : {retTxt}
                          </span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                            {t.fromPrice}
                          </p>
                          <p className="text-2xl font-black text-emerald-400">
                            {formatDA(prog.price)}
                          </p>
                        </div>

                        {waOmraUrl ? (
                          <a
                            href={waOmraUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>{t.bookOmraWa}</span>
                          </a>
                        ) : agency.phone ? (
                          <a
                            href={`tel:${agency.phone}`}
                            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-2 transition-colors"
                          >
                            <Phone className="w-4 h-4" />
                            <span>{agency.phone}</span>
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* SECTION 3 : SERVICES VISAS */}
        {showVisas && (
          <section className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center flex-shrink-0">
                <Globe className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {t.visasTitle}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-400">
                  {t.visasSub}
                </p>
              </div>
            </div>

            {visaCampaigns.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visaCampaigns.map((vc) => (
                  <div
                    key={vc.id}
                    className="rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-indigo-400/50 p-6 flex flex-col justify-between gap-5 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-300 bg-indigo-500/15 px-3 py-1 rounded-full">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{vc.country || "Visa"}</span>
                      </div>
                      <h3 className="text-lg font-black text-white">{vc.title}</h3>
                      {vc.description && (
                        <p className="text-xs text-slate-400 line-clamp-2 font-medium">
                          {vc.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                      {vc.price > 0 ? (
                        <span className="text-lg font-black text-amber-400">
                          {formatDA(vc.price)}
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-slate-400">
                          Sur étude
                        </span>
                      )}

                      <Link
                        href={`/demande-visa/${vc.slug}`}
                        className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-black text-xs inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{t.applyVisa}</span>
                        <ArrowRight
                          className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`}
                        />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CARTE DEMANDE DE VISA GÉNÉRALE (RELIÉE AU FORMULAIRE EXISTANT) */}
            <div className="rounded-[2rem] bg-gradient-to-r from-indigo-950/60 via-slate-900 to-amber-950/30 border border-indigo-400/30 p-7 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  {t.generalVisaTitle}
                </h3>
                <p className="text-sm text-slate-300 font-medium">
                  {t.generalVisaDesc}
                </p>
              </div>

              <Link
                href={`/formulaire/${agency.id}/visa`}
                className="px-6 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm inline-flex items-center gap-2 shadow-lg shadow-amber-500/15 whitespace-nowrap transition-colors"
              >
                <FileText className="w-5 h-5" />
                <span>{t.generalVisaBtn}</span>
              </Link>
            </div>
          </section>
        )}
      </main>

      {/* SIGNATURE VIRALE SAFAR BY INVENTRA TECH */}
      <InventraFooter variant="dark" />
    </div>
  );
}