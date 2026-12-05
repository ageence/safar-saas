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
} from "lucide-react";

type FlyerFormat = "SQUARE" | "STORY";
type FlyerLang = "fr" | "ar";
type ThemeKey = "AZURE" | "OMRA" | "SUNSET" | "PRESTIGE";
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
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  accent: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  cardBg: string;
  swatch: string;
};

const THEMES: Record<ThemeKey, ThemeConfig> = {
  AZURE: {
    label: "Azur & Or",
    bgStart: "#0369a1",
    bgMid: "#0c4a6e",
    bgEnd: "#082f49",
    accent: "#fbbf24",
    accentText: "#0f172a",
    badgeBg: "#fbbf24",
    badgeText: "#0f172a",
    cardBg: "rgba(255, 255, 255, 0.14)",
    swatch: "from-sky-500 to-blue-900",
  },
  OMRA: {
    label: "Omra Émeraude",
    bgStart: "#047857",
    bgMid: "#064e3b",
    bgEnd: "#022c22",
    accent: "#f59e0b",
    accentText: "#0f172a",
    badgeBg: "#f59e0b",
    badgeText: "#0f172a",
    cardBg: "rgba(255, 255, 255, 0.12)",
    swatch: "from-emerald-500 to-teal-950",
  },
  SUNSET: {
    label: "Soleil Corail",
    bgStart: "#ea580c",
    bgMid: "#be185d",
    bgEnd: "#4c0519",
    accent: "#fde047",
    accentText: "#1e1b4b",
    badgeBg: "#fde047",
    badgeText: "#1e1b4b",
    cardBg: "rgba(255, 255, 255, 0.14)",
    swatch: "from-orange-500 to-rose-800",
  },
  PRESTIGE: {
    label: "Prestige Or",
    bgStart: "#1e293b",
    bgMid: "#0f172a",
    bgEnd: "#020617",
    accent: "#f59e0b",
    accentText: "#020617",
    badgeBg: "#f59e0b",
    badgeText: "#020617",
    cardBg: "rgba(245, 158, 11, 0.12)",
    swatch: "from-slate-700 to-slate-950",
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

  // Champs éditables du flyer
  const [badge, setBadge] = useState(
    firstItem?.category === "OMRA" ? "OMRA 2026 • PLACES LIMITÉES" : "OFFRE SPÉCIALE"
  );
  const [title, setTitle] = useState(firstItem?.title || "Séjour Istanbul 8 Jours");
  const [destination, setDestination] = useState(
    firstItem?.destination || "Istanbul, Turquie"
  );
  const [price, setPrice] = useState(firstItem?.price || 189000);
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
  const [ctaText, setCtaText] = useState("Réservez vite • Places limitées !");

  // Image de fond (locale en priorité, sinon URL de l'offre avec test CORS)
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

  // Chargement sécurisé de l'image pour éviter le canvas tainted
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
        setBadge(category === "OMRA" ? "عمرة مباركة • الأماكن محدودة" : "عرض خاص • أماكن محدودة");
      }
      if (ctaText.includes("Réservez")) {
        setCtaText("سارعوا بالحجز • الأماكن محدودة !");
      }
    } else {
      if (badge.includes("عرض") || badge.includes("عمرة")) {
        setBadge(category === "OMRA" ? "OMRA • PLACES LIMITÉES" : "OFFRE SPÉCIALE");
      }
      if (ctaText.includes("سارعوا")) {
        setCtaText("Réservez vite • Places limitées !");
      }
    }
  };

  // RENDU HAUTE DÉFINITION DU FLYER SUR CANVAS (1080×1080 OU 1080×1920)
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
    const fontFamily = isAr
      ? "'Tahoma', 'Segoe UI', Arial, sans-serif"
      : "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. FOND PRINCIPAL (PHOTO OU DÉGRADÉ LUXE)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, th.bgStart);
    grad.addColorStop(0.55, th.bgMid);
    grad.addColorStop(1, th.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (loadedImage) {
      drawCoverImage(ctx, loadedImage, W, H);
      // Voile contrasté pour garantir une lisibilité irréprochable du texte
      const overlay = ctx.createLinearGradient(0, 0, 0, H);
      overlay.addColorStop(0, "rgba(2, 6, 23, 0.58)");
      overlay.addColorStop(0.42, "rgba(2, 6, 23, 0.35)");
      overlay.addColorStop(0.75, "rgba(2, 6, 23, 0.80)");
      overlay.addColorStop(1, "rgba(2, 6, 23, 0.94)");
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, W, H);
    } else {
      // Halos lumineux décoratifs + cercles géométriques discrets
      const glow1 = ctx.createRadialGradient(W * 0.85, H * 0.14, 20, W * 0.85, H * 0.14, 480);
      glow1.addColorStop(0, "rgba(255,255,255,0.22)");
      glow1.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, W, H);

      const glow2 = ctx.createRadialGradient(W * 0.15, H * 0.82, 20, W * 0.15, H * 0.82, 520);
      glow2.addColorStop(0, "rgba(251,191,36,0.20)");
      glow2.addColorStop(1, "rgba(251,191,36,0)");
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W * 0.92, H * 0.18, 280, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W * 0.08, H * 0.78, 340, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cadre doré subtil intérieur
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    roundRectPath(ctx, 36, 36, W - 72, H - 72, 42);
    ctx.stroke();

    const padX = 82;
    const alignX = isAr ? W - padX : padX;
    ctx.textAlign = isAr ? "right" : "left";
    ctx.direction = isAr ? "rtl" : "ltr";

    // 2. EN-TÊTE : NOM DE L'AGENCE + BADGE PROMO
    const topY = isStory ? 115 : 88;
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${isStory ? 40 : 34}px ${fontFamily}`;
    ctx.fillText(agency.name.toUpperCase(), alignX, topY);

    ctx.fillStyle = th.accent;
    ctx.fillRect(isAr ? W - padX - 110 : padX, topY + 18, 110, 6);

    // Badge promo pill
    const badgeClean = (badge || "OFFRE SPÉCIALE").trim().toUpperCase();
    ctx.font = `900 ${isStory ? 28 : 24}px ${fontFamily}`;
    const badgeTextW = ctx.measureText(badgeClean).width;
    const badgeW = Math.min(W - padX * 2, badgeTextW + 58);
    const badgeH = isStory ? 62 : 52;
    const badgeY = isStory ? 215 : 168;
    const badgeX = isAr ? W - padX - badgeW : padX;

    ctx.fillStyle = th.badgeBg;
    roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 999);
    ctx.fill();

    ctx.fillStyle = th.badgeText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeClean, badgeX + badgeW / 2, badgeY + badgeH / 2 + 2);

    // 3. TITRE PRINCIPAL & DESTINATION
    ctx.textAlign = isAr ? "right" : "left";
    ctx.textBaseline = "alphabetic";

    const titleFontSize = isStory ? 82 : 66;
    ctx.font = `900 ${titleFontSize}px ${fontFamily}`;
    ctx.fillStyle = "#ffffff";
    const titleLines = wrapTextLines(ctx, title || "Voyage Organisé", W - padX * 2, 3);
    let cursorY = isStory ? 410 : 300;
    const titleLineH = isStory ? 96 : 76;

    for (const line of titleLines) {
      ctx.fillText(line, alignX, cursorY);
      cursorY += titleLineH;
    }

    // Destination + Dates
    if (destination.trim()) {
      ctx.font = `700 ${isStory ? 38 : 30}px ${fontFamily}`;
      ctx.fillStyle = th.accent;
      ctx.fillText(`📍 ${destination.trim()}`, alignX, cursorY + 12);
      cursorY += isStory ? 62 : 48;
    }

    if (dates.trim()) {
      ctx.font = `700 ${isStory ? 30 : 25}px ${fontFamily}`;
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillText(`📅 ${dates.trim()}`, alignX, cursorY + 8);
      cursorY += isStory ? 54 : 42;
    }

    // 4. POINTS FORTS (INCLUSIONS)
    const activeHighlights = [h1, h2, h3].map((x) => x.trim()).filter(Boolean);
    const highlightsStartY = isStory
      ? Math.max(cursorY + 90, 920)
      : Math.max(cursorY + 34, 535);

    if (activeHighlights.length > 0) {
      const boxH = activeHighlights.length * (isStory ? 70 : 52) + (isStory ? 46 : 34);
      ctx.fillStyle = th.cardBg;
      roundRectPath(ctx, padX, highlightsStartY, W - padX * 2, boxH, 28);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `700 ${isStory ? 31 : 24}px ${fontFamily}`;
      ctx.fillStyle = "#ffffff";
      let hy = highlightsStartY + (isStory ? 54 : 42);
      for (const item of activeHighlights) {
        const prefix = isAr ? `✓  ${item}` : `✓  ${item}`;
        ctx.fillText(
          prefix,
          isAr ? W - padX - 30 : padX + 30,
          hy
        );
        hy += isStory ? 70 : 52;
      }
    }

    // 5. BLOC PRIX EN VEDETTE
    const priceCardH = isStory ? 215 : 160;
    const footerH = isStory ? 210 : 140;
    const priceCardY = H - footerH - priceCardH - (isStory ? 48 : 30);

    ctx.fillStyle = "#ffffff";
    roundRectPath(ctx, padX, priceCardY, W - padX * 2, priceCardH, 32);
    ctx.fill();

    // Accent latéral doré sur la carte prix
    ctx.fillStyle = th.accent;
    roundRectPath(
      ctx,
      isAr ? W - padX - 18 : padX,
      priceCardY,
      18,
      priceCardH,
      10
    );
    ctx.fill();

    const priceTextX = isAr ? W - padX - 46 : padX + 46;
    ctx.textAlign = isAr ? "right" : "left";
    ctx.fillStyle = "#64748b";
    ctx.font = `800 ${isStory ? 26 : 21}px ${fontFamily}`;
    ctx.fillText(
      isAr ? "السعر ابتداءً من" : "À PARTIR DE",
      priceTextX,
      priceCardY + (isStory ? 58 : 46)
    );

    const formattedPrice =
      price > 0
        ? `${new Intl.NumberFormat("fr-DZ").format(price)} ${isAr ? "د.ج" : "DA"}`
        : isAr
        ? "تواصل معنا للسعر"
        : "Sur demande";

    ctx.fillStyle = "#0f172a";
    ctx.font = `900 ${isStory ? 74 : 58}px ${fontFamily}`;
    ctx.fillText(formattedPrice, priceTextX, priceCardY + (isStory ? 142 : 112));

    if (ctaText.trim()) {
      ctx.fillStyle = th.bgStart;
      ctx.font = `800 ${isStory ? 26 : 21}px ${fontFamily}`;
      ctx.fillText(ctaText.trim(), priceTextX, priceCardY + (isStory ? 188 : 144));
    }

    // 6. BANDEAU CONTACT AGENCE EN BAS
    const footerY = H - footerH - 36;
    ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
    roundRectPath(ctx, padX, footerY, W - padX * 2, footerH - 16, 28);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = th.accent;
    ctx.font = `900 ${isStory ? 44 : 34}px ${fontFamily}`;
    ctx.direction = "ltr";
    ctx.fillText(
      agency.phone ? `📞  ${agency.phone}` : agency.name,
      W / 2,
      footerY + (isStory ? 76 : 54)
    );

    ctx.direction = isAr ? "rtl" : "ltr";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = `700 ${isStory ? 26 : 21}px ${fontFamily}`;
    const footerSub = [agency.name, agency.address].filter(Boolean).join(" • ");
    ctx.fillText(footerSub, W / 2, footerY + (isStory ? 132 : 94));

    ctx.restore();
  }, [
    format,
    flyerLang,
    theme,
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
    try {
      const res = await fetch("/api/ai/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          destination,
          price,
          dates,
          badge,
          highlights: [h1, h2, h3].filter(Boolean),
          agencyName: agency.name,
          agencyPhone: agency.phone,
          agencyAddress: agency.address,
          category,
        }),
      });
      if (!res.ok) throw new Error("Erreur API");
      const data = await res.json();
      setGeneratedCopy({
        fr: data.fr || "",
        ar: data.ar || "",
        darija: data.darija || "",
        whatsapp: data.whatsapp || "",
      });
      setAiSource(data.source === "ai" ? "ai" : "template");
    } catch {
      alert("Impossible de générer les textes pour le moment.");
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

      {/* CORPS PRINCIPAL : CONTRÔLES GAUCHE + APERÇU FLYER & TEXTES IA DROITE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
        {/* COLONNE GAUCHE : ÉDITEUR DU FLYER */}
        <div className="xl:col-span-6 space-y-6">
          {/* 1. IMPORT RAPIDE + FORMAT + LANGUE + THÈME */}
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
              {/* Format */}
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

              {/* Langue du flyer */}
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

            {/* Thèmes couleurs */}
            <div>
              <label className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5 mb-2">
                <Palette className="w-3.5 h-3.5"/> Thème Visuel
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(THEMES) as ThemeKey[]).map((key) => {
                  const t = THEMES[key];
                  const active = theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTheme(key)}
                      className={`p-2.5 rounded-2xl border-2 text-center space-y-1.5 transition-all ${
                        active
                          ? "border-amber-500 bg-amber-50/50 dark:bg-amber-500/10"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div
                        className={`h-6 w-full rounded-lg bg-gradient-to-r ${t.swatch}`}
                      />
                      <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 block truncate">
                        {t.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Upload photo de fond */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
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
                  Prix affiché (DA)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-black text-slate-900 dark:text-white outline-none focus:border-amber-400"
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

              <div className="sm:col-span-2">
                <label className="text-xs font-black uppercase text-slate-500">
                  Accroche / Appel à l&apos;action
                </label>
                <input
                  type="text"
                  dir={flyerLang === "ar" ? "rtl" : "ltr"}
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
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

          {/* GÉNÉRATEUR DE TEXTES PUBLICITAIRES IA (FR / AR / DARIJA / WHATSAPP) */}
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

            {/* Onglets langues */}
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
                      ? "Généré par Safar AI"
                      : "Modèle marketing prêt à l'emploi"}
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