"use client";

import { useState, useRef, useEffect, useCallback } from "react";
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
} from "lucide-react";

type FlyerFormat = "SQUARE" | "STORY";
type FlyerLang = "fr" | "ar";
type ThemeKey = "AZURE" | "OMRA" | "IVORY" | "SUNSET" | "PRESTIGE";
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
  label: string;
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

const THEMES: Record<ThemeKey, ThemeConfig> = {
  AZURE: {
    label: "Azur & Or",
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
    footerBg: "rgba(2, 6, 23, 0.72)",
    footerText: "rgba(255, 255, 255, 0.90)",
    swatch: "from-sky-400 via-sky-600 to-blue-950",
  },
  OMRA: {
    label: "Omra Émeraude",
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
    cardBorder: "rgba(253, 230, 138, 0.32)",
    ticketBgStart: "#fffdf7",
    ticketBgEnd: "#fef3c7",
    ticketText: "#064e3b",
    ticketMuted: "#047857",
    footerBg: "rgba(2, 44, 34, 0.80)",
    footerText: "rgba(236, 253, 245, 0.92)",
    swatch: "from-emerald-500 via-emerald-800 to-amber-500",
  },
  IVORY: {
    label: "Ivoire & Or",
    isLight: true,
    bgStart: "#fffdf8",
    bgMid: "#f8fafc",
    bgEnd: "#e0f2fe",
    titleColor: "#0f172a",
    subTextColor: "#334155",
    accent: "#0284c7",
    accentEnd: "#0369a1",
    badgeText: "#ffffff",
    cardBg: "rgba(255, 255, 255, 0.85)",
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
    label: "Soleil Corail",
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
    label: "Prestige Or",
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
    cardBorder: "rgba(245, 158, 11, 0.35)",
    ticketBgStart: "#fefce8",
    ticketBgEnd: "#fef3c7",
    ticketText: "#0f172a",
    ticketMuted: "#78350f",
    footerBg: "rgba(2, 6, 23, 0.85)",
    footerText: "rgba(248, 250, 252, 0.90)",
    swatch: "from-slate-700 via-slate-900 to-amber-500",
  },
};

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

// Forme Ticket / Boarding-Pass avec encoches latérales élégantes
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
  h: number
) {
  const imgRatio = img.width / img.height;
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = (h - drawH) / 2;
  }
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
  dates: string;
  badge: string;
  highlights: string[];
  agencyName: string;
  agencyPhone: string;
  agencyAddress: string;
  category: "OMRA" | "VOYAGE" | "VISA";
}): Record<CopyTab, string> {
  const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(Math.round(n));
  const priceStr = params.price > 0 ? `${fmt(params.price)} DA` : "Sur demande";
  const hasPromo = params.oldPrice > params.price && params.price > 0;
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
      hasPromo
        ? `🔥 PROMO : ${priceStr} (au lieu de ${fmt(params.oldPrice)} DA) !`
        : `💰 À partir de : ${priceStr}`
    }${bullets ? `\n\n${bullets}` : ""}\n\n⚡ Places limitées ! Réservez dès maintenant avec ${
      params.agencyName
    }.\n${contact}`,
    ar: `✨ ${params.title} ✨\n\n🌍 الوجهة : ${params.destination || params.title}${
      params.dates ? `\n📅 التواريخ : ${params.dates}` : ""
    }\n${
      hasPromo
        ? `🔥 عرض خاص : ${priceStr} فقط (بدلاً من ${fmt(params.oldPrice)} د.ج)`
        : `💰 السعر ابتداءً من : ${priceStr}`
    }${bullets ? `\n\n${bullets}` : ""}\n\n⚡ الأماكن محدودة! احجز الآن مع وكالة ${
      params.agencyName
    }.\n${contact}`,
    darija: `🔥 هاو جا الجديد عند ${params.agencyName} ! 🔥\n\n✈️ ${params.title} — ${
      params.destination || ""
    }${params.dates ? `\n📅 وقتاش : ${params.dates}` : ""}\n${
      hasPromo
        ? `💸 برومو قوية : غير بـ ${priceStr} في بلاصة ${fmt(params.oldPrice)} DA !`
        : `💸 السعر : غير بـ ${priceStr} برك !`
    }${bullets ? `\n\n${bullets}` : ""}\n\n⏳ البلايص راهم يطيرو، ريزيرفي اليوم 👇\n${contact}`,
    whatsapp: `Salam 👋\n*${params.agencyName}* vous propose :\n\n🌟 *${params.title}*\n📍 ${
      params.destination || ""
    }${params.dates ? `\n📅 ${params.dates}` : ""}\n💰 *${priceStr}*${
      hasPromo ? ` _(au lieu de ${fmt(params.oldPrice)} DA)_` : ""
    }${bullets ? `\n\n${bullets}` : ""}\n\nAppelez-nous au *${
      params.agencyPhone || "notre agence"
    }* pour réserver !`,
  };
}

export function StudioPromoClient({
  agency,
  items,
}: {
  agency: { id: string; name: string; phone: string; address: string };
  items: PromoItemOption[];
}) {
  const canvasRef = useRef<HTMLCanvasElement null |>(null);
  const fileInputRef = useRef<HTMLInputElement null |>(null);

  const firstItem = items[0];

  const [selectedItemId, setSelectedItemId] = useState(firstItem?.id || "");
  const [category, setCategory] = useState<"OMRA" | "VOYAGE" | "VISA">(
    firstItem?.category || "VOYAGE"
  );
  const [format, setFormat] = useState<FlyerFormat>("SQUARE");
  const [flyerLang, setFlyerLang] = useState<FlyerLang>("fr");
  const [theme, setTheme] = useState<ThemeKey>(
    firstItem?.category === "OMRA" ? "OMRA" : "AZURE"
  );
  const [overlayStrength, setOverlayStrength] = useState(60);

  // Champs éditables du flyer
  const [badge, setBadge] = useState(
    firstItem?.category === "OMRA" ? "OMRA • PLACES LIMITÉES" : "OFFRE SPÉCIALE"
  );
  const [title, setTitle] = useState(firstItem?.title || "Séjour Istanbul 8 Jours");
  const [destination, setDestination] = useState(
    firstItem?.destination || "Istanbul, Turquie"
  );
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

  // Image de fond
  const [bgImageSrc, setBgImageSrc] = useState<string | null>(
    firstItem?.imageUrl || null
  );
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement null |>(null);
  const [corsFallbackNotice, setCorsFallbackNotice] = useState(false);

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

  const handleImportItem = (id: string) => {
    setSelectedItemId(id);
    const found = items.find((item) => item.id === id);
    if (!found) return;

    setCategory(found.category);
    setTheme(found.category === "OMRA" ? "OMRA" : "AZURE");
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

  const handleSwitchFlyerLang = (next: FlyerLang) => {
    setFlyerLang(next);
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
  // MOTEUR DE RENDU FLYER HAUTE DÉFINITION (DESIGN VIP + CARTE PRIX TICKET)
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

    const fontFamily = isAr
      ? "'Tahoma', 'Segoe UI', Arial, sans-serif"
      : "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. ARRIÈRE-PLAN (DÉGRADÉ LUXE OU PHOTO PLEIN CADRE)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, th.bgStart);
    bgGrad.addColorStop(0.55, th.bgMid);
    bgGrad.addColorStop(1, th.bgEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    if (loadedImage) {
      drawCoverImage(ctx, loadedImage, W, H);
      const alphaFactor = overlayStrength / 100;
      const overlay = ctx.createLinearGradient(0, 0, 0, H);
      overlay.addColorStop(0, `rgba(2, 6, 23, ${0.42 + alphaFactor * 0.3})`);
      overlay.addColorStop(0.4, `rgba(2, 6, 23, ${0.18 + alphaFactor * 0.28})`);
      overlay.addColorStop(0.74, `rgba(2, 6, 23, ${0.65 + alphaFactor * 0.25})`);
      overlay.addColorStop(1, `rgba(2, 6, 23, ${0.86 + alphaFactor * 0.12})`);
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, W, H);
    } else {
      // Effets lumineux créatifs + tracé courbe de vol / motifs géométriques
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

      // Arcs décoratifs subtils (trajectoire aérienne / coupole)
      ctx.save();
      ctx.strokeStyle = effectiveLight
        ? "rgba(2, 132, 199, 0.12)"
        : "rgba(255, 255, 255, 0.10)";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 14]);
      ctx.beginPath();
      ctx.arc(W * 0.92, H * 0.22, 300, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W * 0.92, H * 0.22, 345, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Cadre fin intérieur luxe
    ctx.strokeStyle = effectiveLight
      ? "rgba(15, 23, 42, 0.10)"
      : "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 2;
    roundRectPath(ctx, 34, 34, W - 68, H - 68, 42);
    ctx.stroke();

    const padX = 76;
    const contentW = W - padX * 2;
    const alignX = isAr ? W - padX : padX;

    // 2. ZONE BASSE CALCULÉE D'ABORD (POUR GARANTIR 0 CHEVAUCHEMENT)
    const footerH = isStory ? 175 : 112;
    const footerY = H - footerH - 46;

    const ticketH = isStory ? 265 : 196;
    const ticketY = footerY - ticketH - (isStory ? 34 : 22);

    // 3. EN-TÊTE : MARQUE AGENCE + BADGE PROMO MÉTALLISÉ
    const headerY = isStory ? 96 : 74;

    // Pilule Nom d'Agence
    ctx.save();
    ctx.font = `900 ${isStory ? 30 : 25}px ${fontFamily}`;
    const agencyLabel = agency.name.toUpperCase();
    const agW = Math.min(contentW * 0.56, ctx.measureText(agencyLabel).width + 54);
    const agH = isStory ? 62 : 52;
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

    ctx.fillStyle = effectiveLight ? "#0f172a" : "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = isAr ? "rtl" : "ltr";
    ctx.fillText(agencyLabel, agX + agW / 2, headerY + agH / 2 + 1, agW - 28);
    ctx.restore();

    // Pilule Badge Promo (dégradé or/accent)
    const badgeClean = (badge || "OFFRE SPÉCIALE").trim().toUpperCase();
    ctx.save();
    ctx.font = `900 ${isStory ? 24 : 20}px ${fontFamily}`;
    const bW = Math.min(contentW * 0.42, ctx.measureText(badgeClean).width + 44);
    const bH = isStory ? 62 : 52;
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

    // 4. TITRE PRINCIPAL + DESTINATION + DATES
    ctx.save();
    ctx.textAlign = isAr ? "right" : "left";
    ctx.textBaseline = "alphabetic";
    ctx.direction = isAr ? "rtl" : "ltr";

    const titleFontSize = isStory ? 82 : 62;
    ctx.font = `900 ${titleFontSize}px ${fontFamily}`;
    ctx.fillStyle = effectiveLight ? th.titleColor : "#ffffff";
    if (!effectiveLight) {
      ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 4;
    }

    const titleLines = wrapTextLines(ctx, title || "Voyage Organisé", contentW, 2);
    let cursorY = isStory ? 305 : 228;
    const titleLineH = isStory ? 96 : 74;

    for (const line of titleLines) {
      ctx.fillText(line, alignX, cursorY);
      cursorY += titleLineH;
    }
    ctx.restore();

    // Barre d'accent dorée sous le titre
    const accentBarW = 120;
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
      cursorY - (isStory ? 44 : 34),
      accentBarW,
      7,
      99
    );
    ctx.fill();

    // Pilules Destination & Dates
    let metaY = cursorY - (isStory ? 4 : 4);
    if (destination.trim()) {
      const destText = destination.trim();
      ctx.save();
      ctx.font = `800 ${isStory ? 34 : 26}px ${fontFamily}`;
      const iconX = isAr ? W - padX - 14 : padX + 14;
      drawPinDot(
        ctx,
        iconX,
        metaY - (isStory ? 11 : 9),
        isStory ? 15 : 12,
        effectiveLight ? th.accent : th.accent
      );
      ctx.fillStyle = effectiveLight ? th.accent : th.accent;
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

    // 5. CARTE POINTS FORTS (CENTRÉE DYNAMIQUEMENT ENTRE TITRE ET TICKET PRIX)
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
        ctx.fillStyle = effectiveLight ? th.cardBg : th.cardBg;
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
          drawCheckBadge(
            ctx,
            badgeCx,
            rowCenterY,
            badgeR,
            th.accent,
            th.badgeText
          );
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

    // 6. CARTE PRIX LUXE FAÇON TICKET / BOARDING PASS (LE POINT FORT WOW)
    const notchR = isStory ? 20 : 16;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.32)";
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
    ticketPath(ctx, padX, ticketY, contentW, ticketH, 32, notchR);
    ctx.fill();
    ctx.restore();

    // Bordure or métallisé sur le ticket prix
    ctx.save();
    const borderGrad = ctx.createLinearGradient(padX, ticketY, padX + contentW, ticketY);
    borderGrad.addColorStop(0, th.accent);
    borderGrad.addColorStop(0.5, "#ffffff");
    borderGrad.addColorStop(1, th.accentEnd);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 3.5;
    ticketPath(ctx, padX, ticketY, contentW, ticketH, 32, notchR);
    ctx.stroke();
    ctx.restore();

    // Trait pointillé vertical séparant le Prix et le Bloc Action / Promo
    const splitRatio = 0.65;
    const splitX = isAr
      ? padX + contentW * (1 - splitRatio)
      : padX + contentW * splitRatio;

    ctx.save();
    ctx.strokeStyle = effectiveLight
      ? "rgba(255, 255, 255, 0.22)"
      : "rgba(15, 23, 42, 0.14)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(splitX, ticketY + 24);
    ctx.lineTo(splitX, ticketY + ticketH - 24);
    ctx.stroke();
    ctx.restore();

    // ZONE GAUCHE (OU DROITE EN AR) DU TICKET : TARIF + ANCIEN PRIX BARRÉ
    const priceZonePad = 42;
    const priceAlignX = isAr ? padX + contentW - priceZonePad : padX + priceZonePad;
    const priceMaxW = contentW * splitRatio - priceZonePad * 1.6;
    const hasDiscount = oldPrice > price && price > 0;
    const discountPct = hasDiscount
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 0;

    ctx.save();
    ctx.textAlign = isAr ? "right" : "left";
    ctx.textBaseline = "alphabetic";
    ctx.direction = isAr ? "rtl" : "ltr";

    // Label "À PARTIR DE" + ancien prix barré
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

    // Grand Prix Principal (chiffres XXL + devise stylisée)
    const priceCenterY = ticketY + (isStory ? 168 : 126);
    if (price > 0) {
      const numStr = new Intl.NumberFormat("fr-DZ").format(price);
      const unitStr = isAr ? "د.ج" : "DA";

      ctx.direction = "ltr";
      ctx.font = `900 ${isStory ? 82 : 66}px ${fontFamily}`;
      const numW = ctx.measureText(numStr).width;
      ctx.font = `900 ${isStory ? 34 : 28}px ${fontFamily}`;
      const unitW = ctx.measureText(unitStr).width;
      const totalPriceW = numW + 14 + unitW;
      const scale = totalPriceW > priceMaxW ? priceMaxW / totalPriceW : 1;

      const startX = isAr
        ? priceAlignX - totalPriceW * scale
        : priceAlignX;

      ctx.save();
      ctx.translate(startX, priceCenterY);
      ctx.scale(scale, scale);

      ctx.textAlign = "left";
      ctx.fillStyle = th.ticketText;
      ctx.font = `900 ${isStory ? 82 : 66}px ${fontFamily}`;
      ctx.fillText(numStr, 0, 0);

      // Badge devise doré / accent à droite du nombre
      const unitBgH = isStory ? 44 : 36;
      const unitBgW = unitW + 22;
      const uGrad = ctx.createLinearGradient(numW + 12, -unitBgH, numW + 12 + unitBgW, 0);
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
    } else {
      ctx.fillStyle = th.ticketText;
      ctx.font = `900 ${isStory ? 54 : 44}px ${fontFamily}`;
      ctx.fillText(
        isAr ? "تواصل معنا للسعر" : "Tarif sur demande",
        priceAlignX,
        priceCenterY,
        priceMaxW
      );
    }

    // Sous-ligne rassurante sous le prix
    ctx.textAlign = isAr ? "right" : "left";
    ctx.direction = isAr ? "rtl" : "ltr";
    ctx.font = `700 ${isStory ? 22 : 18}px ${fontFamily}`;
    ctx.fillStyle = th.ticketMuted;
    ctx.fillText(
      isAr ? "شامل الخدمات المذكورة أعلاه • أماكن محدودة" : "Par personne • Places limitées",
      priceAlignX,
      ticketY + ticketH - (isStory ? 34 : 24),
      priceMaxW
    );
    ctx.restore();

    // ZONE DROITE (OU GAUCHE EN AR) DU TICKET : BADGE -XX% + BOUTON CTA
    const sideZoneX = isAr ? padX + 24 : splitX + 24;
    const sideZoneW = contentW * (1 - splitRatio) - 48;
    const sideCenterX = sideZoneX + sideZoneW / 2;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = isAr ? "rtl" : "ltr";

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

    // Bouton CTA vibrant dans le ticket
    const ctaBtnH = isStory ? 76 : 62;
    const ctaBtnY = ticketY + ticketH - ctaBtnH - (isStory ? 46 : 32);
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

    // 7. BANDEAU CONTACT AGENCE EN BAS (PROPRE ET LISIBLE)
    ctx.save();
    ctx.fillStyle = th.footerBg;
    roundRectPath(ctx, padX, footerY, contentW, footerH, 26);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Numéro de téléphone en gros + or
    ctx.direction = "ltr";
    ctx.fillStyle = effectiveLight ? "#fbbf24" : th.accent;
    ctx.font = `900 ${isStory ? 46 : 34}px ${fontFamily}`;
    ctx.fillText(
      agency.phone ? `TEL : ${agency.phone}` : agency.name.toUpperCase(),
      W / 2,
      footerY + footerH * 0.38,
      contentW - 48
    );

    // Nom agence & adresse
    ctx.direction = isAr ? "rtl" : "ltr";
    ctx.fillStyle = th.footerText;
    ctx.font = `700 ${isStory ? 24 : 19}px ${fontFamily}`;
    const footerSub = [agency.name, agency.address].filter(Boolean).join("  •  ");
    ctx.fillText(
      footerSub,
      W / 2,
      footerY + footerH * 0.74,
      contentW - 48
    );
    ctx.restore();

    ctx.restore();
  }, [
    format,
    flyerLang,
    theme,
    overlayStrength,
    loadedImage,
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
        "L'image distante bloque le téléchargement. Importe une photo depuis ton appareil pour télécharger le PNG."
      );
    }
  };

  const handleGenerateAiCopy = async () => {
    setAiLoading(true);
    const payload = {
      title,
      destination,
      price,
      oldPrice,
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

      // Secours local garanti (jamais d'erreur bloquante)
      setGeneratedCopy(buildLocalFallbackCopy(payload));
      setAiSource("template");
    } catch {
      setGeneratedCopy(buildLocalFallbackCopy(payload));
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
    <div className="max-w-7xl mx-auto space-y-8 pb-20 font-sans">
      {/* HEADER */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-[2.5rem] p-7 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/25 flex-shrink-0">
            <Megaphone className="w-8 h-8"/>
          </div>
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
              Marketing 1-Clic • PNG HD + IA
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Studio Promo : Flyers &amp; Textes Pub IA
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              Crée des affiches Post &amp; Story 9:16 prêtes à poster et génère tes textes Facebook, Instagram, TikTok &amp; WhatsApp en 3 secondes.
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
              <Loader2 className="w-4 h-4 animate-spin"/>
            ) : (
              <Wand2 className="w-4 h-4"/>
            )}
            <span>{aiLoading ? "Rédaction IA..." : "Générer Textes Pub IA"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Download className="w-4 h-4"/>
            <span>Télécharger Flyer PNG</span>
          </button>
        </div>
      </div>

      {/* CORPS PRINCIPAL */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
        {/* COLONNE GAUCHE : ÉDITEUR DU FLYER */}
        <div className="xl:col-span-6 space-y-6">
          {/* 1. SOURCE, FORMAT, LANGUE & THÈME */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500"/> 1. Source, Format &amp; Style
            </h2>

            <div>
              <label className="text-xs font-black uppercase text-slate-500">
                Importer depuis tes Offres / Omra
              </label>
              <select
                value={selectedItemId}
                onChange={(e) => handleImportItem(e.target.value)}
                className="w-full mt-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-amber-400"
              >
                <option value="">Création manuelle...</option>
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
                  Format Image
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
                    <Square className="w-4 h-4"/> Post 1:1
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
                    <Smartphone className="w-4 h-4"/> Story 9:16
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500 flex items-center gap-1 mb-1.5">
                  <Languages className="w-3.5 h-3.5"/> Langue du Flyer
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

            {/* 5 Thèmes créatifs */}
            <div>
              <label className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5 mb-2">
                <Palette className="w-3.5 h-3.5"/> Thème Visuel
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
                        {t.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Upload photo + intensité du voile */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5"/> Photo de fond (Optionnel)
                </span>
                <div className="flex items-center gap-2">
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
                    className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-xs font-black text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5"/> Importer une photo
                  </button>
                  {bgImageSrc && (
                    <button
                      type="button"
                      onClick={() => {
                        setBgImageSrc(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      title="Retirer la photo"
                    >
                      <Trash2 className="w-4 h-4"/>
                    </button>
                  )}
                </div>
              </div>

              {loadedImage && (
                <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500 flex-shrink-0"/>
                  <span className="whitespace-nowrap">Contraste photo :</span>
                  <input
                    type="range"
                    min={15}
                    max={95}
                    value={overlayStrength}
                    onChange={(e) => setOverlayStrength(Number(e.target.value))}
                    className="flex-1 accent-amber-500 cursor-pointer"
                  />
                  <span className="w-9 text-right font-black">{overlayStrength}%</span>
                </div>
              )}

              {corsFallbackNotice && (
                <p className="text-[11px] font-bold text-amber-600">
                  La photo distante de cette offre est protégée par son serveur : importe une photo depuis ton appareil pour l&apos;afficher sur le flyer.
                </p>
              )}
            </div>
          </div>

          {/* 2. CONTENU TEXTUEL DU FLYER */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              2. Textes affichés sur l&apos;Affiche
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Badge / Étiquette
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
                  Bouton Action (Ticket Prix)
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  placeholder="Ex: Réservez vite !"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Prix Promo / Actuel (DA)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full mt-1 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-sm font-black text-slate-900 dark:text-amber-300 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Ancien Prix Barré (Optionnel)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={oldPrice || ""}
                  placeholder="Ex: 215000 (affiche -12%)"
                  onChange={(e) => setOldPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-rose-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-black uppercase text-slate-500">
                  Titre Principal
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
                  Destination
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
                  Dates / Départ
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
                  3 Points Forts (Inclus dans le séjour)
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={h1}
                  onChange={(e) => setH1(e.target.value)}
                  placeholder="Point fort 1 (ex: Vol A/R inclus)"
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={h2}
                  onChange={(e) => setH2(e.target.value)}
                  placeholder="Point fort 2 (ex: Hôtel 4★ Petit-déjeuner)"
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={h3}
                  onChange={(e) => setH3(e.target.value)}
                  placeholder="Point fort 3 (ex: Transferts & Guide)"
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* COLONNE DROITE : APERÇU CANVAS HD + TEXTES PUB IA */}
        <div className="xl:col-span-6 space-y-6">
          {/* APERÇU FLYER EN DIRECT */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Aperçu HD ({format === "SQUARE" ? "1080×1080" : "1080×1920"})
              </h2>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xs inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <Download className="w-4 h-4"/> Télécharger PNG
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

          {/* GÉNÉRATEUR DE TEXTES PUBLICITAIRES IA */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-indigo-500"/> Textes Publicitaires IA
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Prêts à coller sur Facebook, Instagram, TikTok et WhatsApp.
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleGenerateAiCopy}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-black text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin"/>
                ) : (
                  <Sparkles className="w-4 h-4"/>
                )}
                <span>{generatedCopy.fr ? "Régénérer" : "Générer 4 Textes"}</span>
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
                      ? "✨ Généré par Safar AI (Groq)"
                      : "✨ Modèle marketing prêt à l'emploi"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(copyTab)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs inline-flex items-center gap-1.5 transition-colors"
                  >
                    {copiedKey === copyTab ? (
                      <>
                        <Check className="w-4 h-4"/> Copié !
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4"/> Copier ce texte
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-indigo-400 mx-auto"/>
                <p className="text-xs font-bold text-slate-500">
                  Clique sur « Générer 4 Textes » pour créer instantanément tes publications en Français, Arabe, Darija algérienne et WhatsApp.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}