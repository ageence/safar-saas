"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  Download,
  Upload,
  Copy,
  Check,
  Wand2,
  Image as ImageIcon,
  Smartphone,
  Square,
  Loader2,
  Palette,
  Languages,
  Trash2,
  Megaphone,
  SlidersHorizontal,
  Type,
  Shapes,
  QrCode,
  Eye,
  EyeOff,
  Stamp,
  Ticket,
  RectangleHorizontal,
  FileText,
  Plane,
  Zap,
  Moon,
} from "lucide-react";
import type { AgencySocials } from "@/lib/agency-address";
import { useLanguage } from "@/components/language-provider";

type FlyerFormat = "SQUARE" | "STORY";
type FlyerLang = "fr" | "ar";
type ThemeKey =
  | "AZURE"
  | "OMRA"
  | "IVORY"
  | "SUNSET"
  | "PRESTIGE"
  | "SAHARA"
  | "ROYAL"
  | "LAGOON"
  | "BORDEAUX"
  | "MINT";
type FontStyleKey = "MODERN" | "LUXURY" | "IMPACT" | "GEOMETRIC";
type MotifKey = "ORBS" | "FLIGHT" | "ISLAMIC" | "WAVES" | "DOTS" | "GOLD_FRAME";
type PriceCardStyle = "TICKET" | "MODERN";
type PresetKey = "VISA" | "BILLETTERIE" | "PROMO_FLASH" | "OMRA";
type CopyTab = "fr" | "ar" | "darija" | "whatsapp";

type PromoItemOption = {
  id: string;
  category: "OMRA" | "VOYAGE";
  title: string;
  destination: string;
  price: number;
  dates: string;
  imageUrl: string | null;
  highlights: string[];
};

type ThemeConfig = {
  label: [string, string, string];
  isLight: boolean;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  titleColor: string;
  subTextColor: string;
  accent: string;
  accentEnd: string;
  badgeText: string;
  cardBg: string;
  cardBorder: string;
  ticketBgStart: string;
  ticketBgEnd: string;
  ticketText: string;
  ticketMuted: string;
  footerBg: string;
  footerText: string;
  swatch: string;
};

type QuickPresetContent = {
  badge: string;
  title: string;
  destination: string;
  dates: string;
  h1: string;
  h2: string;
  h3: string;
  ctaText: string;
};

type QuickPresetConfig = {
  key: PresetKey;
  label: [string, string, string];
  sub: [string, string, string];
  category: "OMRA" | "VOYAGE" | "VISA";
  theme: ThemeKey;
  fontStyle: FontStyleKey;
  motifs: MotifKey[];
  priceCardStyle: PriceCardStyle;
  showPrice: boolean;
  price: number;
  oldPrice: number;
  activeCls: string;
  icon: any;
  fr: QuickPresetContent;
  ar: QuickPresetContent;
};

const QUICK_PRESETS: QuickPresetConfig[] = [
  {
    key: "VISA",
    label: ["Visa Express", "تأشيرة سريعة", "Express Visa"],
    sub: ["Dossiers & RDV", "ملفات ومواعيد", "Files & Appts"],
    category: "VISA",
    theme: "ROYAL",
    fontStyle: "GEOMETRIC",
    motifs: ["ORBS", "DOTS", "GOLD_FRAME"],
    priceCardStyle: "MODERN",
    showPrice: false,
    price: 0,
    oldPrice: 0,
    activeCls:
      "border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-200",
    icon: FileText,
    fr: {
      badge: "SERVICE VISA • ACCOMPAGNEMENT",
      title: "Traitement Dossier Visa",
      destination: "Schengen • Turquie • Dubaï • Canada",
      dates: "Dépôt & RDV toute l'année",
      h1: "Étude & montage complet de votre dossier",
      h2: "Prise de rendez-vous rapide (TLS / VFS / BLS)",
      h3: "Réservation hôtel, vol & assurance voyage",
      ctaText: "Déposer mon dossier",
    },
    ar: {
      badge: "خدمات التأشيرات • مرافقة شاملة",
      title: "معالجة ملفات التأشيرة",
      destination: "شنغن • تركيا • دبي • كندا",
      dates: "حجز المواعيد متوفر طيلة السنة",
      h1: "دراسة وتجهيز الملف بالكامل باحترافية",
      h2: "حجز موعد سريع (TLS / VFS / BLS)",
      h3: "حجز فندقي، تذكرة طيران وتأمين سفر",
      ctaText: "أرسل ملفك الآن",
    },
  },
  {
    key: "BILLETTERIE",
    label: ["Billetterie / Vols", "تذاكر الطيران", "Flight Tickets"],
    sub: ["Toutes compagnies", "جميع الشركات", "All Airlines"],
    category: "VOYAGE",
    theme: "AZURE",
    fontStyle: "IMPACT",
    motifs: ["ORBS", "FLIGHT", "WAVES"],
    priceCardStyle: "TICKET",
    showPrice: true,
    price: 49500,
    oldPrice: 0,
    activeCls:
      "border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200",
    icon: Plane,
    fr: {
      badge: "BILLETTERIE • MEILLEURS TARIFS",
      title: "Billets d'Avion Tous Vols",
      destination: "Europe • Turquie • Moyen-Orient • Asie",
      dates: "Émission immédiate 7j/7",
      h1: "Tarifs négociés sur toutes les compagnies",
      h2: "Vols directs & correspondances optimisées",
      h3: "Modification & assistance bagages garanties",
      ctaText: "Demander un devis",
    },
    ar: {
      badge: "حجز التذاكر • أفضل الأسعار",
      title: "تذاكر طيران لجميع الوجهات",
      destination: "أوروبا • تركيا • الشرق الأوسط • آسيا",
      dates: "إصدار فوري للتذاكر 7/7",
      h1: "أفضل الأسعار لدى جميع شركات الطيران",
      h2: "رحلات مباشرة ومريحة بأقل وقت انتظار",
      h3: "مرافقة مستمرة وإمكانية التعديل بسهولة",
      ctaText: "اطلب السعر الآن",
    },
  },
  {
    key: "PROMO_FLASH",
    label: ["Promo Flash", "عرض خاطف", "Flash Deal"],
    sub: ["Badge -18% VIP", "تخفيض -18% VIP", "Badge -18% VIP"],
    category: "VOYAGE",
    theme: "SUNSET",
    fontStyle: "IMPACT",
    motifs: ["ORBS", "FLIGHT", "GOLD_FRAME"],
    priceCardStyle: "TICKET",
    showPrice: true,
    price: 159000,
    oldPrice: 195000,
    activeCls:
      "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200",
    icon: Zap,
    fr: {
      badge: "PROMO FLASH • 48H SEULEMENT",
      title: "Séjour Istanbul Tout Compris",
      destination: "Istanbul, Turquie • 8 Jours",
      dates: "Dernières places disponibles",
      h1: "Vol Aller / Retour + Bagages 30kg inclus",
      h2: "Hôtel 4★ centre-ville avec Petit-Déjeuner",
      h3: "Transferts aéroport & 3 excursions offertes",
      ctaText: "Bloquer ma place !",
    },
    ar: {
      badge: "عرض خاص • لمدة 48 ساعة فقط",
      title: "رحلة إسطنبول شاملة كل شيء",
      destination: "إسطنبول، تركيا • 8 أيام",
      dates: "آخر المقاعد المتوفرة",
      h1: "تذكرة طيران ذهاب وإياب + أمتعة 30 كلغ",
      h2: "فندق 4 نجوم وسط المدينة مع فطور الصباح",
      h3: "النقل من المطار + 3 جولات سياحية مجانية",
      ctaText: "احجز مقعدك الآن !",
    },
  },
  {
    key: "OMRA",
    label: ["Omra Prestige", "عمرة برستيج", "Umrah Prestige"],
    sub: ["Makkah & Madinah", "مكة والمدينة", "Makkah & Madinah"],
    category: "OMRA",
    theme: "OMRA",
    fontStyle: "LUXURY",
    motifs: ["ORBS", "ISLAMIC", "GOLD_FRAME"],
    priceCardStyle: "TICKET",
    showPrice: true,
    price: 275000,
    oldPrice: 0,
    activeCls:
      "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
    icon: Moon,
    fr: {
      badge: "OMRA CONFORT • PLACES LIMITÉES",
      title: "Programme Omra 15 Jours",
      destination: "Makkah & Madinah • Vol Direct",
      dates: "Départs chaque quinzaine",
      h1: "Hôtels sélectionnés proches des Haramain",
      h2: "Vol Aller / Retour + Visa Omra + Assurance",
      h3: "Encadrement religieux & Mourafiq expérimenté",
      ctaText: "Réserver ma place",
    },
    ar: {
      badge: "عمرة مباركة • الأماكن محدودة",
      title: "برنامج عمرة 15 يوماً",
      destination: "مكة المكرمة والمدينة المنورة • رحلة مباشرة",
      dates: "انطلاقات منتظمة كل أسبوعين",
      h1: "فنادق مختارة وقريبة من الحرمين الشريفين",
      h2: "تذكرة طيران + تأشيرة العمرة + التأمين الصحي",
      h3: "مرافقة دينية وإرشاد متكامل طيلة الرحلة",
      ctaText: "احجز مقعدك الآن",
    },
  },
];

const THEMES: Record<ThemeKey, ThemeConfig> = {
  AZURE: {
    label: ["Azur & Or", "أزرق وذهبي", "Azure & Gold"],
    isLight: false,
    bgStart: "#0284c7",
    bgMid: "#0c4a6e",
    bgEnd: "#082f49",
    titleColor: "#ffffff",
    subTextColor: "rgba(240, 249, 255, 0.92)",
    accent: "#fcd34d",
    accentEnd: "#f59e0b",
    badgeText: "#0f172a",
    cardBg: "rgba(255, 255, 255, 0.13)",
    cardBorder: "rgba(255, 255, 255, 0.26)",
    ticketBgStart: "#ffffff",
    ticketBgEnd: "#f8fafc",
    ticketText: "#0f172a",
    ticketMuted: "#64748b",
    footerBg: "rgba(2, 6, 23, 0.74)",
    footerText: "rgba(255, 255, 255, 0.90)",
    swatch: "from-sky-400 via-sky-600 to-blue-950",
  },
  OMRA: {
    label: ["Omra Émeraude", "زمردي عمرة", "Umrah Emerald"],
    isLight: false,
    bgStart: "#059669",
    bgMid: "#064e3b",
    bgEnd: "#022c22",
    titleColor: "#ffffff",
    subTextColor: "rgba(236, 253, 245, 0.92)",
    accent: "#fde68a",
    accentEnd: "#d97706",
    badgeText: "#022c22",
    cardBg: "rgba(255, 255, 255, 0.11)",
    cardBorder: "rgba(253, 230, 138, 0.34)",
    ticketBgStart: "#fffdf7",
    ticketBgEnd: "#fef3c7",
    ticketText: "#064e3b",
    ticketMuted: "#047857",
    footerBg: "rgba(2, 44, 34, 0.82)",
    footerText: "rgba(236, 253, 245, 0.92)",
    swatch: "from-emerald-500 via-emerald-800 to-amber-500",
  },
  IVORY: {
    label: ["Ivoire & Or", "عاجي وذهبي", "Ivory & Gold"],
    isLight: true,
    bgStart: "#fffdf8",
    bgMid: "#f8fafc",
    bgEnd: "#e0f2fe",
    titleColor: "#0f172a",
    subTextColor: "#334155",
    accent: "#0284c7",
    accentEnd: "#0369a1",
    badgeText: "#ffffff",
    cardBg: "rgba(255, 255, 255, 0.86)",
    cardBorder: "rgba(14, 165, 233, 0.25)",
    ticketBgStart: "#0f172a",
    ticketBgEnd: "#1e293b",
    ticketText: "#ffffff",
    ticketMuted: "#cbd5e1",
    footerBg: "#0f172a",
    footerText: "rgba(241, 245, 249, 0.92)",
    swatch: "from-amber-100 via-white to-sky-300",
  },
  SUNSET: {
    label: ["Soleil Corail", "غروب مرجاني", "Coral Sunset"],
    isLight: false,
    bgStart: "#f97316",
    bgMid: "#be185d",
    bgEnd: "#4c0519",
    titleColor: "#ffffff",
    subTextColor: "rgba(255, 247, 237, 0.94)",
    accent: "#fef08a",
    accentEnd: "#facc15",
    badgeText: "#4c0519",
    cardBg: "rgba(255, 255, 255, 0.14)",
    cardBorder: "rgba(255, 255, 255, 0.28)",
    ticketBgStart: "#ffffff",
    ticketBgEnd: "#fff7ed",
    ticketText: "#4c0519",
    ticketMuted: "#9a3412",
    footerBg: "rgba(38, 6, 18, 0.78)",
    footerText: "rgba(255, 247, 237, 0.92)",
    swatch: "from-orange-400 via-pink-600 to-rose-950",
  },
  PRESTIGE: {
    label: ["Prestige Or", "فخامة ذهبية", "Gold Prestige"],
    isLight: false,
    bgStart: "#1e293b",
    bgMid: "#0f172a",
    bgEnd: "#020617",
    titleColor: "#ffffff",
    subTextColor: "rgba(226, 232, 240, 0.92)",
    accent: "#fde68a",
    accentEnd: "#f59e0b",
    badgeText: "#020617",
    cardBg: "rgba(255, 255, 255, 0.08)",
    cardBorder: "rgba(245, 158, 11, 0.36)",
    ticketBgStart: "#fefce8",
    ticketBgEnd: "#fef3c7",
    ticketText: "#0f172a",
    ticketMuted: "#78350f",
    footerBg: "rgba(2, 6, 23, 0.85)",
    footerText: "rgba(248, 250, 252, 0.90)",
    swatch: "from-slate-700 via-slate-900 to-amber-500",
  },
  SAHARA: {
    label: ["Sahara Cuivre", "صحراء نحاسي", "Sahara Copper"],
    isLight: false,
    bgStart: "#b45309",
    bgMid: "#78350f",
    bgEnd: "#291408",
    titleColor: "#fffbeb",
    subTextColor: "rgba(254, 243, 199, 0.92)",
    accent: "#fde68a",
    accentEnd: "#f59e0b",
    badgeText: "#291408",
    cardBg: "rgba(255, 251, 235, 0.12)",
    cardBorder: "rgba(253, 230, 138, 0.30)",
    ticketBgStart: "#fffbeb",
    ticketBgEnd: "#fef3c7",
    ticketText: "#451a03",
    ticketMuted: "#92400e",
    footerBg: "rgba(28, 12, 4, 0.82)",
    footerText: "rgba(254, 243, 199, 0.92)",
    swatch: "from-amber-500 via-amber-800 to-stone-950",
  },
  ROYAL: {
    label: ["Nuit Royale", "ليل ملكي", "Royal Night"],
    isLight: false,
    bgStart: "#4338ca",
    bgMid: "#1e1b4b",
    bgEnd: "#090724",
    titleColor: "#ffffff",
    subTextColor: "rgba(224, 231, 255, 0.92)",
    accent: "#38bdf8",
    accentEnd: "#818cf8",
    badgeText: "#090724",
    cardBg: "rgba(255, 255, 255, 0.11)",
    cardBorder: "rgba(129, 140, 248, 0.35)",
    ticketBgStart: "#ffffff",
    ticketBgEnd: "#eef2ff",
    ticketText: "#1e1b4b",
    ticketMuted: "#4338ca",
    footerBg: "rgba(9, 7, 36, 0.82)",
    footerText: "rgba(224, 231, 255, 0.92)",
    swatch: "from-indigo-500 via-indigo-900 to-sky-400",
  },
  LAGOON: {
    label: ["Lagon Turquoise", "فيروزي", "Turquoise Lagoon"],
    isLight: false,
    bgStart: "#06b6d4",
    bgMid: "#0f766e",
    bgEnd: "#042f2e",
    titleColor: "#ffffff",
    subTextColor: "rgba(240, 253, 250, 0.94)",
    accent: "#fef08a",
    accentEnd: "#f59e0b",
    badgeText: "#042f2e",
    cardBg: "rgba(255, 255, 255, 0.14)",
    cardBorder: "rgba(255, 255, 255, 0.28)",
    ticketBgStart: "#ffffff",
    ticketBgEnd: "#f0fdfa",
    ticketText: "#134e4a",
    ticketMuted: "#0f766e",
    footerBg: "rgba(4, 47, 46, 0.82)",
    footerText: "rgba(240, 253, 250, 0.92)",
    swatch: "from-cyan-400 via-teal-600 to-emerald-950",
  },
  BORDEAUX: {
    label: ["Bordeaux VIP", "عنابي VIP", "Bordeaux VIP"],
    isLight: false,
    bgStart: "#9f1239",
    bgMid: "#581c36",
    bgEnd: "#240814",
    titleColor: "#ffffff",
    subTextColor: "rgba(255, 241, 242, 0.92)",
    accent: "#fde68a",
    accentEnd: "#eab308",
    badgeText: "#240814",
    cardBg: "rgba(255, 255, 255, 0.11)",
    cardBorder: "rgba(253, 230, 138, 0.30)",
    ticketBgStart: "#fffdf9",
    ticketBgEnd: "#ffe4e6",
    ticketText: "#4c0519",
    ticketMuted: "#9f1239",
    footerBg: "rgba(36, 8, 20, 0.84)",
    footerText: "rgba(255, 241, 242, 0.92)",
    swatch: "from-rose-700 via-rose-950 to-amber-400",
  },
  MINT: {
    label: ["Perle Menthe", "لؤلؤي نعناعي", "Mint Pearl"],
    isLight: true,
    bgStart: "#ecfdf5",
    bgMid: "#ffffff",
    bgEnd: "#fef3c7",
    titleColor: "#064e3b",
    subTextColor: "#065f46",
    accent: "#059669",
    accentEnd: "#047857",
    badgeText: "#ffffff",
    cardBg: "rgba(255, 255, 255, 0.88)",
    cardBorder: "rgba(5, 150, 105, 0.25)",
    ticketBgStart: "#064e3b",
    ticketBgEnd: "#022c22",
    ticketText: "#ffffff",
    ticketMuted: "#a7f3d0",
    footerBg: "#022c22",
    footerText: "rgba(236, 253, 245, 0.92)",
    swatch: "from-emerald-100 via-white to-amber-200",
  },
};

const FONT_STYLES: Record<
  FontStyleKey,
  {
    label: [string, string, string];
    sample: string;
    frStack: string;
    arStack: string;
  }
> = {
  MODERN: {
    label: ["Moderne", "عصري", "Modern"],
    sample: "Aa • أب",
    frStack: "'Poppins', 'Segoe UI', Arial, sans-serif",
    arStack: "'Cairo', 'Tahoma', Arial, sans-serif",
  },
  LUXURY: {
    label: ["Luxe Serif", "فاخر كلاسيكي", "Luxury Serif"],
    sample: "Aa • أب",
    frStack: "'Playfair Display', Georgia, 'Times New Roman', serif",
    arStack: "'Amiri', Georgia, 'Tahoma', serif",
  },
  IMPACT: {
    label: ["Impact Pub", "إعلاني عريض", "Ad Impact"],
    sample: "AA • أب",
    frStack: "'Oswald', 'Arial Narrow', Impact, sans-serif",
    arStack: "'Tajawal', 'Cairo', Arial, sans-serif",
  },
  GEOMETRIC: {
    label: ["Épurée Pro", "هندسي احترافي", "Clean Pro"],
    sample: "Aa • أب",
    frStack: "'Montserrat', 'Helvetica Neue', Arial, sans-serif",
    arStack: "'Tajawal', 'Segoe UI', Arial, sans-serif",
  },
};

const MOTIF_OPTIONS: { key: MotifKey; label: [string, string, string] }[] = [
  { key: "ORBS", label: ["Halos Lumineux", "هالات ضوئية", "Glow Orbs"] },
  { key: "FLIGHT", label: ["Avion & Trajectoire", "طائرة ومسار", "Plane & Path"] },
  { key: "ISLAMIC", label: ["Arche & Étoiles Omra", "قوس ونجوم عمرة", "Umrah Arch & Stars"] },
  { key: "WAVES", label: ["Vagues Horizon", "موجات الأفق", "Horizon Waves"] },
  { key: "DOTS", label: ["Trame Points", "نقاط هندسية", "Dot Grid"] },
  { key: "GOLD_FRAME", label: ["Cadre Or Luxe", "إطار ذهبي فاخر", "Luxury Gold Frame"] },
];

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function ticketPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  notchR: number
) {
  const midY = y + h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, midY - notchR);
  ctx.arc(x + w, midY, notchR, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, midY + notchR);
  ctx.arc(x, midY, notchR, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  zoomPct = 100
) {
  const zoom = Math.max(1, zoomPct / 100);
  const imgRatio = img.width / img.height;
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;

  if (imgRatio > canvasRatio) {
    drawW = h * imgRatio;
  } else {
    drawH = w / imgRatio;
  }

  drawW *= zoom;
  drawH *= zoom;
  const offsetX = (w - drawW) / 2;
  const offsetY = (h - drawH) / 2;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawCheckBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  bg: string,
  checkColor: string
) {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = checkColor;
  ctx.lineWidth = Math.max(2.5, radius * 0.24);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.42, cy + radius * 0.02);
  ctx.lineTo(cx - radius * 0.1, cy + radius * 0.34);
  ctx.lineTo(cx + radius * 0.46, cy - radius * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawPinDot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.2, r * 0.65, Math.PI, 0, false);
  ctx.lineTo(cx, cy + r * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.2, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar8(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPlaneSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angleRad: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(8, 5);
  ctx.lineTo(-4, 22);
  ctx.lineTo(-10, 22);
  ctx.lineTo(-3, 5);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-22, 11);
  ctx.lineTo(-26, 11);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-26, -11);
  ctx.lineTo(-22, -11);
  ctx.lineTo(-16, -4);
  ctx.lineTo(-3, -5);
  ctx.lineTo(-10, -22);
  ctx.lineTo(-4, -22);
  ctx.lineTo(8, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(" ");
        let truncated = rest;
        while (
          truncated.length > 3 &&
          ctx.measureText(`${truncated}…`).width > maxWidth
        ) {
          truncated = truncated.slice(0, -1);
        }
        lines.push(truncated === rest ? rest : `${truncated}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

function buildLocalFallbackCopy(params: {
  title: string;
  destination: string;
  price: number;
  oldPrice: number;
  showPrice: boolean;
  dates: string;
  badge: string;
  highlights: string[];
  agencyName: string;
  agencyPhone: string;
  agencyAddress: string;
  category: "OMRA" | "VOYAGE" | "VISA";
}): Record<CopyTab, string> {
  const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(Math.round(n));
  const priceVisible = params.showPrice && params.price > 0;
  const priceStr = priceVisible ? `${fmt(params.price)} DA` : "";
  const hasPromo = priceVisible && params.oldPrice > params.price;
  const bullets = params.highlights.filter(Boolean).map((b) => `✅ ${b}`).join("\n");
  const contact = [
    params.agencyPhone ? `📞 ${params.agencyPhone}` : "",
    params.agencyAddress ? `📍 ${params.agencyAddress}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    fr: `✨ ${params.badge || "OFFRE SPÉCIALE"} — ${params.title} ✨\n\n🌍 Destination : ${
      params.destination || params.title
    }${params.dates ? `\n📅 Dates : ${params.dates}` : ""}\n${
      priceVisible
        ? hasPromo
          ? `🔥 PROMO : ${priceStr} (au lieu de ${fmt(params.oldPrice)} DA) !`
          : `💰 À partir de : ${priceStr}`
        : `📩 Contactez-nous pour le prix et le programme complet !`
    }${bullets ? `\n\n${bullets}` : ""}\n\n⚡ Places limitées ! Réservez dès maintenant avec ${
      params.agencyName
    }.\n${contact}`,
    ar: `✨ ${params.title} ✨\n\n🌍 الوجهة : ${params.destination || params.title}${
      params.dates ? `\n📅 التواريخ : ${params.dates}` : ""
    }\n${
      priceVisible
        ? hasPromo
          ? `🔥 عرض خاص : ${priceStr} فقط (بدلاً من ${fmt(params.oldPrice)} د.ج)`
          : `💰 السعر ابتداءً من : ${priceStr}`
        : `📩 تواصل معنا للسعر وكافة التفاصيل !`
    }${bullets ? `\n\n${bullets}` : ""}\n\n⚡ الأماكن محدودة! احجز الآن مع وكالة ${
      params.agencyName
    }.\n${contact}`,
    darija: `🔥 هاو جا الجديد عند ${params.agencyName} ! 🔥\n\n✈️ ${params.title} — ${
      params.destination || ""
    }${params.dates ? `\n📅 وقتاش : ${params.dates}` : ""}\n${
      priceVisible
        ? hasPromo
          ? `💸 برومو قوية : غير بـ ${priceStr} في بلاصة ${fmt(params.oldPrice)} DA !`
          : `💸 السعر : غير بـ ${priceStr} برك !`
        : `💬 ابعتلنا ميساج ولا عيطلنا نعطوك السعر والتفاصيل !`
    }${bullets ? `\n\n${bullets}` : ""}\n\n⏳ البلايص راهم يطيرو، ريزيرفي اليوم 👇\n${contact}`,
    whatsapp: `Salam 👋\n*${params.agencyName}* vous propose :\n\n🌟 *${params.title}*\n📍 ${
      params.destination || ""
    }${params.dates ? `\n📅 ${params.dates}` : ""}\n${
      priceVisible
        ? `💰 *${priceStr}*${hasPromo ? ` _(au lieu de ${fmt(params.oldPrice)} DA)_` : ""}`
        : `💬 *Contactez-nous pour le prix*`
    }${bullets ? `\n\n${bullets}` : ""}\n\nAppelez-nous au *${
      params.agencyPhone || "notre agence"
    }* pour réserver !`,
  };
}

export function StudioPromoClient({
  agency,
  items,
}: {
  agency: {
    id: string;
    name: string;
    phone: string;
    address: string;
    socials?: AgencySocials;
    socialsLine?: string;
  };
  items: PromoItemOption[];
}) {
  const { dir, tr } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const firstItem = items[0];

  const [selectedItemId, setSelectedItemId] = useState(firstItem?.id || "");
  const [activePreset, setActivePreset] = useState<PresetKey | null>(null);
  const [category, setCategory] = useState<"OMRA" | "VOYAGE" | "VISA">(
    firstItem?.category || "VOYAGE"
  );
  const [format, setFormat] = useState<FlyerFormat>("SQUARE");
  const [flyerLang, setFlyerLang] = useState<FlyerLang>("fr");
  const [theme, setTheme] = useState<ThemeKey>(
    firstItem?.category === "OMRA" ? "OMRA" : "AZURE"
  );
  const [fontStyle, setFontStyle] = useState<FontStyleKey>("MODERN");
  const [titleScale, setTitleScale] = useState(100);
  const [priceCardStyle, setPriceCardStyle] = useState<PriceCardStyle>("TICKET");

  const [motifs, setMotifs] = useState<MotifKey[]>(
    firstItem?.category === "OMRA"
      ? ["ORBS", "ISLAMIC", "GOLD_FRAME"]
      : ["ORBS", "FLIGHT", "GOLD_FRAME"]
  );

  const [overlayStrength, setOverlayStrength] = useState(58);
  const [photoBlur, setPhotoBlur] = useState(0);
  const [photoZoom, setPhotoZoom] = useState(100);
  const [showQrCode, setShowQrCode] = useState(false);

  // Réseaux sociaux pré-remplis depuis Paramètres + cases à cocher
  const initFb = agency.socials?.facebookName || "";
  const initIg = agency.socials?.instagramName || "";
  const initTk = agency.socials?.tiktokName || "";

  const [fbName, setFbName] = useState(initFb);
  const [igName, setIgName] = useState(initIg);
  const [tkName, setTkName] = useState(initTk);

  const [showFb, setShowFb] = useState(Boolean(initFb));
  const [showIg, setShowIg] = useState(Boolean(initIg));
  const [showTk, setShowTk] = useState(Boolean(initTk));

  useEffect(() => {
    if (agency.socials) {
      if (agency.socials.facebookName) {
        setFbName(agency.socials.facebookName);
        setShowFb(true);
      }
      if (agency.socials.instagramName) {
        setIgName(agency.socials.instagramName);
        setShowIg(true);
      }
      if (agency.socials.tiktokName) {
        setTkName(agency.socials.tiktokName);
        setShowTk(true);
      }
    }
  }, [agency.socials]);

  const socialHandle =
    [
      showIg && igName.trim()
        ? `IG: ${igName.trim().startsWith("@") ? igName.trim() : `@${igName.trim()}`}`
        : "",
      showTk && tkName.trim()
        ? `TikTok: ${tkName.trim().startsWith("@") ? tkName.trim() : `@${tkName.trim()}`}`
        : "",
      showFb && fbName.trim() ? `FB: ${fbName.trim()}` : "",
    ]
      .filter(Boolean)
      .join("  •  ") ||
    (!agency.socials && agency.socialsLine ? agency.socialsLine : "");

  // Champs éditables du flyer
  const [badge, setBadge] = useState(
    firstItem?.category === "OMRA" ? "OMRA • PLACES LIMITÉES" : "OFFRE SPÉCIALE"
  );
  const [title, setTitle] = useState(firstItem?.title || "Séjour Istanbul 8 Jours");
  const [destination, setDestination] = useState(
    firstItem?.destination || "Istanbul, Turquie"
  );
  const [showPrice, setShowPrice] = useState(true);
  const [price, setPrice] = useState(firstItem?.price || 189000);
  const [oldPrice, setOldPrice] = useState(0);
  const [dates, setDates] = useState(firstItem?.dates || "Départs chaque semaine");
  const [h1, setH1] = useState(
    firstItem?.highlights?.[0] || "Billet d'avion Aller / Retour"
  );
  const [h2, setH2] = useState(
    firstItem?.highlights?.[1] || "Hôtel 4★ avec Petit-Déjeuner"
  );
  const [h3, setH3] = useState(
    firstItem?.highlights?.[2] || "Transferts & Excursions inclus"
  );
  const [ctaText, setCtaText] = useState("Réservez vite !");

  // Images chargées
  const [bgImageSrc, setBgImageSrc] = useState<string | null>(
    firstItem?.imageUrl || null
  );
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [corsFallbackNotice, setCorsFallbackNotice] = useState(false);

  const [logoSrc, setLogoSrc] = useState<string | null>(null);
  const [loadedLogo, setLoadedLogo] = useState<HTMLImageElement | null>(null);
  const [loadedQr, setLoadedQr] = useState<HTMLImageElement | null>(null);
  const [fontTick, setFontTick] = useState(0);

  // Textes Pub IA
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSource, setAiSource] = useState<"ai" | "template" | null>(null);
  const [copyTab, setCopyTab] = useState<CopyTab>("fr");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [generatedCopy, setGeneratedCopy] = useState<Record<CopyTab, string>>({
    fr: "",
    ar: "",
    darija: "",
    whatsapp: "",
  });

  useEffect(() => {
    const linkId = "safar-studio-google-fonts";
    if (!document.getElementById(linkId)) {
      const link = document.createElement("link");
      link.id = linkId;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Cairo:wght@700;900&family=Montserrat:wght@700;900&family=Oswald:wght@700&family=Playfair+Display:wght@700;900&family=Poppins:wght@700;900&family=Tajawal:wght@700;900&display=swap";
      document.head.appendChild(link);
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => setFontTick((v) => v + 1));
    }
  }, []);

  useEffect(() => {
    if (!bgImageSrc) {
      setLoadedImage(null);
      setCorsFallbackNotice(false);
      return;
    }

    let cancelled = false;
    const img = new Image();
    if (!bgImageSrc.startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      if (!cancelled) {
        setLoadedImage(img);
        setCorsFallbackNotice(false);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImage(null);
        setCorsFallbackNotice(!bgImageSrc.startsWith("data:"));
      }
    };
    img.src = bgImageSrc;

    return () => {
      cancelled = true;
    };
  }, [bgImageSrc]);

  useEffect(() => {
    if (!logoSrc) {
      setLoadedLogo(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setLoadedLogo(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedLogo(null);
    };
    img.src = logoSrc;
    return () => {
      cancelled = true;
    };
  }, [logoSrc]);

  useEffect(() => {
    if (!showQrCode || !agency.id) {
      setLoadedQr(null);
      return;
    }
    let cancelled = false;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://safar.pro";
    const storefrontUrl = `${origin}/agence/${agency.id}`;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) setLoadedQr(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedQr(null);
    };
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=${encodeURIComponent(
      storefrontUrl
    )}`;

    return () => {
      cancelled = true;
    };
  }, [showQrCode, agency.id]);

  const toggleMotif = (key: MotifKey) => {
    setMotifs((prev) =>
      prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]
    );
  };

  const applyQuickPreset = (preset: QuickPresetConfig, langOverride?: FlyerLang) => {
    const targetLang = langOverride || flyerLang;
    const content = preset[targetLang];

    setSelectedItemId("");
    setActivePreset(preset.key);
    setCategory(preset.category);
    setTheme(preset.theme);
    setFontStyle(preset.fontStyle);
    setMotifs([...preset.motifs]);
    setPriceCardStyle(preset.priceCardStyle);
    setShowPrice(preset.showPrice);
    setPrice(preset.price);
    setOldPrice(preset.oldPrice);
    setBadge(content.badge);
    setTitle(content.title);
    setDestination(content.destination);
    setDates(content.dates);
    setH1(content.h1);
    setH2(content.h2);
    setH3(content.h3);
    setCtaText(content.ctaText);
    setBgImageSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImportItem = (id: string) => {
    setSelectedItemId(id);
    setActivePreset(null);
    const found = items.find((item) => item.id === id);
    if (!found) return;

    setCategory(found.category);
    setTheme(found.category === "OMRA" ? "OMRA" : "AZURE");
    setMotifs(
      found.category === "OMRA"
        ? ["ORBS", "ISLAMIC", "GOLD_FRAME"]
        : ["ORBS", "FLIGHT", "GOLD_FRAME"]
    );
    setBadge(
      found.category === "OMRA"
        ? flyerLang === "ar"
          ? "عمرة مباركة • الأماكن محدودة"
          : "OMRA • PLACES LIMITÉES"
        : flyerLang === "ar"
        ? "عرض خاص • رحلة منظمة"
        : "OFFRE SPÉCIALE"
    );
    setTitle(found.title);
    setDestination(found.destination);
    setPrice(found.price);
    setShowPrice(found.price > 0);
    setOldPrice(0);
    setDates(found.dates);
    setH1(found.highlights[0] || "");
    setH2(found.highlights[1] || "");
    setH3(found.highlights[2] || "");
    setBgImageSrc(found.imageUrl || null);
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBgImageSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSwitchFlyerLang = (next: FlyerLang) => {
    setFlyerLang(next);

    if (activePreset) {
      const preset = QUICK_PRESETS.find((p) => p.key === activePreset);
      if (preset) {
        const prevContent = preset[flyerLang];
        const nextContent = preset[next];
        if (badge === prevContent.badge) setBadge(nextContent.badge);
        if (title === prevContent.title) setTitle(nextContent.title);
        if (destination === prevContent.destination)
          setDestination(nextContent.destination);
        if (dates === prevContent.dates) setDates(nextContent.dates);
        if (h1 === prevContent.h1) setH1(nextContent.h1);
        if (h2 === prevContent.h2) setH2(nextContent.h2);
        if (h3 === prevContent.h3) setH3(nextContent.h3);
        if (ctaText === prevContent.ctaText) setCtaText(nextContent.ctaText);
        return;
      }
    }

    if (next === "ar") {
      if (badge.includes("OFFRE") || badge.includes("OMRA")) {
        setBadge(
          category === "OMRA"
            ? "عمرة مباركة • الأماكن محدودة"
            : "عرض خاص • أماكن محدودة"
        );
      }
      if (ctaText.includes("Réservez")) {
        setCtaText("احجز الآن !");
      }
    } else {
      if (badge.includes("عرض") || badge.includes("عمرة")) {
        setBadge(category === "OMRA" ? "OMRA • PLACES LIMITÉES" : "OFFRE SPÉCIALE");
      }
      if (ctaText.includes("احجز")) {
        setCtaText("Réservez vite !");
      }
    }
  };

  // =========================================================================
  // MOTEUR DE RENDU FLYER HD
  // =========================================================================
  const renderFlyer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = format === "SQUARE" ? 1080 : 1920;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    const isStory = format === "STORY";
    const isAr = flyerLang === "ar";
    const th = THEMES[theme];
    const hasPhoto = Boolean(loadedImage);
    const effectiveLight = th.isLight && !hasPhoto;
    const isPriceDisplayed = showPrice && price > 0;

    const fontCfg = FONT_STYLES[fontStyle];
    const fontFamily = isAr ? fontCfg.arStack : fontCfg.frStack;
    const motifStroke = effectiveLight
      ? "rgba(15, 23, 42, 0.11)"
      : "rgba(255, 255, 255, 0.14)";
    const motifAccent = effectiveLight
      ? "rgba(2, 132, 199, 0.16)"
      : "rgba(253, 230, 138, 0.22)";

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. ARRIÈRE-PLAN
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, th.bgStart);
    bgGrad.addColorStop(0.55, th.bgMid);
    bgGrad.addColorStop(1, th.bgEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    if (loadedImage) {
      ctx.save();
      if (photoBlur > 0) {
        ctx.filter = `blur(${photoBlur}px)`;
      }
      drawCoverImage(ctx, loadedImage, W, H, photoZoom);
      ctx.restore();

      const alphaFactor = overlayStrength / 100;
      const overlay = ctx.createLinearGradient(0, 0, 0, H);
      overlay.addColorStop(0, `rgba(2, 6, 23, ${0.38 + alphaFactor * 0.34})`);
      overlay.addColorStop(0.4, `rgba(2, 6, 23, ${0.15 + alphaFactor * 0.3})`);
      overlay.addColorStop(0.74, `rgba(2, 6, 23, ${0.62 + alphaFactor * 0.26})`);
      overlay.addColorStop(1, `rgba(2, 6, 23, ${0.84 + alphaFactor * 0.14})`);
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. MOTIFS DÉCORATIFS
    if (motifs.includes("ORBS")) {
      const orb1 = ctx.createRadialGradient(
        W * 0.88,
        H * 0.14,
        20,
        W * 0.88,
        H * 0.14,
        520
      );
      orb1.addColorStop(
        0,
        effectiveLight ? "rgba(14, 165, 233, 0.18)" : "rgba(255, 255, 255, 0.22)"
      );
      orb1.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = orb1;
      ctx.fillRect(0, 0, W, H);

      const orb2 = ctx.createRadialGradient(
        W * 0.12,
        H * 0.78,
        20,
        W * 0.12,
        H * 0.78,
        560
      );
      orb2.addColorStop(
        0,
        effectiveLight ? "rgba(245, 158, 11, 0.18)" : "rgba(251, 191, 36, 0.22)"
      );
      orb2.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = orb2;
      ctx.fillRect(0, 0, W, H);
    }

    if (motifs.includes("DOTS")) {
      ctx.save();
      ctx.fillStyle = effectiveLight
        ? "rgba(15, 23, 42, 0.08)"
        : "rgba(255, 255, 255, 0.11)";
      const gap = 36;
      const startX = isAr ? 60 : W - 360;
      const startY = isStory ? 190 : 140;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          ctx.beginPath();
          ctx.arc(startX + c * gap, startY + r * gap, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    if (motifs.includes("WAVES")) {
      ctx.save();
      ctx.fillStyle = effectiveLight
        ? "rgba(2, 132, 199, 0.08)"
        : "rgba(255, 255, 255, 0.07)";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.62);
      ctx.bezierCurveTo(W * 0.28, H * 0.54, W * 0.68, H * 0.72, W, H * 0.6);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = motifAccent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.6);
      ctx.bezierCurveTo(W * 0.3, H * 0.52, W * 0.7, H * 0.7, W, H * 0.58);
      ctx.stroke();
      ctx.restore();
    }

    if (motifs.includes("FLIGHT")) {
      ctx.save();
      ctx.strokeStyle = motifStroke;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 14]);
      const pStartX = isAr ? W * 0.92 : W * 0.08;
      const pEndX = isAr ? W * 0.16 : W * 0.84;
      const pStartY = isStory ? 540 : 410;
      const pEndY = isStory ? 330 : 250;
      ctx.beginPath();
      ctx.moveTo(pStartX, pStartY);
      ctx.quadraticCurveTo(W * 0.5, pEndY - 120, pEndX, pEndY);
      ctx.stroke();
      ctx.setLineDash([]);

      drawPlaneSilhouette(
        ctx,
        pEndX,
        pEndY,
        1.45,
        isAr ? Math.PI + 0.25 : -0.25,
        th.accent
      );
      ctx.restore();
    }

    if (motifs.includes("ISLAMIC")) {
      ctx.save();
      ctx.strokeStyle = motifAccent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(90, H - 90);
      ctx.lineTo(90, isStory ? 440 : 300);
      ctx.quadraticCurveTo(90, 95, W / 2, 62);
      ctx.quadraticCurveTo(W - 90, 95, W - 90, isStory ? 440 : 300);
      ctx.lineTo(W - 90, H - 90);
      ctx.stroke();

      drawStar8(ctx, isAr ? 170 : W - 170, isStory ? 370 : 265, 36, 17, motifAccent);
      drawStar8(ctx, isAr ? 235 : W - 235, isStory ? 430 : 315, 18, 8, motifStroke);
      drawStar8(ctx, isAr ? W - 150 : 150, H - 360, 26, 12, motifStroke);
      ctx.restore();
    }

    if (motifs.includes("GOLD_FRAME")) {
      ctx.save();
      const frameGrad = ctx.createLinearGradient(0, 0, W, H);
      frameGrad.addColorStop(0, th.accent);
      frameGrad.addColorStop(0.5, "rgba(255,255,255,0.45)");
      frameGrad.addColorStop(1, th.accentEnd);
      ctx.strokeStyle = frameGrad;
      ctx.lineWidth = 3;
      roundRectPath(ctx, 28, 28, W - 56, H - 56, 44);
      ctx.stroke();

      ctx.strokeStyle = effectiveLight
        ? "rgba(15, 23, 42, 0.12)"
        : "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, 42, 42, W - 84, H - 84, 34);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = effectiveLight
        ? "rgba(15, 23, 42, 0.08)"
        : "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, 34, 34, W - 68, H - 68, 40);
      ctx.stroke();
    }

    const padX = 76;
    const contentW = W - padX * 2;
    const alignX = isAr ? W - padX : padX;

    // 3. ZONE BASSE
    const footerH = isStory ? 185 : 122;
    const footerY = H - footerH - 48;

    const ticketH = isStory
      ? isPriceDisplayed
        ? 265
        : 205
      : isPriceDisplayed
      ? 196
      : 150;
    const ticketY = footerY - ticketH - (isStory ? 34 : 22);

    // 4. EN-TÊTE
    const headerY = isStory ? 96 : 74;
    const agH = isStory ? 66 : 56;

    ctx.save();
    ctx.font = `900 ${isStory ? 28 : 23}px ${fontFamily}`;
    const agencyLabel = agency.name.toUpperCase();
    const logoExtra = loadedLogo ? agH + 8 : 0;
    const agW = Math.min(
      contentW * 0.57,
      ctx.measureText(agencyLabel).width + 54 + logoExtra
    );
    const agX = isAr ? W - padX - agW : padX;

    ctx.fillStyle = effectiveLight
      ? "rgba(15, 23, 42, 0.08)"
      : "rgba(255, 255, 255, 0.14)";
    roundRectPath(ctx, agX, headerY, agW, agH, 999);
    ctx.fill();
    ctx.strokeStyle = effectiveLight
      ? "rgba(15, 23, 42, 0.12)"
      : "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (loadedLogo) {
      const logoSize = agH - 12;
      const logoX = isAr ? agX + agW - logoSize - 6 : agX + 6;
      const logoY = headerY + 6;
      ctx.save();
      ctx.beginPath();
      ctx.arc(
        logoX + logoSize / 2,
        logoY + logoSize / 2,
        logoSize / 2,
        0,
        Math.PI * 2
      );
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(logoX, logoY, logoSize, logoSize);
      ctx.drawImage(loadedLogo, logoX, logoY, logoSize, logoSize);
      ctx.restore();
    }

    ctx.fillStyle = effectiveLight ? "#0f172a" : "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = isAr ? "rtl" : "ltr";
    const textBoxW = agW - logoExtra - 26;
    const textCenterX = loadedLogo
      ? isAr
        ? agX + (agW - logoExtra) / 2 + 4
        : agX + logoExtra + (agW - logoExtra) / 2 - 4
      : agX + agW / 2;
    ctx.fillText(agencyLabel, textCenterX, headerY + agH / 2 + 1, textBoxW);
    ctx.restore();

    const badgeClean = (badge || "OFFRE SPÉCIALE").trim().toUpperCase();
    ctx.save();
    ctx.font = `900 ${isStory ? 23 : 19}px ${fontFamily}`;
    const bW = Math.min(contentW * 0.41, ctx.measureText(badgeClean).width + 44);
    const bH = agH;
    const bX = isAr ? padX : W - padX - bW;

    const badgeGrad = ctx.createLinearGradient(bX, headerY, bX + bW, headerY + bH);
    badgeGrad.addColorStop(0, th.accent);
    badgeGrad.addColorStop(1, th.accentEnd);
    ctx.fillStyle = badgeGrad;
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    roundRectPath(ctx, bX, headerY, bW, bH, 999);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = th.badgeText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = isAr ? "rtl" : "ltr";
    ctx.fillText(badgeClean, bX + bW / 2, headerY + bH / 2 + 1, bW - 22);
    ctx.restore();

    // 5. TITRE + DESTINATION + DATES
    ctx.save();
    ctx.textAlign = isAr ? "right" : "left";
    ctx.textBaseline = "alphabetic";
    ctx.direction = isAr ? "rtl" : "ltr";

    const baseTitleSize = isStory ? 82 : 62;
    const titleFontSize = Math.round((baseTitleSize * titleScale) / 100);
    ctx.font = `900 ${titleFontSize}px ${fontFamily}`;
    ctx.fillStyle = effectiveLight ? th.titleColor : "#ffffff";
    if (!effectiveLight) {
      ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 4;
    }

    const titleLines = wrapTextLines(ctx, title || "Voyage Organisé", contentW, 2);
    let cursorY = isStory ? 310 : 230;
    const titleLineH = Math.round(titleFontSize * 1.18);

    for (const line of titleLines) {
      ctx.fillText(line, alignX, cursorY);
      cursorY += titleLineH;
    }
    ctx.restore();

    const accentBarW = 124;
    const accentGrad = ctx.createLinearGradient(
      isAr ? W - padX - accentBarW : padX,
      0,
      isAr ? W - padX : padX + accentBarW,
      0
    );
    accentGrad.addColorStop(0, th.accent);
    accentGrad.addColorStop(1, th.accentEnd);
    ctx.fillStyle = accentGrad;
    roundRectPath(
      ctx,
      isAr ? W - padX - accentBarW : padX,
      cursorY - Math.round(titleFontSize * 0.56),
      accentBarW,
      7,
      99
    );
    ctx.fill();

    let metaY = cursorY - 2;
    if (destination.trim()) {
      const destText = destination.trim();
      ctx.save();
      ctx.font = `800 ${isStory ? 34 : 26}px ${fontFamily}`;
      const iconX = isAr ? W - padX - 14 : padX + 14;
      drawPinDot(ctx, iconX, metaY - (isStory ? 11 : 9), isStory ? 15 : 12, th.accent);
      ctx.fillStyle = th.accent;
      ctx.textAlign = isAr ? "right" : "left";
      ctx.direction = isAr ? "rtl" : "ltr";
      ctx.fillText(
        destText,
        isAr ? W - padX - 38 : padX + 38,
        metaY,
        contentW - 44
      );
      ctx.restore();
      metaY += isStory ? 54 : 42;
    }

    if (dates.trim()) {
      ctx.save();
      ctx.font = `700 ${isStory ? 28 : 22}px ${fontFamily}`;
      ctx.fillStyle = effectiveLight ? th.subTextColor : "rgba(255,255,255,0.92)";
      ctx.textAlign = isAr ? "right" : "left";
      ctx.direction = isAr ? "rtl" : "ltr";
      const dateLabel = isAr ? `التاريخ : ${dates.trim()}` : `Dates : ${dates.trim()}`;
      ctx.fillText(dateLabel, alignX, metaY, contentW);
      ctx.restore();
      metaY += isStory ? 46 : 34;
    }

    // 6. POINTS FORTS
    const activeHighlights = [h1, h2, h3].map((x) => x.trim()).filter(Boolean);
    if (activeHighlights.length > 0) {
      const rowH = isStory ? 68 : 48;
      const boxPadY = isStory ? 28 : 20;
      const boxH = activeHighlights.length * rowH + boxPadY * 2;
      const availableTop = metaY + (isStory ? 32 : 12);
      const availableBottom = ticketY - (isStory ? 32 : 18);
      const boxY = Math.max(
        availableTop,
        Math.min(
          availableBottom - boxH,
          availableTop + (availableBottom - availableTop - boxH) / 2
        )
      );

      if (boxY + boxH <= ticketY - 8) {
        ctx.save();
        ctx.fillStyle = th.cardBg;
        roundRectPath(ctx, padX, boxY, contentW, boxH, 28);
        ctx.fill();
        ctx.strokeStyle = th.cardBorder;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.font = `700 ${isStory ? 30 : 23}px ${fontFamily}`;
        ctx.fillStyle = effectiveLight ? "#0f172a" : "#ffffff";
        ctx.textAlign = isAr ? "right" : "left";
        ctx.textBaseline = "middle";
        ctx.direction = isAr ? "rtl" : "ltr";

        activeHighlights.forEach((item, idx) => {
          const rowCenterY = boxY + boxPadY + rowH * idx + rowH / 2;
          const badgeR = isStory ? 16 : 13;
          const badgeCx = isAr ? W - padX - 36 : padX + 36;
          drawCheckBadge(ctx, badgeCx, rowCenterY, badgeR, th.accent, th.badgeText);
          ctx.fillText(
            item,
            isAr ? W - padX - 66 : padX + 66,
            rowCenterY + 1,
            contentW - 96
          );
        });
        ctx.restore();
      }
    }

    // 7. BLOC PRIX
    const notchR = isStory ? 20 : 16;
    const drawCardShape = () => {
      if (priceCardStyle === "TICKET") {
        ticketPath(ctx, padX, ticketY, contentW, ticketH, 32, notchR);
      } else {
        roundRectPath(ctx, padX, ticketY, contentW, ticketH, 32);
      }
    };

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.30)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;

    const ticketGrad = ctx.createLinearGradient(
      padX,
      ticketY,
      padX + contentW,
      ticketY + ticketH
    );
    ticketGrad.addColorStop(0, th.ticketBgStart);
    ticketGrad.addColorStop(1, th.ticketBgEnd);
    ctx.fillStyle = ticketGrad;
    drawCardShape();
    ctx.fill();
    ctx.restore();

    ctx.save();
    const borderGrad = ctx.createLinearGradient(padX, ticketY, padX + contentW, ticketY);
    borderGrad.addColorStop(0, th.accent);
    borderGrad.addColorStop(0.5, "#ffffff");
    borderGrad.addColorStop(1, th.accentEnd);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 3.5;
    drawCardShape();
    ctx.stroke();
    ctx.restore();

    const splitRatio = 0.64;
    const splitX = isAr
      ? padX + contentW * (1 - splitRatio)
      : padX + contentW * splitRatio;

    ctx.save();
    ctx.strokeStyle = effectiveLight
      ? "rgba(255, 255, 255, 0.22)"
      : "rgba(15, 23, 42, 0.14)";
    ctx.lineWidth = 2.5;
    if (priceCardStyle === "TICKET") ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(splitX, ticketY + 24);
    ctx.lineTo(splitX, ticketY + ticketH - 24);
    ctx.stroke();
    ctx.restore();

    const priceZonePad = 42;
    const priceAlignX = isAr ? padX + contentW - priceZonePad : padX + priceZonePad;
    const priceMaxW = contentW * splitRatio - priceZonePad * 1.6;
    const hasDiscount = isPriceDisplayed && oldPrice > price;
    const discountPct = hasDiscount
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 0;

    if (isPriceDisplayed) {
      ctx.save();
      ctx.textAlign = isAr ? "right" : "left";
      ctx.textBaseline = "alphabetic";
      ctx.direction = isAr ? "rtl" : "ltr";

      const labelY = ticketY + (isStory ? 62 : 48);
      ctx.font = `800 ${isStory ? 24 : 19}px ${fontFamily}`;
      ctx.fillStyle = th.ticketMuted;
      const fromTxt = isAr ? "السعر ابتداءً من" : "À PARTIR DE";
      ctx.fillText(fromTxt, priceAlignX, labelY);

      if (hasDiscount) {
        const fromW = ctx.measureText(fromTxt).width;
        const oldTxt = `${new Intl.NumberFormat("fr-DZ").format(oldPrice)} ${
          isAr ? "د.ج" : "DA"
        }`;
        ctx.font = `700 ${isStory ? 26 : 21}px ${fontFamily}`;
        ctx.fillStyle = "#ef4444";
        const oldX = isAr ? priceAlignX - fromW - 22 : priceAlignX + fromW + 22;
        ctx.fillText(oldTxt, oldX, labelY);
        const oldW = ctx.measureText(oldTxt).width;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const strikeStart = isAr ? oldX - oldW : oldX;
        ctx.moveTo(strikeStart, labelY - (isStory ? 8 : 6));
        ctx.lineTo(strikeStart + oldW, labelY - (isStory ? 8 : 6));
        ctx.stroke();
      }

      const priceCenterY = ticketY + (isStory ? 168 : 126);
      const numStr = new Intl.NumberFormat("fr-DZ").format(price);
      const unitStr = isAr ? "د.ج" : "DA";

      ctx.direction = "ltr";
      ctx.font = `900 ${isStory ? 82 : 66}px ${fontFamily}`;
      const numW = ctx.measureText(numStr).width;
      ctx.font = `900 ${isStory ? 34 : 28}px ${fontFamily}`;
      const unitW = ctx.measureText(unitStr).width;
      const totalPriceW = numW + 14 + unitW + 22;
      const scale = totalPriceW > priceMaxW ? priceMaxW / totalPriceW : 1;

      const startX = isAr ? priceAlignX - totalPriceW * scale : priceAlignX;

      ctx.save();
      ctx.translate(startX, priceCenterY);
      ctx.scale(scale, scale);

      ctx.textAlign = "left";
      ctx.fillStyle = th.ticketText;
      ctx.font = `900 ${isStory ? 82 : 66}px ${fontFamily}`;
      ctx.fillText(numStr, 0, 0);

      const unitBgH = isStory ? 44 : 36;
      const unitBgW = unitW + 22;
      const uGrad = ctx.createLinearGradient(
        numW + 12,
        -unitBgH,
        numW + 12 + unitBgW,
        0
      );
      uGrad.addColorStop(0, th.accent);
      uGrad.addColorStop(1, th.accentEnd);
      ctx.fillStyle = uGrad;
      roundRectPath(ctx, numW + 12, -unitBgH + 2, unitBgW, unitBgH, 10);
      ctx.fill();

      ctx.fillStyle = th.badgeText;
      ctx.font = `900 ${isStory ? 28 : 23}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(unitStr, numW + 12 + unitBgW / 2, -unitBgH / 2 + 3);
      ctx.restore();

      ctx.textAlign = isAr ? "right" : "left";
      ctx.direction = isAr ? "rtl" : "ltr";
      ctx.font = `700 ${isStory ? 22 : 18}px ${fontFamily}`;
      ctx.fillStyle = th.ticketMuted;
      ctx.fillText(
        isAr
          ? "شامل الخدمات المذكورة أعلاه • أماكن محدودة"
          : "Par personne • Places limitées",
        priceAlignX,
        ticketY + ticketH - (isStory ? 34 : 24),
        priceMaxW
      );
      ctx.restore();
    } else {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = isAr ? "rtl" : "ltr";
      ctx.fillStyle = th.ticketText;

      const hiddenFontSize = isStory ? 42 : 34;
      ctx.font = `900 ${hiddenFontSize}px ${fontFamily}`;
      const hiddenTxt = isAr
        ? "تواصل معنا للسعر"
        : "Contactez-nous pour le prix";
      const hiddenCenterX = isAr
        ? splitX + (padX + contentW - splitX) / 2
        : padX + (splitX - padX) / 2;

      const wrapped = wrapTextLines(ctx, hiddenTxt, priceMaxW + 24, 2);
      const lh = Math.round(hiddenFontSize * 1.24);
      const startY =
        ticketY + ticketH / 2 - ((wrapped.length - 1) * lh) / 2 + 2;

      wrapped.forEach((line, idx) => {
        ctx.fillText(line, hiddenCenterX, startY + idx * lh, priceMaxW + 28);
      });
      ctx.restore();
    }

    // ZONE ACTION DU BLOC PRIX
    const sideZoneX = isAr ? padX + 24 : splitX + 24;
    const sideZoneW = contentW * (1 - splitRatio) - 48;
    const sideCenterX = sideZoneX + sideZoneW / 2;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = isAr ? "rtl" : "ltr";

    if (isPriceDisplayed) {
      if (hasDiscount && discountPct > 0) {
        const discW = Math.min(sideZoneW, 150);
        const discH = isStory ? 48 : 38;
        const discY = ticketY + (isStory ? 44 : 30);

        ctx.fillStyle = "#e11d48";
        roundRectPath(ctx, sideCenterX - discW / 2, discY, discW, discH, 999);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${isStory ? 26 : 21}px ${fontFamily}`;
        ctx.direction = "ltr";
        ctx.fillText(`-${discountPct}%`, sideCenterX, discY + discH / 2 + 1);
        ctx.direction = isAr ? "rtl" : "ltr";
      } else {
        ctx.fillStyle = th.ticketMuted;
        ctx.font = `900 ${isStory ? 22 : 17}px ${fontFamily}`;
        ctx.fillText(
          isAr ? "حجز فوري" : "RÉSERVATION",
          sideCenterX,
          ticketY + (isStory ? 66 : 48)
        );
      }
    }

    const ctaBtnH = isStory ? 76 : 62;
    const ctaBtnY = isPriceDisplayed
      ? ticketY + ticketH - ctaBtnH - (isStory ? 46 : 32)
      : ticketY + (ticketH - ctaBtnH) / 2;

    const ctaGrad = ctx.createLinearGradient(
      sideZoneX,
      ctaBtnY,
      sideZoneX + sideZoneW,
      ctaBtnY + ctaBtnH
    );
    ctaGrad.addColorStop(0, th.accent);
    ctaGrad.addColorStop(1, th.accentEnd);
    ctx.fillStyle = ctaGrad;
    ctx.shadowColor = "rgba(0,0,0,0.16)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    roundRectPath(ctx, sideZoneX, ctaBtnY, sideZoneW, ctaBtnH, 18);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = th.badgeText;
    ctx.font = `900 ${isStory ? 25 : 20}px ${fontFamily}`;
    ctx.fillText(
      ctaText.trim() || (isAr ? "احجز الآن !" : "Réservez vite !"),
      sideCenterX,
      ctaBtnY + ctaBtnH / 2 + 1,
      sideZoneW - 22
    );
    ctx.restore();

    // 8. BANDEAU CONTACT + QR + RÉSEAUX SOCIAUX
    ctx.save();
    ctx.fillStyle = th.footerBg;
    roundRectPath(ctx, padX, footerY, contentW, footerH, 26);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const hasQr = showQrCode && Boolean(loadedQr);
    const qrSize = isStory ? 132 : 90;
    const qrPad = (footerH - qrSize) / 2;
    const qrX = isAr ? padX + qrPad + 6 : padX + contentW - qrSize - qrPad - 6;

    if (hasQr && loadedQr) {
      ctx.fillStyle = "#ffffff";
      roundRectPath(ctx, qrX, footerY + qrPad, qrSize, qrSize, 14);
      ctx.fill();
      ctx.drawImage(
        loadedQr,
        qrX + 6,
        footerY + qrPad + 6,
        qrSize - 12,
        qrSize - 12
      );
    }

    const footerTextCenterX = hasQr
      ? isAr
        ? padX + qrSize + qrPad + (contentW - qrSize - qrPad) / 2
        : padX + (contentW - qrSize - qrPad) / 2
      : W / 2;
    const footerTextMaxW = hasQr ? contentW - qrSize - 80 : contentW - 48;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.direction = "ltr";
    ctx.fillStyle = effectiveLight ? "#fbbf24" : th.accent;
    ctx.font = `900 ${isStory ? 44 : 33}px ${fontFamily}`;
    ctx.fillText(
      agency.phone ? `TEL : ${agency.phone}` : agency.name.toUpperCase(),
      footerTextCenterX,
      footerY + footerH * (socialHandle.trim() ? 0.28 : 0.37),
      footerTextMaxW
    );

    ctx.direction = isAr ? "rtl" : "ltr";
    ctx.fillStyle = th.footerText;
    ctx.font = `700 ${isStory ? 23 : 18}px ${fontFamily}`;
    const footerSub = [agency.name, agency.address].filter(Boolean).join("  •  ");
    ctx.fillText(
      footerSub,
      footerTextCenterX,
      footerY + footerH * (socialHandle.trim() ? 0.58 : 0.72),
      footerTextMaxW
    );

    if (socialHandle.trim()) {
      ctx.direction = "ltr";
      ctx.fillStyle = effectiveLight ? "#38bdf8" : "#fde68a";
      ctx.font = `800 ${isStory ? 22 : 18}px ${fontFamily}`;
      ctx.fillText(
        socialHandle.trim(),
        footerTextCenterX,
        footerY + footerH * 0.85,
        footerTextMaxW
      );
    }
    ctx.restore();

    ctx.restore();
  }, [
    format,
    flyerLang,
    theme,
    fontStyle,
    titleScale,
    priceCardStyle,
    motifs,
    overlayStrength,
    photoBlur,
    photoZoom,
    showQrCode,
    socialHandle,
    loadedImage,
    loadedLogo,
    loadedQr,
    fontTick,
    agency.name,
    agency.phone,
    agency.address,
    badge,
    title,
    destination,
    dates,
    h1,
    h2,
    h3,
    showPrice,
    price,
    oldPrice,
    ctaText,
  ]);

  useEffect(() => {
    renderFlyer();
  }, [renderFlyer]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      const slug = (title || "flyer-safar")
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, "-")
        .slice(0, 40);
      link.download = `flyer-${slug}-${format.toLowerCase()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      alert(
        tr(
          "L'image distante bloque le téléchargement. Importe une photo depuis ton appareil pour télécharger le PNG.",
          "الصورة الخارجية تمنع التحميل. يرجى رفع صورة من جهازك لتحميل الملف بصيغة PNG.",
          "The remote image blocks export. Please upload a photo from your device to download the PNG."
        )
      );
    }
  };

  const handleGenerateAiCopy = async () => {
    setAiLoading(true);
    const effectivePrice = showPrice ? price : 0;
    const effectiveOldPrice = showPrice ? oldPrice : 0;
    const payload = {
      title,
      destination,
      price: effectivePrice,
      oldPrice: effectiveOldPrice,
      dates,
      badge,
      highlights: [h1, h2, h3].filter(Boolean),
      agencyName: agency.name,
      agencyPhone: agency.phone,
      agencyAddress: agency.address,
      category,
    };

    try {
      const res = await fetch("/api/ai/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.fr || data?.ar || data?.darija || data?.whatsapp) {
          setGeneratedCopy({
            fr: data.fr || "",
            ar: data.ar || "",
            darija: data.darija || "",
            whatsapp: data.whatsapp || "",
          });
          setAiSource(data.source === "ai" ? "ai" : "template");
          return;
        }
      }

      setGeneratedCopy(buildLocalFallbackCopy({ ...payload, showPrice }));
      setAiSource("template");
    } catch {
      setGeneratedCopy(buildLocalFallbackCopy({ ...payload, showPrice }));
      setAiSource("template");
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyText = async (key: CopyTab) => {
    const txt = generatedCopy[key];
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20 font-sans">
      {/* HEADER */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-[2.5rem] p-7 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/25 flex-shrink-0">
            <Megaphone className="w-8 h-8" />
          </div>
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
              {tr(
                "Studio Créatif Pro • PNG HD + IA",
                "ستوديو التصميم الاحترافي • PNG HD + ذكاء اصطناعي",
                "Pro Creative Studio • HD PNG + AI"
              )}
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {tr(
                "Studio Promo : Flyers & Textes Pub IA",
                "ستوديو الإعلانات : تصاميم ومنشورات ذكية",
                "Promo Studio: Flyers & AI Ad Copy"
              )}
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              {tr(
                "Modèles rapides (Visa, Billetterie, Promo Flash, Omra), polices, 10 thèmes, motifs, logo agence et textes IA en 1 clic.",
                "قوالب جاهزة (تأشيرات، تذاكر، عروض، عمرة)، خطوط، 10 خلفيات، زخارف، شعار الوكالة ونصوص إعلانية بنقرة واحدة.",
                "Quick templates (Visa, Flights, Flash Deal, Umrah), fonts, 10 themes, patterns, agency logo, and 1-click AI copy."
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleGenerateAiCopy}
            className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            {aiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            <span>
              {aiLoading
                ? tr("Rédaction IA...", "جاري الكتابة...", "Generating...")
                : tr("Générer Textes Pub IA", "توليد نصوص إعلانية", "Generate AI Copy")}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>
              {tr("Télécharger Flyer PNG", "تحميل التصميم PNG", "Download Flyer PNG")}
            </span>
          </button>
        </div>
      </div>

      {/* CORPS PRINCIPAL */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
        {/* COLONNE GAUCHE : STUDIO D'ÉDITION COMPLET */}
        <div className="xl:col-span-6 space-y-6">
          {/* 1. MODÈLES RAPIDES + SOURCE + FORMAT + THÈMES */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />{" "}
              {tr(
                "1. Modèles Rapides, Format & Thème",
                "1. القوالب الجاهزة، المقاس والخلفية",
                "1. Quick Templates, Format & Theme"
              )}
            </h2>

            <div>
              <label className="text-xs font-black uppercase text-slate-500 block mb-2">
                {tr(
                  "Modèles Prêts à l'Emploi (1 clic)",
                  "قوالب جاهزة بنقرة واحدة",
                  "1-Click Ready Templates"
                )}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QUICK_PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  const active = activePreset === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => applyQuickPreset(preset)}
                      className={`p-3 rounded-2xl border-2 text-start transition-all flex flex-col gap-1 ${
                        active
                          ? preset.activeCls
                          : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-amber-400"
                      }`}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs font-black leading-tight truncate">
                        {tr(preset.label[0], preset.label[1], preset.label[2])}
                      </span>
                      <span className="text-[10px] font-bold opacity-70 truncate">
                        {tr(preset.sub[0], preset.sub[1], preset.sub[2])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-black uppercase text-slate-500">
                {tr(
                  "Ou importer depuis tes Offres / Omra",
                  "أو الاستيراد من رحلاتك / برامج العمرة",
                  "Or import from your Trips / Umrah"
                )}
              </label>
              <select
                value={selectedItemId}
                onChange={(e) => handleImportItem(e.target.value)}
                className="w-full mt-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-amber-400"
              >
                <option value="">
                  {tr(
                    "Choisir une offre / programme existant...",
                    "اختر عرضاً أو برنامج عمرة...",
                    "Choose an existing trip or Umrah..."
                  )}
                </option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    [{item.category}] {item.title} —{" "}
                    {new Intl.NumberFormat("fr-DZ").format(item.price)} DA
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500 block mb-1.5">
                  {tr("Format Image", "مقاس الصورة", "Image Format")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormat("SQUARE")}
                    className={`p-2.5 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                      format === "SQUARE"
                        ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <Square className="w-4 h-4" />{" "}
                    {tr("Post 1:1", "منشور 1:1", "Post 1:1")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat("STORY")}
                    className={`p-2.5 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                      format === "STORY"
                        ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />{" "}
                    {tr("Story 9:16", "ستوري 9:16", "Story 9:16")}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500 flex items-center gap-1 mb-1.5">
                  <Languages className="w-3.5 h-3.5" />{" "}
                  {tr("Langue du Flyer", "لغة التصميم", "Flyer Language")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchFlyerLang("fr")}
                    className={`p-2.5 rounded-xl border-2 text-xs font-black transition-all ${
                      flyerLang === "fr"
                        ? "border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Français
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchFlyerLang("ar")}
                    className={`p-2.5 rounded-xl border-2 text-xs font-black transition-all ${
                      flyerLang === "ar"
                        ? "border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    العربية (RTL)
                  </button>
                </div>
              </div>
            </div>

            {/* 10 ARRIÈRE-PLANS / THÈMES */}
            <div>
              <label className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5 mb-2">
                <Palette className="w-3.5 h-3.5" />{" "}
                {tr(
                  "Arrière-Plans & Ambiances (10 thèmes)",
                  "الخلفيات والألوان (10 تصاميم)",
                  "Backgrounds & Themes (10 styles)"
                )}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(Object.keys(THEMES) as ThemeKey[]).map((key) => {
                  const t = THEMES[key];
                  const active = theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTheme(key)}
                      className={`p-2 rounded-2xl border-2 text-center space-y-1.5 transition-all ${
                        active
                          ? "border-amber-500 bg-amber-50/50 dark:bg-amber-500/10"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div
                        className={`h-6 w-full rounded-lg bg-gradient-to-r ${t.swatch} border border-black/10`}
                      />
                      <span className="text-[10px] font-black text-slate-700 dark:text-slate-200 block truncate">
                        {tr(t.label[0], t.label[1], t.label[2])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PHOTO DE FOND + LOGO AGENCE */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-600 dark:text-slate-300 flex items-center gap-1.5 truncate">
                    <ImageIcon className="w-4 h-4 text-sky-500 flex-shrink-0" />{" "}
                    {tr("Photo fond", "صورة الخلفية", "Bg photo")}
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-black inline-flex items-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" />{" "}
                      {tr("Importer", "رفع", "Upload")}
                    </button>
                    {bgImageSrc && (
                      <button
                        type="button"
                        onClick={() => {
                          setBgImageSrc(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-600 dark:text-slate-300 flex items-center gap-1.5 truncate">
                    <Stamp className="w-4 h-4 text-amber-500 flex-shrink-0" />{" "}
                    {tr("Logo agence", "شعار الوكالة", "Agency logo")}
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadLogo}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-black inline-flex items-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" />{" "}
                      {tr("Logo", "شعار", "Logo")}
                    </button>
                    {logoSrc && (
                      <button
                        type="button"
                        onClick={() => {
                          setLogoSrc(null);
                          if (logoInputRef.current) logoInputRef.current.value = "";
                        }}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {loadedImage && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                    <span className="w-24">
                      {tr("Voile sombre :", "تعتيم الخلفية :", "Dark overlay:")}
                    </span>
                    <input
                      type="range"
                      min={15}
                      max={95}
                      value={overlayStrength}
                      onChange={(e) => setOverlayStrength(Number(e.target.value))}
                      className="flex-1 accent-amber-500 cursor-pointer"
                    />
                    <span className="w-9 text-end font-black">
                      {overlayStrength}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                    <span className="w-24">
                      {tr("Flou photo :", "تمويه الصورة :", "Photo blur:")}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      value={photoBlur}
                      onChange={(e) => setPhotoBlur(Number(e.target.value))}
                      className="flex-1 accent-sky-500 cursor-pointer"
                    />
                    <span className="w-9 text-end font-black">{photoBlur}px</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                    <span className="w-24">
                      {tr("Zoom photo :", "تكبير الصورة :", "Photo zoom:")}
                    </span>
                    <input
                      type="range"
                      min={100}
                      max={140}
                      value={photoZoom}
                      onChange={(e) => setPhotoZoom(Number(e.target.value))}
                      className="flex-1 accent-emerald-500 cursor-pointer"
                    />
                    <span className="w-9 text-end font-black">{photoZoom}%</span>
                  </div>
                </div>
              )}

              {corsFallbackNotice && (
                <p className="text-[11px] font-bold text-amber-600">
                  {tr(
                    "La photo distante de cette offre est protégée par son serveur : importe une photo depuis ton appareil pour l'afficher sur le flyer.",
                    "صورة هذا العرض محمية من الخادم الخارجي: ارفع صورة من جهازك لعرضها على التصميم.",
                    "The remote image is protected by its host: upload a photo from your device to show it on the flyer."
                  )}
                </p>
              )}
            </div>
          </div>

          {/* 2. TYPOGRAPHIE, MOTIFS & OPTIONS DESIGN */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Type className="w-5 h-5 text-sky-500" />{" "}
              {tr(
                "2. Police d'Écriture, Motifs & Style",
                "2. نوع الخط، الزخارف والتنسيق",
                "2. Typography, Patterns & Style"
              )}
            </h2>

            <div>
              <label className="text-xs font-black uppercase text-slate-500 block mb-2">
                {tr(
                  "Type de Police (FR & AR)",
                  "نوع الخط (فرنسي وعربي)",
                  "Font Style (FR & AR)"
                )}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(FONT_STYLES) as FontStyleKey[]).map((key) => {
                  const f = FONT_STYLES[key];
                  const active = fontStyle === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFontStyle(key)}
                      className={`p-2.5 rounded-2xl border-2 text-center transition-all ${
                        active
                          ? "border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300"
                          : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                      }`}
                    >
                      <span className="block text-sm font-black">{f.sample}</span>
                      <span className="block text-[11px] font-bold mt-0.5">
                        {tr(f.label[0], f.label[1], f.label[2])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
              <span className="whitespace-nowrap">
                {tr("Taille du titre :", "حجم العنوان :", "Title size:")}
              </span>
              <input
                type="range"
                min={75}
                max={125}
                value={titleScale}
                onChange={(e) => setTitleScale(Number(e.target.value))}
                className="flex-1 accent-sky-500 cursor-pointer"
              />
              <span className="w-10 text-end font-black">{titleScale}%</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5">
                  <Shapes className="w-3.5 h-3.5" />{" "}
                  {tr(
                    "Motifs Décoratifs (cliquer pour activer/retirer)",
                    "الزخارف التزيينية (اضغط للتفعيل أو الإزالة)",
                    "Decorative Patterns (click to toggle)"
                  )}
                </label>
                {motifs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMotifs([])}
                    className="text-[11px] font-bold text-rose-500 hover:underline"
                  >
                    {tr("Tout retirer", "إزالة الكل", "Clear all")}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {MOTIF_OPTIONS.map((m) => {
                  const active = motifs.includes(m.key);
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => toggleMotif(m.key)}
                      className={`px-3 py-2 rounded-xl border text-xs font-black transition-all ${
                        active
                          ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300"
                          : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {tr(m.label[0], m.label[1], m.label[2])}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="text-xs font-black uppercase text-slate-500 block mb-1.5">
                  {tr("Style Bloc Prix", "شكل بطاقة السعر", "Price Card Style")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPriceCardStyle("TICKET")}
                    className={`p-2 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                      priceCardStyle === "TICKET"
                        ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-500"
                    }`}
                  >
                    <Ticket className="w-3.5 h-3.5" />{" "}
                    {tr("Ticket VIP", "تذكرة VIP", "VIP Ticket")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceCardStyle("MODERN")}
                    className={`p-2 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                      priceCardStyle === "MODERN"
                        ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-500"
                    }`}
                  >
                    <RectangleHorizontal className="w-3.5 h-3.5" />{" "}
                    {tr("Moderne", "عصري", "Modern")}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500 block mb-1.5">
                  {tr("QR Code Site Vitrine", "رمز QR لموقع الوكالة", "Storefront QR Code")}
                </label>
                <button
                  type="button"
                  onClick={() => setShowQrCode((v) => !v)}
                  className={`w-full p-2 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-2 transition-all ${
                    showQrCode
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "border-slate-200 dark:border-slate-800 text-slate-500"
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>
                    {showQrCode
                      ? tr("QR Vitrine Activé", "رمز QR مفعّل", "Storefront QR Active")
                      : tr("Ajouter QR Vitrine", "إضافة رمز QR", "Add Storefront QR")}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. CONTENU TEXTUEL DU FLYER */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {tr(
                  "3. Textes & Tarif sur l'Affiche",
                  "3. النصوص والسعر على التصميم",
                  "3. Flyer Texts & Pricing"
                )}
              </h2>

              <button
                type="button"
                onClick={() => setShowPrice((prev) => !prev)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 border transition-all ${
                  showPrice
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-500/40 dark:text-emerald-300"
                    : "bg-slate-100 border-slate-300 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
                }`}
              >
                {showPrice ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />{" "}
                    {tr("Prix affiché", "السعر ظاهر", "Price shown")}
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />{" "}
                    {tr("Prix masqué (Sur demande)", "السعر مخفي (عند الطلب)", "Price hidden (On request)")}
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Badge / Étiquette", "الشريط العلوي", "Badge / Tag")}
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Bouton Action", "زر الحجز", "Action Button")}
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  placeholder={tr("Ex: Réservez vite !", "مثال: احجز الآن!", "e.g. Book now!")}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              {showPrice && (
                <>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      {tr("Prix Promo / Actuel (DA)", "السعر الحالي (دج)", "Current Price (DA)")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={price}
                      onChange={(e) =>
                        setPrice(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-sm font-black text-slate-900 dark:text-amber-300 outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      {tr("Ancien Prix Barré (Optionnel)", "السعر القديم المشطوب (اختياري)", "Old Strikethrough Price (Optional)")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={oldPrice || ""}
                      placeholder={tr("Ex: 215000 (affiche -12%)", "مثال: 215000 (يظهر -12%)", "e.g. 215000 (shows -12%)")}
                      onChange={(e) =>
                        setOldPrice(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-rose-400"
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Titre Principal", "العنوان الرئيسي", "Main Title")}
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Destination", "الوجهة", "Destination")}
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Dates / Départ", "التواريخ / الانطلاق", "Dates / Departure")}
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={dates}
                  onChange={(e) => setDates(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="sm:col-span-2 space-y-2.5">
                <label className="text-xs font-black uppercase text-slate-500 block">
                  {tr(
                    "3 Points Forts (Inclus dans le séjour)",
                    "3 مميزات رئيسية (مشمولة في العرض)",
                    "3 Key Highlights (Included)"
                  )}
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={h1}
                  onChange={(e) => setH1(e.target.value)}
                  placeholder={tr("Point fort 1", "الميزة 1", "Highlight 1")}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={h2}
                  onChange={(e) => setH2(e.target.value)}
                  placeholder={tr("Point fort 2", "الميزة 2", "Highlight 2")}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={h3}
                  onChange={(e) => setH3(e.target.value)}
                  placeholder={tr("Point fort 3", "الميزة 3", "Highlight 3")}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
              </div>

              {/* RÉSEAUX SOCIAUX PRÉ-REMPLIS + CASES À COCHER */}
              <div className="sm:col-span-2 space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr(
                      "Réseaux Sociaux sur le Flyer (cocher pour afficher)",
                      "حسابات التواصل على التصميم (حدد لإظهارها)",
                      "Social Handles on Flyer (check to show)"
                    )}
                  </label>
                  <Link
                    href="/dashboard/parametres"
                    className="text-[11px] font-bold text-sky-600 hover:underline"
                  >
                    {tr("Modifier dans Paramètres", "تعديل في الإعدادات", "Edit in Settings")}
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div
                    className={`p-3 rounded-2xl border-2 space-y-2 transition-all ${
                      showFb
                        ? "border-blue-500 bg-blue-50/60 dark:bg-blue-500/10"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 opacity-75"
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-black text-slate-800 dark:text-white">
                      <input
                        type="checkbox"
                        checked={showFb}
                        onChange={(e) => setShowFb(e.target.checked)}
                        className="w-4 h-4 accent-blue-600 rounded"
                      />
                      <span>Facebook</span>
                    </label>
                    <input
                      type="text"
                      value={fbName}
                      onChange={(e) => {
                        setFbName(e.target.value);
                        if (e.target.value.trim()) setShowFb(true);
                      }}
                      placeholder={tr("Nom page FB", "اسم صفحة فيسبوك", "FB Page name")}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-blue-500"
                    />
                  </div>

                  <div
                    className={`p-3 rounded-2xl border-2 space-y-2 transition-all ${
                      showIg
                        ? "border-pink-500 bg-pink-50/60 dark:bg-pink-500/10"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 opacity-75"
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-black text-slate-800 dark:text-white">
                      <input
                        type="checkbox"
                        checked={showIg}
                        onChange={(e) => setShowIg(e.target.checked)}
                        className="w-4 h-4 accent-pink-600 rounded"
                      />
                      <span>Instagram</span>
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={igName}
                      onChange={(e) => {
                        setIgName(e.target.value);
                        if (e.target.value.trim()) setShowIg(true);
                      }}
                      placeholder="@instagram"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-pink-500"
                    />
                  </div>

                  <div
                    className={`p-3 rounded-2xl border-2 space-y-2 transition-all ${
                      showTk
                        ? "border-slate-900 dark:border-amber-400 bg-slate-100 dark:bg-slate-800/70"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 opacity-75"
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-black text-slate-800 dark:text-white">
                      <input
                        type="checkbox"
                        checked={showTk}
                        onChange={(e) => setShowTk(e.target.checked)}
                        className="w-4 h-4 accent-slate-900 dark:accent-amber-400 rounded"
                      />
                      <span>TikTok</span>
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={tkName}
                      onChange={(e) => {
                        setTkName(e.target.value);
                        if (e.target.value.trim()) setShowTk(true);
                      }}
                      placeholder="@tiktok"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* COLONNE DROITE : APERÇU CANVAS HD + TEXTES PUB IA */}
        <div className="xl:col-span-6 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {tr("Aperçu HD", "معاينة عالية الدقة", "HD Preview")} (
                {format === "SQUARE" ? "1080×1080" : "1080×1920"})
              </h2>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xs inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <Download className="w-4 h-4" />{" "}
                {tr("Télécharger PNG", "تحميل PNG", "Download PNG")}
              </button>
            </div>

            <div className="bg-slate-100 dark:bg-slate-950 rounded-2xl p-4 flex items-center justify-center border border-slate-200/80 dark:border-slate-800">
              <canvas
                ref={canvasRef}
                className={`rounded-2xl shadow-2xl border border-black/10 ${
                  format === "SQUARE"
                    ? "w-full max-w-[440px] aspect-square"
                    : "w-full max-w-[300px] aspect-[9/16]"
                }`}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-indigo-500" />{" "}
                  {tr("Textes Publicitaires IA", "نصوص إعلانية بالذكاء الاصطناعي", "AI Ad Copy")}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {tr(
                    "Prêts à coller sur Facebook, Instagram, TikTok et WhatsApp.",
                    "جاهزة للنسخ والنشر على فيسبوك، إنستغرام، تيك توك وواتساب.",
                    "Ready to paste on Facebook, Instagram, TikTok, and WhatsApp."
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleGenerateAiCopy}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-black text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {generatedCopy.fr
                    ? tr("Régénérer", "إعادة التوليد", "Regenerate")
                    : tr("Générer 4 Textes", "توليد 4 نصوص", "Generate 4 Copies")}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "fr", label: "Français" },
                  { id: "ar", label: "العربية" },
                  { id: "darija", label: "Darija DZ" },
                  { id: "whatsapp", label: "WhatsApp" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCopyTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                    copyTab === tab.id
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {generatedCopy[copyTab] ? (
              <div className="space-y-3">
                <textarea
                  rows={8}
                  dir={copyTab === "ar" || copyTab === "darija" ? "rtl" : "ltr"}
                  value={generatedCopy[copyTab]}
                  onChange={(e) =>
                    setGeneratedCopy((prev) => ({
                      ...prev,
                      [copyTab]: e.target.value,
                    }))
                  }
                  className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-400">
                    {aiSource === "ai"
                      ? tr("✨ Généré par Safar AI (Groq)", "✨ مُولّد بواسطة ذكاء سفر (Groq)", "✨ Generated by Safar AI (Groq)")
                      : tr("✨ Modèle marketing prêt à l'emploi", "✨ قالب تسويقي جاهز للنشر", "✨ Ready-to-use marketing template")}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(copyTab)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs inline-flex items-center gap-1.5 transition-colors"
                  >
                    {copiedKey === copyTab ? (
                      <>
                        <Check className="w-4 h-4" />{" "}
                        {tr("Copié !", "تم النسخ!", "Copied!")}
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />{" "}
                        {tr("Copier ce texte", "نسخ هذا النص", "Copy text")}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-indigo-400 mx-auto" />
                <p className="text-xs font-bold text-slate-500">
                  {tr(
                    "Clique sur « Générer 4 Textes » pour créer instantanément tes publications en Français, Arabe, Darija algérienne et WhatsApp.",
                    "اضغط على « توليد 4 نصوص » لإنشاء منشورات جاهزة بالفرنسية، العربية، الدارجة الجزائرية وواتساب فوراً.",
                    "Click 'Generate 4 Copies' to instantly create posts in French, Arabic, Algerian Darija, and WhatsApp."
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}