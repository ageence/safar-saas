"use client";

import { useState, useMemo } from "react";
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
  Search,
  Compass,
  Clock,
  Award,
  X,
} from "lucide-react";
import { InventraFooter } from "@/components/inventra-brand";
import type { AgencySocials } from "@/lib/agency-address";

type LangCode = "fr" | "ar" | "en";

const COPY: Record<
  LangCode,
  {
    officialBadge: string;
    heroTagline: string;
    heroSubtitle: string;
    whatsappBtn: string;
    callBtn: string;
    shareBtn: string;
    trackBtn: string;
    copied: string;
    searchPlaceholder: string;
    tabAll: string;
    tabTrips: string;
    tabOmra: string;
    tabVisas: string;
    trust1Title: string;
    trust1Sub: string;
    trust2Title: string;
    trust2Sub: string;
    trust3Title: string;
    trust3Sub: string;
    tripsTitle: string;
    tripsSub: string;
    omraTitle: string;
    omraSub: string;
    omraPill: string;
    visasTitle: string;
    visasSub: string;
    visaDefaultTag: string;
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
    onStudy: string;
    noOffers: string;
    noOmra: string;
    noResults: string;
    resetSearch: string;
    statsTrips: string;
    statsOmra: string;
    statsVisas: string;
    currency: string;
  }
> = {
  fr: {
    officialBadge: "Agence Agréée • Vitrine Officielle",
    heroTagline: "Voyagez l'esprit libre avec",
    heroSubtitle:
      "Séjours organisés, programmes Omra & Hajj encadrés et accompagnement complet pour vos dossiers Visas.",
    whatsappBtn: "WhatsApp Direct",
    callBtn: "Appeler",
    shareBtn: "Partager",
    trackBtn: "Suivre mon Dossier",
    copied: "Lien copié !",
    searchPlaceholder: "Rechercher une destination, Omra, visa...",
    tabAll: "Tout explorer",
    tabTrips: "Voyages",
    tabOmra: "Omra & Hajj",
    tabVisas: "Visas",
    trust1Title: "Réservation Rapide",
    trust1Sub: "Confirmation immédiate en ligne",
    trust2Title: "Accompagnement 7j/7",
    trust2Sub: "Conseillers dédiés avant & pendant le séjour",
    trust3Title: "Dossiers Sécurisés",
    trust3Sub: "Suivi transparent des paiements et visas",
    tripsTitle: "Voyages Organisés & Séjours",
    tripsSub:
      "Des destinations soigneusement sélectionnées pour vos prochaines vacances.",
    omraTitle: "Programmes Omra & Hajj",
    omraSub:
      "Départs encadrés avec hôtels proches des lieux saints et guides expérimentés.",
    omraPill: "Omra & Hajj",
    visasTitle: "Services & Dossiers Visas",
    visasSub:
      "Un accompagnement professionnel de la préparation jusqu'au dépôt.",
    visaDefaultTag: "Visa",
    bookOffer: "Voir & Réserver",
    bookOmraWa: "Réserver sur WhatsApp",
    applyVisa: "Déposer mon dossier",
    generalVisaTitle: "Besoin d'un Visa sur mesure ?",
    generalVisaDesc:
      "Schengen, Turquie, Dubaï, Canada, Royaume-Uni... Remplissez notre formulaire express et notre équipe vous rappelle rapidement.",
    generalVisaBtn: "Lancer ma demande de Visa",
    seatsLeft: "places restantes",
    departure: "Départ",
    returnLbl: "Retour",
    days: "jours",
    fromPrice: "À partir de",
    onStudy: "Sur étude",
    noOffers: "Aucune offre voyage publiée pour le moment.",
    noOmra: "Aucun programme Omra programmé pour le moment.",
    noResults: "Aucun résultat ne correspond à votre recherche.",
    resetSearch: "Tout afficher",
    statsTrips: "Voyages",
    statsOmra: "Omra",
    statsVisas: "Visas",
    currency: "DA",
  },
  ar: {
    officialBadge: "وكالة سياحية معتمدة • الموقع الرسمي",
    heroTagline: "سافر بكل راحة وثقة مع",
    heroSubtitle:
      "رحلات سياحية منظمة، برامج عمرة وحج مؤطرة ومرافقة احترافية كاملة لملفات التأشيرات.",
    whatsappBtn: "واتساب مباشر",
    callBtn: "اتصال",
    shareBtn: "مشاركة",
    trackBtn: "تتبع ملفي",
    copied: "تم النسخ!",
    searchPlaceholder: "ابحث عن وجهة، برنامج عمرة، أو تأشيرة...",
    tabAll: "عرض الكل",
    tabTrips: "الرحلات",
    tabOmra: "العمرة والحج",
    tabVisas: "التأشيرات",
    trust1Title: "حجز سريع ومباشر",
    trust1Sub: "تأكيد فوري لطلبك عبر الإنترنت",
    trust2Title: "مرافقة 7/7",
    trust2Sub: "فريق مختص يرافقك قبل وأثناء الرحلة",
    trust3Title: "ملفات موثوقة",
    trust3Sub: "متابعة دقيقة وشفافة للتأشيرات والمدفوعات",
    tripsTitle: "الرحلات المنظمة والسياحية",
    tripsSub: "وجهات مختارة بعناية لعطلة استثنائية لا تُنسى.",
    omraTitle: "برامج العمرة والحج",
    omraSub:
      "رحلات روحانية مؤطرة مع فنادق قريبة من الحرمين ومرشدين ذوي خبرة.",
    omraPill: "العمرة والحج",
    visasTitle: "خدمات وطلبات التأشيرات",
    visasSub: "مرافقة احترافية من تحضير الملف حتى الحصول على التأشيرة.",
    visaDefaultTag: "تأشيرة",
    bookOffer: "التفاصيل والحجز",
    bookOmraWa: "حجز عبر واتساب",
    applyVisa: "تقديم الملف",
    generalVisaTitle: "تحتاج إلى تأشيرة لأي وجهة؟",
    generalVisaDesc:
      "شنغن، تركيا، دبي، كندا، بريطانيا... املأ الاستمارة السريعة وسيتواصل معك مستشارنا في أقرب وقت.",
    generalVisaBtn: "ابدأ طلب التأشيرة الآن",
    seatsLeft: "مقاعد متبقية",
    departure: "الذهاب",
    returnLbl: "العودة",
    days: "أيام",
    fromPrice: "ابتداءً من",
    onStudy: "حسب الدراسة",
    noOffers: "لا توجد رحلات منشورة حالياً.",
    noOmra: "لا توجد برامج عمرة مبرمجة حالياً.",
    noResults: "لا توجد نتائج مطابقة لبحثك.",
    resetSearch: "عرض الكل",
    statsTrips: "رحلات",
    statsOmra: "عمرة",
    statsVisas: "تأشيرات",
    currency: "د.ج",
  },
  en: {
    officialBadge: "Official Travel Agency • Online Storefront",
    heroTagline: "Travel with peace of mind with",
    heroSubtitle:
      "Curated holiday packages, guided Umrah & Hajj programs, and seamless visa processing.",
    whatsappBtn: "WhatsApp Chat",
    callBtn: "Call Us",
    shareBtn: "Share",
    trackBtn: "Track my Booking",
    copied: "Link copied!",
    searchPlaceholder: "Search a destination, Umrah, or visa...",
    tabAll: "Explore All",
    tabTrips: "Trips",
    tabOmra: "Umrah & Hajj",
    tabVisas: "Visas",
    trust1Title: "Fast Online Booking",
    trust1Sub: "Instant online seat reservation",
    trust2Title: "Dedicated Support",
    trust2Sub: "Advisors available before & during your trip",
    trust3Title: "Trusted Processing",
    trust3Sub: "Transparent visa and payment tracking",
    tripsTitle: "Organized Trips & Holidays",
    tripsSub: "Handpicked destinations designed for unforgettable journeys.",
    omraTitle: "Umrah & Hajj Packages",
    omraSub: "Guided departures with prime hotels and experienced leaders.",
    omraPill: "Umrah & Hajj",
    visasTitle: "Visa Services & Processing",
    visasSub:
      "Professional assistance from document preparation to submission.",
    visaDefaultTag: "Visa",
    bookOffer: "View & Book",
    bookOmraWa: "Book on WhatsApp",
    applyVisa: "Apply Now",
    generalVisaTitle: "Need a Custom Visa Service?",
    generalVisaDesc:
      "Schengen, Turkey, Dubai, Canada, UK... Complete our quick form and an advisor will reach out.",
    generalVisaBtn: "Start Visa Application",
    seatsLeft: "seats left",
    departure: "Departure",
    returnLbl: "Return",
    days: "days",
    fromPrice: "Starting from",
    onStudy: "Upon review",
    noOffers: "No trips published yet.",
    noOmra: "No Umrah programs scheduled yet.",
    noResults: "No results match your search.",
    resetSearch: "Show all",
    statsTrips: "Trips",
    statsOmra: "Umrah",
    statsVisas: "Visas",
    currency: "DA",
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

function getDurationDays(
  start?: string | null,
  end?: string | null
): number | null {
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null;
  return Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)));
}

const HERO_BG =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=2000&auto=format&fit=crop";

const FALLBACK_TRIP_IMG =
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=1200&auto=format&fit=crop";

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
    socials?: AgencySocials;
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
  const [activeTab, setActiveTab] = useState<"ALL" | "TRIPS" | "OMRA" | "VISAS">(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const t = COPY[lang];
  const isAr = lang === "ar";
  const dateLocale = lang === "en" ? "en-US" : "fr-FR";
  const waPhone = toWhatsAppPhone(agency.phone);

  const formatDA = (amount: number) =>
    `${new Intl.NumberFormat("fr-DZ").format(amount)} ${t.currency}`;

  const generalWaText =
    lang === "ar"
      ? `السلام عليكم ${agency.name}، أتواصل معكم من موقعكم الإلكتروني للاستفسار حول عروضكم.`
      : lang === "en"
      ? `Hello ${agency.name}, I am contacting you from your online storefront for more information.`
      : `Bonjour ${agency.name}, je vous contacte depuis votre vitrine en ligne.`;

  const q = searchQuery.trim().toLowerCase();

  const filteredOffers = useMemo(() => {
    if (!q) return offers;
    return offers.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.destination.toLowerCase().includes(q)
    );
  }, [offers, q]);

  const filteredOmra = useMemo(() => {
    if (!q) return omraPrograms;
    return omraPrograms.filter((p) => p.title.toLowerCase().includes(q));
  }, [omraPrograms, q]);

  const filteredVisas = useMemo(() => {
    if (!q) return visaCampaigns;
    return visaCampaigns.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.country.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
    );
  }, [visaCampaigns, q]);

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

  const heroImage = offers[0]?.imageUrl || HERO_BG;

  const hasSocials = Boolean(
    agency.socials &&
      (agency.socials.facebookUrl ||
        agency.socials.instagramUrl ||
        agency.socials.tiktokUrl)
  );

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="force-light min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] text-slate-800 flex flex-col font-sans selection:bg-sky-100 selection:text-sky-900"
    >
      {/* BARRE DE NAVIGATION FLOTTANTE LUMINEUSE */}
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 min-h-[64px] sm:min-h-[72px] py-2.5 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-sky-500 via-cyan-500 to-teal-500 text-white flex items-center justify-center shadow-md shadow-sky-500/25 flex-shrink-0">
              <Compass className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-black text-sm sm:text-lg text-slate-900 truncate leading-tight">
                {agency.name}
              </p>
              {agency.address && (
                <p className="text-[11px] font-bold text-slate-500 truncate hidden md:flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-sky-500 flex-shrink-0" />
                  {agency.address}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <Link
              href={`/suivi?agencyId=${agency.id}`}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200/80 text-sky-700 text-xs font-black inline-flex items-center gap-1.5 transition-colors"
              title={t.trackBtn}
            >
              <Search className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
              <span className="hidden sm:inline">{t.trackBtn}</span>
            </Link>

            <button
              type="button"
              onClick={handleShare}
              aria-label={t.shareBtn}
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4 text-sky-600" />
              )}
              <span className="hidden sm:inline">
                {copied ? t.copied : t.shareBtn}
              </span>
            </button>

            <div className="flex bg-slate-100 p-0.5 sm:p-1 rounded-xl text-[10px] sm:text-[11px] font-black">
              {(["fr", "ar", "en"] as LangCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg uppercase transition-all ${
                    lang === code
                      ? "bg-white text-sky-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {code === "ar" ? "عربي" : code}
                </button>
              ))}
            </div>

            {waPhone && (
              <a
                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                  generalWaText
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs shadow-sm shadow-emerald-500/25 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.whatsappBtn}</span>
              </a>
            )}
          </div>
        </div>
      </nav>

      {/* HERO PANORAMIQUE LUMINEUX & ÉDITORIAL */}
      <header className="relative pt-4 sm:pt-8 pb-6 sm:pb-10 px-3 sm:px-6 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-50 via-[#FAF9F6] to-[#FAF9F6]" />
        <div className="pointer-events-none absolute -top-24 -end-24 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-amber-200/35 blur-[100px]" />
        <div className="pointer-events-none absolute top-10 -start-24 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-sky-200/40 blur-[100px]" />

        <div className="relative z-10 max-w-6xl mx-auto">
          <div className="relative rounded-[1.75rem] sm:rounded-[2.5rem] overflow-hidden shadow-[0_20px_60px_rgba(14,116,144,0.16)] border border-white">
            <div className="absolute inset-0">
              <img
                src={heroImage}
                alt={agency.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-sky-950/80 via-sky-900/60 to-teal-900/45" />
              <div className="absolute inset-0 bg-gradient-to-t from-sky-950/75 via-transparent to-white/10" />
            </div>

            <div className="relative z-10 p-5 sm:p-10 lg:p-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8">
              <div className="space-y-4 sm:space-y-5 max-w-2xl min-w-0">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-sky-900 text-[11px] sm:text-xs font-black shadow-sm">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{t.officialBadge}</span>
                </div>

                <div>
                  <p className="text-amber-300 font-extrabold text-xs sm:text-base tracking-wide mb-1">
                    {t.heroTagline}
                  </p>
                  <h1 className="text-2xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1] drop-shadow-sm break-words">
                    {agency.name}
                  </h1>
                </div>

                <p className="text-sky-50/95 text-xs sm:text-base font-medium leading-relaxed max-w-xl">
                  {t.heroSubtitle}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {agency.address && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-white/95 backdrop-blur-md text-slate-800 text-[11px] sm:text-xs font-bold shadow-sm max-w-full">
                      <MapPin className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
                      <span className="truncate">{agency.address}</span>
                    </span>
                  )}
                  {agency.phone && (
                    <a
                      href={`tel:${agency.phone}`}
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-white/95 hover:bg-white backdrop-blur-md text-slate-800 text-[11px] sm:text-xs font-extrabold shadow-sm transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span>{agency.phone}</span>
                    </a>
                  )}
                  {agency.email && (
                    <a
                      href={`mailto:${agency.email}`}
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-white/95 hover:bg-white backdrop-blur-md text-slate-800 text-[11px] sm:text-xs font-bold shadow-sm transition-colors max-w-full"
                    >
                      <Mail className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <span className="truncate">{agency.email}</span>
                    </a>
                  )}
                </div>

                {/* RÉSEAUX SOCIAUX DE L'AGENCE */}
                {hasSocials && agency.socials && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {agency.socials.facebookUrl && (
                      <a
                        href={agency.socials.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-black shadow-sm transition-colors"
                      >
                        Facebook
                        {agency.socials.facebookName
                          ? ` • ${agency.socials.facebookName}`
                          : ""}
                      </a>
                    )}
                    {agency.socials.instagramUrl && (
                      <a
                        href={agency.socials.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-pink-500 to-amber-500 hover:opacity-90 text-white text-xs font-black shadow-sm transition-opacity"
                      >
                        Instagram
                        {agency.socials.instagramName
                          ? ` • ${agency.socials.instagramName}`
                          : ""}
                      </a>
                    )}
                    {agency.socials.tiktokUrl && (
                      <a
                        href={agency.socials.tiktokUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-white/25 text-white text-xs font-black shadow-sm transition-colors"
                      >
                        TikTok
                        {agency.socials.tiktokName
                          ? ` • ${agency.socials.tiktokName}`
                          : ""}
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl border border-white/80 w-full lg:w-80 space-y-4 flex-shrink-0">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 sm:p-2.5 rounded-2xl bg-sky-50">
                    <p className="text-lg sm:text-xl font-black text-sky-700">
                      {offers.length}
                    </p>
                    <p className="text-[10px] font-extrabold text-slate-500 uppercase truncate">
                      {t.statsTrips}
                    </p>
                  </div>
                  <div className="p-2 sm:p-2.5 rounded-2xl bg-emerald-50">
                    <p className="text-lg sm:text-xl font-black text-emerald-700">
                      {omraPrograms.length}
                    </p>
                    <p className="text-[10px] font-extrabold text-slate-500 uppercase truncate">
                      {t.statsOmra}
                    </p>
                  </div>
                  <div className="p-2 sm:p-2.5 rounded-2xl bg-amber-50">
                    <p className="text-lg sm:text-xl font-black text-amber-700">
                      {Math.max(1, visaCampaigns.length)}
                    </p>
                    <p className="text-[10px] font-extrabold text-slate-500 uppercase truncate">
                      {t.statsVisas}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
                  {waPhone && (
                    <a
                      href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                        generalWaText
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 sm:py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all"
                    >
                      <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                      <span>{t.whatsappBtn}</span>
                    </a>
                  )}

                  {agency.phone && (
                    <a
                      href={`tel:${agency.phone}`}
                      className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-sky-50 text-slate-800 hover:text-sky-800 font-black text-xs flex items-center justify-center gap-2 transition-colors"
                    >
                      <Phone className="w-4 h-4 text-sky-600 flex-shrink-0" />
                      <span>{t.callBtn}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* BARRE DE RECHERCHE & FILTRES */}
          <div className="relative z-20 mt-4 lg:-mt-9 max-w-4xl mx-auto sm:px-2">
            <div className="bg-white rounded-3xl sm:rounded-[1.75rem] p-3 sm:p-4 shadow-[0_14px_45px_rgba(15,23,42,0.09)] border border-slate-200/80 flex flex-col md:flex-row items-stretch md:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-sky-500 absolute start-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full ps-10 pe-9 py-3 rounded-2xl bg-slate-50 border border-slate-200/80 focus:border-sky-400 focus:bg-white outline-none text-xs sm:text-sm font-bold text-slate-800 placeholder-slate-400 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                {(
                  [
                    { id: "ALL", label: t.tabAll, icon: Sparkles },
                    { id: "TRIPS", label: t.tabTrips, icon: PlaneTakeoff },
                    { id: "OMRA", label: t.tabOmra, icon: Moon },
                    { id: "VISAS", label: t.tabVisas, icon: Globe },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`px-3 py-2.5 rounded-2xl text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                        active
                          ? "bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-md shadow-sky-500/25"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* BANDEAU DE CONFIANCE */}
      <section className="relative z-20 max-w-6xl w-full mx-auto px-3 sm:px-6 mt-2 mb-10 sm:mb-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-md shadow-slate-200/40 flex items-center gap-3.5 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm text-slate-900">
                {t.trust1Title}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                {t.trust1Sub}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-md shadow-slate-200/40 flex items-center gap-3.5 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <Award className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm text-slate-900">
                {t.trust2Title}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                {t.trust2Sub}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-md shadow-slate-200/40 flex items-center gap-3.5 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm text-slate-900">
                {t.trust3Title}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                {t.trust3Sub}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CONTENU PRINCIPAL */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 pb-16 space-y-14 sm:space-y-20">
        {/* SECTION 1 : VOYAGES ORGANISÉS */}
        {showTrips && (
          <section className="space-y-5 sm:space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-500 text-white shadow-lg shadow-sky-500/25 flex items-center justify-center flex-shrink-0">
                  <PlaneTakeoff className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {t.tripsTitle}
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                    {t.tripsSub}
                  </p>
                </div>
              </div>

              {q && filteredOffers.length === 0 && offers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs font-black text-sky-600 hover:underline self-start sm:self-auto"
                >
                  {t.resetSearch}
                </button>
              )}
            </div>

            {filteredOffers.length === 0 ? (
              <div className="p-10 sm:p-12 rounded-[2rem] bg-white border border-dashed border-slate-300 text-center text-slate-400 font-bold text-sm">
                {offers.length === 0 ? t.noOffers : t.noResults}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
                {filteredOffers.map((offer) => (
                  <article
                    key={offer.id}
                    className="group rounded-[1.75rem] sm:rounded-[2rem] bg-white border border-slate-200/80 hover:border-sky-300 overflow-hidden shadow-[0_12px_35px_rgba(15,23,42,0.06)] hover:shadow-[0_22px_50px_rgba(14,165,233,0.16)] flex flex-col transition-all duration-300 hover:-translate-y-1"
                  >
                    <div className="relative h-48 sm:h-56 overflow-hidden bg-sky-50">
                      <img
                        src={offer.imageUrl || FALLBACK_TRIP_IMG}
                        alt={offer.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />

                      {offer.destination && (
                        <span className="absolute top-3.5 start-3.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-xs font-black text-slate-800 shadow-md inline-flex items-center gap-1.5 max-w-[75%]">
                          <MapPin className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                          <span className="truncate">{offer.destination}</span>
                        </span>
                      )}

                      {offer.availableSeats !== null && (
                        <span className="absolute bottom-3 end-3.5 px-3 py-1 rounded-full bg-emerald-500/95 text-white text-[11px] font-black shadow-md inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {offer.availableSeats} {t.seatsLeft}
                        </span>
                      )}
                    </div>

                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-sky-700 transition-colors leading-snug">
                          {offer.title}
                        </h3>
                        {offer.startDate && (
                          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-bold text-slate-600">
                            <Calendar className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                            <span dir="ltr">
                              {new Date(offer.startDate).toLocaleDateString(
                                dateLocale
                              )}
                              {offer.endDate
                                ? ` → ${new Date(
                                    offer.endDate
                                  ).toLocaleDateString(dateLocale)}`
                                : ""}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                            {t.fromPrice}
                          </p>
                          <p className="text-lg sm:text-xl font-black text-slate-900">
                            {formatDA(offer.price)}
                          </p>
                        </div>

                        <Link
                          href={`/offre/${offer.id}`}
                          className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-md shadow-sky-500/20 transition-all"
                        >
                          <span>{t.bookOffer}</span>
                          <ArrowRight
                            className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`}
                          />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* SECTION 2 : PROGRAMMES OMRA & HAJJ */}
        {showOmra && (
          <section className="space-y-5 sm:space-y-7">
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 flex items-center justify-center flex-shrink-0">
                <Moon className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {t.omraTitle}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                  {t.omraSub}
                </p>
              </div>
            </div>

            {filteredOmra.length === 0 ? (
              <div className="p-10 sm:p-12 rounded-[2rem] bg-white border border-dashed border-emerald-200 text-center text-slate-400 font-bold text-sm">
                {omraPrograms.length === 0 ? t.noOmra : t.noResults}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                {filteredOmra.map((prog) => {
                  const duration = getDurationDays(
                    prog.departureDate,
                    prog.returnDate
                  );
                  const depTxt = prog.departureDate
                    ? new Date(prog.departureDate).toLocaleDateString(
                        dateLocale
                      )
                    : "—";
                  const retTxt = prog.returnDate
                    ? new Date(prog.returnDate).toLocaleDateString(dateLocale)
                    : "—";
                  const omraWaMsg =
                    lang === "ar"
                      ? `السلام عليكم ${agency.name}، أرغب في الحجز أو الاستفسار حول برنامج العمرة : ${prog.title} (الذهاب ${depTxt}).`
                      : lang === "en"
                      ? `Hello ${agency.name}, I would like to book or get more details about the Umrah program: ${prog.title} (Departure ${depTxt}).`
                      : `Salam ${agency.name}, je souhaite réserver ou avoir plus d'informations sur le programme Omra : ${prog.title} (Départ ${depTxt}).`;
                  const waOmraUrl = waPhone
                    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(
                        omraWaMsg
                      )}`
                    : null;

                  return (
                    <div
                      key={prog.id}
                      className="relative overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] bg-gradient-to-br from-[#FFFDF7] via-white to-emerald-50/70 border-2 border-amber-200/80 hover:border-emerald-400 p-5 sm:p-8 shadow-[0_14px_40px_rgba(16,185,129,0.08)] flex flex-col justify-between gap-6 transition-all hover:-translate-y-1"
                    >
                      <div className="pointer-events-none absolute -top-12 -end-12 w-36 h-36 rounded-full bg-amber-300/20 blur-2xl" />
                      <div className="pointer-events-none absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-500" />

                      <div className="relative z-10 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-black uppercase inline-flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />{" "}
                            {t.omraPill}
                          </span>
                          {duration && (
                            <span className="text-xs font-black text-amber-800 bg-amber-100/90 px-3 py-1 rounded-full">
                              {duration} {t.days}
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg sm:text-2xl font-black text-slate-900 leading-snug">
                          {prog.title}
                        </h3>

                        <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-700">
                          <span className="px-3 py-2 rounded-xl bg-white border border-slate-200/80 shadow-sm inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            {t.departure} : <strong dir="ltr">{depTxt}</strong>
                          </span>
                          <span className="px-3 py-2 rounded-xl bg-white border border-slate-200/80 shadow-sm inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                            {t.returnLbl} : <strong dir="ltr">{retTxt}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="relative z-10 pt-5 border-t border-amber-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                            {t.fromPrice}
                          </p>
                          <p className="text-xl sm:text-2xl font-black text-emerald-700">
                            {formatDA(prog.price)}
                          </p>
                        </div>

                        {waOmraUrl ? (
                          <a
                            href={waOmraUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>{t.bookOmraWa}</span>
                          </a>
                        ) : agency.phone ? (
                          <a
                            href={`tel:${agency.phone}`}
                            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs inline-flex items-center justify-center gap-2 transition-colors"
                          >
                            <Phone className="w-4 h-4" />
                            <span dir="ltr">{agency.phone}</span>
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
          <section className="space-y-5 sm:space-y-7">
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25 flex items-center justify-center flex-shrink-0">
                <Globe className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {t.visasTitle}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                  {t.visasSub}
                </p>
              </div>
            </div>

            {filteredVisas.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {filteredVisas.map((vc) => (
                  <div
                    key={vc.id}
                    className="rounded-3xl bg-white border border-slate-200/80 hover:border-indigo-300 p-5 sm:p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 flex flex-col justify-between gap-5 transition-all hover:-translate-y-1"
                  >
                    <div className="space-y-2.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{vc.country || t.visaDefaultTag}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900">
                        {vc.title}
                      </h3>
                      {vc.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 font-medium leading-relaxed">
                          {vc.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      {vc.price > 0 ? (
                        <span className="text-lg font-black text-slate-900">
                          {formatDA(vc.price)}
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-slate-400">
                          {t.onStudy}
                        </span>
                      )}

                      <Link
                        href={`/demande-visa/${vc.slug}`}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20 transition-colors"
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

            {/* BANNIÈRE VISA EXPRESS */}
            <div className="relative overflow-hidden rounded-[1.75rem] sm:rounded-[2.25rem] bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 p-6 sm:p-10 text-white shadow-[0_20px_50px_rgba(37,99,235,0.25)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="pointer-events-none absolute -end-16 -top-16 w-64 h-64 rounded-full bg-white/15 blur-2xl" />
              <div className="pointer-events-none absolute -start-10 -bottom-16 w-56 h-56 rounded-full bg-amber-300/20 blur-2xl" />

              <div className="relative z-10 space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-200 text-[11px] font-black uppercase">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{agency.name}</span>
                </div>
                <h3 className="text-xl sm:text-3xl font-black tracking-tight">
                  {t.generalVisaTitle}
                </h3>
                <p className="text-xs sm:text-base text-sky-100 font-medium leading-relaxed">
                  {t.generalVisaDesc}
                </p>
              </div>

              <Link
                href={`/formulaire/${agency.id}/visa`}
                className="relative z-10 w-full md:w-auto px-6 py-4 rounded-2xl bg-white hover:bg-amber-300 text-slate-900 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-xl transition-all hover:scale-[1.02] text-center"
              >
                <FileText className="w-5 h-5 text-sky-600 flex-shrink-0" />
                <span>{t.generalVisaBtn}</span>
              </Link>
            </div>
          </section>
        )}
      </main>

      {/* BOUTON WHATSAPP FLOTTANT */}
      {waPhone && (
        <a
          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
            generalWaText
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="fixed bottom-4 end-4 sm:bottom-6 sm:end-6 z-40 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-xl shadow-emerald-500/35 flex items-center justify-center transition-transform hover:scale-110"
        >
          <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7" />
        </a>
      )}

      <InventraFooter variant="light" lang={lang} />
    </div>
  );
}