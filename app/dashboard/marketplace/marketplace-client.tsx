"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Handshake,
  Plus,
  ShoppingBag,
  TrendingUp,
  MapPin,
  Users,
  X,
  CheckCircle2,
  Search,
  ArrowUpDown,
  RotateCcw,
  Calendar,
  Phone,
  Map as MapIcon,
  Pencil,
  Trash2,
  Printer,
  ShieldCheck,
  Clock,
  XCircle,
  AlertTriangle,
  Banknote,
  MessageCircle,
  BadgeCheck,
  Loader2,
  Ban,
  Check,
} from "lucide-react";
import { ALGERIA_WILAYAS } from "@/lib/wilayas";
import {
  createB2bListingAction,
  updateB2bListingAction,
  deleteB2bListingAction,
  bookB2bSeatsAction,
  respondB2bOrderAction,
  cancelPendingB2bOrderAction,
  updateB2bOrderPaymentAction,
} from "@/app/actions/b2b";
import { useLanguage } from "@/components/language-provider";

function toDateInput(val: string | null | undefined): string {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

function buildWhatsappUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const normalized = digits.startsWith("0") ? `213${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printIsolatedHtml(html: string) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const docIframe = iframe.contentWindow?.document;
  if (!docIframe || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  docIframe.open();
  docIframe.write(html);
  docIframe.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 60000);
    }
  }, 150);
}

export function MarketplaceClient({
  currentAgencyId,
  listings,
  myPurchases,
  mySales,
}: {
  currentAgencyId: string;
  listings: any[];
  myPurchases: any[];
  mySales: any[];
}) {
  const router = useRouter();
  const { lang, dir, tr } = useLanguage();
  const isAr = lang === "ar";
  const dateLocale = lang === "en" ? "en-US" : "fr-FR";
  const currency = isAr ? "دج" : "DA";

  const categoryLabel = (cat: string) => {
    if (cat === "OMRA") return tr("Omra", "عمرة", "Umrah");
    if (cat === "VOYAGE") return tr("Voyage Organisé", "رحلة منظمة", "Organized Trip");
    if (cat === "QUOTA") return tr("Quota / Billet", "حصة / تذكرة", "Quota / Ticket");
    return cat;
  };

  const paymentMethodLabel = (method: string) => {
    if (method === "Virement / CCP")
      return tr("Virement Bancaire / CCP", "تحويل بنكي / بريدي CCP", "Bank Transfer / CCP");
    if (method === "BaridiMob") return tr("BaridiMob", "بريدي موب", "BaridiMob");
    if (method === "Espèces") return tr("Espèces (Cash)", "نقداً (كاش)", "Cash");
    if (method === "Chèque certifié")
      return tr("Chèque certifié", "شيك مصدّق", "Certified Check");
    return method;
  };

  const [tab, setTab] = useState<"catalog" | "requests" | "orders">("catalog");
  const [publishOpen, setPublishOpen] = useState(false);
  const [editListing, setEditListing] = useState<any | null>(null);
  const [deleteListing, setDeleteListing] = useState<any | null>(null);
  const [bookingListing, setBookingListing] = useState<any | null>(null);
  const [rejectOrder, setRejectOrder] = useState<any | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Recherche, Filtres & Tri B2B
  const [searchQuery, setSearchQuery] = useState("");
  const [wilayaFilter, setWilayaFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState<
    "ALL" | "OMRA" | "VOYAGE" | "QUOTA"
  >("ALL");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<
    | "NEWEST"
    | "PRICE_ASC"
    | "PRICE_DESC"
    | "COMMISSION_DESC"
    | "DEPARTURE_ASC"
    | "SEATS_DESC"
  >("NEWEST");

  // Formulaire Publication
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"OMRA" | "VOYAGE" | "QUOTA">("OMRA");
  const [wilayaCode, setWilayaCode] = useState("16");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [netPrice, setNetPrice] = useState(210000);
  const [suggestedPrice, setSuggestedPrice] = useState(245000);
  const [commission, setCommission] = useState(15000);
  const [totalSeats, setTotalSeats] = useState(10);

  // Formulaire Modification
  const [editForm, setEditForm] = useState({
    title: "",
    category: "OMRA" as "OMRA" | "VOYAGE" | "QUOTA",
    wilayaCode: "16",
    destination: "",
    departureDate: "",
    netPrice: 0,
    suggestedPrice: 0,
    commission: 0,
    totalSeats: 1,
    status: "DISPONIBLE" as "DISPONIBLE" | "FERME",
  });

  // Formulaire Demande de Réservation
  const [seatsCount, setSeatsCount] = useState(1);
  const [orderPassengers, setOrderPassengers] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  // Formulaire Refus
  const [rejectReason, setRejectReason] = useState("");

  // Formulaire Paiement Contrat
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("Virement / CCP");
  const [payRef, setPayRef] = useState("");

  const pendingIncoming = useMemo(
    () => mySales.filter((s) => s.status === "EN_ATTENTE"),
    [mySales]
  );

  const confirmedSalesVolume = mySales
    .filter((o) => o.status === "CONFIRME")
    .reduce((s, o) => s + (o.totalAmount || 0), 0);

  const confirmedCommissionEarned = myPurchases
    .filter((o) => o.status === "CONFIRME")
    .reduce((s, o) => s + (o.commission || 0), 0);

  const activeWilayas = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of listings) {
      if (item.wilayaCode && (item.wilayaNameFr || item.wilayaNameAr)) {
        const name = isAr
          ? item.wilayaNameAr || item.wilayaNameFr
          : item.wilayaNameFr || item.wilayaNameAr;
        map[item.wilayaCode] = `${item.wilayaCode} - ${name}`;
      }
    }
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [listings, isAr]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = listings.filter((item) => {
      if (wilayaFilter !== "ALL" && item.wilayaCode !== wilayaFilter)
        return false;
      if (categoryFilter !== "ALL" && item.category !== categoryFilter)
        return false;
      if (onlyAvailable && (item.availableSeats <= 0 || item.status === "FERME"))
        return false;
      if (!q) return true;

      return (
        (item.title || "").toLowerCase().includes(q) ||
        (item.destination || "").toLowerCase().includes(q) ||
        (item.sellerName || "").toLowerCase().includes(q) ||
        (item.sellerPhone || "").toLowerCase().includes(q) ||
        (item.wilayaCode || "").toLowerCase().includes(q) ||
        (item.wilayaNameFr || "").toLowerCase().includes(q) ||
        (item.wilayaNameAr || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "PRICE_ASC") return (a.netPrice || 0) - (b.netPrice || 0);
      if (sortBy === "PRICE_DESC") return (b.netPrice || 0) - (a.netPrice || 0);
      if (sortBy === "COMMISSION_DESC")
        return (b.commission || 0) - (a.commission || 0);
      if (sortBy === "SEATS_DESC")
        return (b.availableSeats || 0) - (a.availableSeats || 0);
      if (sortBy === "DEPARTURE_ASC") {
        const ta = a.departureDate
          ? new Date(a.departureDate).getTime()
          : Number.MAX_SAFE_INTEGER;
        const tb = b.departureDate
          ? new Date(b.departureDate).getTime()
          : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      }
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });
  }, [
    listings,
    searchQuery,
    wilayaFilter,
    categoryFilter,
    onlyAvailable,
    sortBy,
  ]);

  const filteredPurchases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return myPurchases;
    return myPurchases.filter(
      (p) =>
        (p.listingTitle || "").toLowerCase().includes(q) ||
        (p.sellerName || "").toLowerCase().includes(q) ||
        (p.meta?.contractNumber || "").toLowerCase().includes(q)
    );
  }, [myPurchases, searchQuery]);

  const filteredSales = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mySales;
    return mySales.filter(
      (s) =>
        (s.listingTitle || "").toLowerCase().includes(q) ||
        (s.buyerName || "").toLowerCase().includes(q) ||
        (s.meta?.contractNumber || "").toLowerCase().includes(q)
    );
  }, [mySales, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    wilayaFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    onlyAvailable ||
    sortBy !== "NEWEST";

  const openEditModal = (item: any) => {
    setEditListing(item);
    setEditForm({
      title: item.title || "",
      category:
        item.category === "VOYAGE" || item.category === "QUOTA"
          ? item.category
          : "OMRA",
      wilayaCode: item.wilayaCode || "16",
      destination: item.destination || "",
      departureDate: toDateInput(item.departureDate),
      netPrice: Number(item.netPrice) || 0,
      suggestedPrice: Number(item.suggestedPrice) || 0,
      commission: Number(item.commission) || 0,
      totalSeats: Number(item.totalSeats) || 1,
      status: item.status === "FERME" ? "FERME" : "DISPONIBLE",
    });
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !destination.trim()) return;
    setSubmitting(true);
    const res = await createB2bListingAction({
      title,
      category,
      wilayaCode,
      destination,
      departureDate: departureDate || undefined,
      netPrice,
      suggestedPrice,
      commission,
      totalSeats,
    });
    setSubmitting(false);
    if (res.success) {
      setPublishOpen(false);
      setTitle("");
      setDestination("");
      setDepartureDate("");
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editListing) return;
    setSubmitting(true);
    const res = await updateB2bListingAction({
      listingId: editListing.id,
      title: editForm.title,
      category: editForm.category,
      wilayaCode: editForm.wilayaCode,
      destination: editForm.destination,
      departureDate: editForm.departureDate || undefined,
      netPrice: editForm.netPrice,
      suggestedPrice: editForm.suggestedPrice || undefined,
      commission: editForm.commission,
      totalSeats: editForm.totalSeats,
      status: editForm.status,
    });
    setSubmitting(false);
    if (res.success) {
      setEditListing(null);
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteListing) return;
    setSubmitting(true);
    const res = await deleteB2bListingAction(deleteListing.id);
    setSubmitting(false);
    if (res.success) {
      setDeleteListing(null);
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleBookSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingListing) return;
    setSubmitting(true);
    const res = await bookB2bSeatsAction({
      listingId: bookingListing.id,
      seatsCount,
      passengers: orderPassengers,
      notes: orderNotes,
    });
    setSubmitting(false);
    if (res.success) {
      setBookingListing(null);
      setSeatsCount(1);
      setOrderPassengers("");
      setOrderNotes("");
      setTab("orders");
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleAcceptOrder = async (orderId: string) => {
    if (
      !confirm(
        tr(
          "Accepter cette demande ? Les places seront déduites et le Contrat B2B officiel sera généré entre les 2 agences.",
          "هل توافق على هذا الطلب؟ سيتم خصم المقاعد وإنشاء عقد B2B رسمي بين الوكالتين.",
          "Accept this request? Seats will be deducted and the official B2B contract will be generated between both agencies."
        )
      )
    ) {
      return;
    }
    setSubmitting(true);
    const res = await respondB2bOrderAction({ orderId, decision: "ACCEPT" });
    setSubmitting(false);
    if (res.success) {
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleRejectOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectOrder) return;
    setSubmitting(true);
    const res = await respondB2bOrderAction({
      orderId: rejectOrder.id,
      decision: "REJECT",
      reasonOrNote: rejectReason,
    });
    setSubmitting(false);
    if (res.success) {
      setRejectOrder(null);
      setRejectReason("");
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleCancelMyRequest = async (orderId: string) => {
    if (
      !confirm(
        tr(
          "Annuler cette demande en attente ?",
          "هل تريد إلغاء هذا الطلب المعلّق؟",
          "Cancel this pending request?"
        )
      )
    )
      return;
    setSubmitting(true);
    const res = await cancelPendingB2bOrderAction(orderId);
    setSubmitting(false);
    if (res.success) {
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentOrder) return;
    setSubmitting(true);
    const res = await updateB2bOrderPaymentAction({
      orderId: paymentOrder.id,
      paidAmount: payAmount,
      paymentMethod: payMethod,
      paymentRef: payRef,
    });
    setSubmitting(false);
    if (res.success) {
      setPaymentOrder(null);
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  // IMPRESSION CONTRAT B2B A4 ISOLÉE (TOUJOURS BLANC PUR EN MODE SOMBRE + TRILINGUE)
  const triggerPrintContract = (order: any) => {
    const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n || 0);
    const alignStart = isAr ? "right" : "left";
    const alignEnd = isAr ? "left" : "right";

    const acceptedDate = new Date(
      order.meta?.acceptedAt || order.createdAt
    ).toLocaleString(dateLocale, {
      dateStyle: "short",
      timeStyle: "short",
    });

    const createdDate = new Date(order.createdAt).toLocaleString(dateLocale, {
      dateStyle: "short",
      timeStyle: "short",
    });

    const departureStr = order.listingDepartureDate
      ? new Date(order.listingDepartureDate).toLocaleDateString(dateLocale)
      : tr("Selon programme", "حسب البرنامج", "Per schedule");

    const paidAmt = Number(order.meta?.paidAmount) || 0;
    const balanceDue = Math.max(0, (Number(order.totalAmount) || 0) - paidAmt);

    const paymentStatusText =
      order.meta?.paymentStatus === "PAYE"
        ? tr("PAYÉ", "مدفوع", "PAID")
        : order.meta?.paymentStatus === "ACOMPTE"
        ? tr("ACOMPTE", "تسبيق", "DEPOSIT")
        : tr("NON PAYÉ", "غير مدفوع", "UNPAID");

    const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(order.meta?.contractNumber || order.id)} — B2B</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root, html, body {
      color-scheme: light only !important;
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: #0f172a !important;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11.5px;
      line-height: 1.5;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 16px;
      gap: 12px;
    }
    .eyebrow { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; margin: 0; }
    .header h1 { margin: 4px 0 2px 0; font-size: 19px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .muted { color: #475569; font-size: 10.5px; margin: 2px 0 0 0; }
    .end { text-align: ${alignEnd}; }
    .mono { font-family: "Courier New", monospace; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
    .box { border: 1px solid #94a3b8; border-radius: 6px; padding: 11px 13px; background: #ffffff; }
    .box-soft { border: 1px solid #cbd5e1; border-radius: 6px; padding: 11px 13px; background: #f8fafc; }
    .box-label { font-size: 9.5px; font-weight: 900; text-transform: uppercase; color: #475569; margin: 0 0 4px 0; }
    .party-name { font-size: 13.5px; font-weight: 900; color: #0f172a; margin: 0 0 4px 0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 11px; }
    th, td { border: 1px solid #94a3b8; padding: 8px 9px; text-align: ${alignStart}; color: #0f172a; background: #ffffff; }
    th { background: #e2e8f0 !important; font-weight: 800; text-transform: uppercase; font-size: 10px; }
    .center { text-align: center; }
    .bold { font-weight: 800; }
    .row { display: flex; justify-content: space-between; margin: 4px 0; gap: 8px; }
    .border-top { border-top: 1px solid #cbd5e1; padding-top: 6px; margin-top: 6px; }
    .clauses { border: 1px solid #94a3b8; border-radius: 6px; padding: 12px 14px; margin-bottom: 20px; font-size: 10.5px; background: #ffffff; }
    .clauses p { margin: 5px 0; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 14px; page-break-inside: avoid; break-inside: avoid; }
    .sig-box { border: 1px dashed #64748b; border-radius: 6px; padding: 12px; height: 105px; display: flex; flex-direction: column; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <p class="eyebrow">${tr("Convention & Bon d'Engagement Inter-Agences (B2B)", "اتفاقية والتزام تجاري بين الوكالات (B2B)", "Inter-Agency Commercial Agreement (B2B)")}</p>
      <h1>${tr("CONTRAT D'ALLOTEMENT B2B", "عقد حصص ومقاعد B2B", "B2B ALLOTMENT CONTRACT")}</h1>
      <p class="muted">${tr("Émis via la plateforme SAFAR.PRO • Preuve commerciale horodatée", "صادر عبر منصة SAFAR.PRO • إثبات تجاري مؤرّخ", "Issued via SAFAR.PRO • Timestamped commercial proof")}</p>
    </div>
    <div class="end">
      <div class="mono bold" style="font-size:13px;" dir="ltr">${escapeHtml(order.meta?.contractNumber || order.id)}</div>
      <div class="mono muted" dir="ltr">${tr("Code Vérif.", "رمز التحقق", "Verif. Code")} : ${escapeHtml(order.meta?.verificationCode || "VERIFIE")}</div>
      <div class="muted">${tr("Confirmé le", "تاريخ التأكيد", "Confirmed on")} : <span dir="ltr">${escapeHtml(acceptedDate)}</span></div>
    </div>
  </div>

  <div class="grid-2">
    <div class="box">
      <p class="box-label">${tr("1. Agence Vendeuse (Fournisseur d'allotement)", "1. الوكالة البائعة (المزوّد بالمقاعد)", "1. Selling Agency (Allotment Provider)")}</p>
      <p class="party-name">${escapeHtml(order.sellerName)}</p>
      ${order.sellerPhone ? `<p style="margin:2px 0;">${tr("Tél", "الهاتف", "Tel")} : <span dir="ltr">${escapeHtml(order.sellerPhone)}</span></p>` : ""}
      ${order.sellerAddress ? `<p style="margin:2px 0;">${tr("Adresse", "العنوان", "Address")} : ${escapeHtml(order.sellerAddress)}</p>` : ""}
      ${order.listingWilaya ? `<p style="margin:2px 0;">${tr("Wilaya", "الولاية", "Province")} : ${escapeHtml(order.listingWilaya)}</p>` : ""}
    </div>

    <div class="box">
      <p class="box-label">${tr("2. Agence Acheteuse (Partenaire Revendeur)", "2. الوكالة المشترية (الشريك الموزّع)", "2. Buying Agency (Partner Reseller)")}</p>
      <p class="party-name">${escapeHtml(order.buyerName)}</p>
      ${order.buyerPhone ? `<p style="margin:2px 0;">${tr("Tél", "الهاتف", "Tel")} : <span dir="ltr">${escapeHtml(order.buyerPhone)}</span></p>` : ""}
      ${order.buyerAddress ? `<p style="margin:2px 0;">${tr("Adresse", "العنوان", "Address")} : ${escapeHtml(order.buyerAddress)}</p>` : ""}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>${tr("Prestation / Programme", "الخدمة / البرنامج", "Service / Program")}</th>
        <th class="center">${tr("Départ", "تاريخ الذهاب", "Departure")}</th>
        <th class="center">${tr("Places", "المقاعد", "Seats")}</th>
        <th class="end">${tr("Tarif Net / Place", "السعر الصافي / مقعد", "Net Price / Seat")}</th>
        <th class="end">${tr("Total Net", "الإجمالي الصافي", "Net Total")} (${currency})</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="bold">
          [${escapeHtml(categoryLabel(order.listingCategory))}] ${escapeHtml(order.listingTitle)}<br/>
          <span style="font-weight:400; color:#475569;">${tr("Destination", "الوجهة", "Destination")} : ${escapeHtml(order.listingDestination)}</span>
        </td>
        <td class="center" dir="ltr">${escapeHtml(departureStr)}</td>
        <td class="center bold">${order.seatsCount}</td>
        <td class="end">${fmt(order.unitPrice)} ${currency}</td>
        <td class="end bold">${fmt(order.totalAmount)} ${currency}</td>
      </tr>
    </tbody>
  </table>

  <div class="grid-2">
    <div class="box-soft">
      <p class="box-label">${tr("Passagers & Remarques", "المسافرون والملاحظات", "Passengers & Remarks")}</p>
      <p style="margin:4px 0;"><strong>${tr("Passagers", "المسافرون", "Passengers")} :</strong> ${escapeHtml(order.meta?.passengers || tr("À communiquer avant émission", "يُرسل قبل الإصدار", "To be shared before issuance"))}</p>
      ${order.meta?.buyerNotes ? `<p style="margin:4px 0;"><strong>${tr("Notes acheteur", "ملاحظات المشتري", "Buyer notes")} :</strong> ${escapeHtml(order.meta.buyerNotes)}</p>` : ""}
    </div>

    <div class="box">
      <div class="row bold" style="font-size:12.5px;">
        <span>${tr("TOTAL NET DÛ AU VENDEUR :", "الإجمالي الصافي المستحق للبائع :", "NET TOTAL DUE TO SELLER:")}</span>
        <span>${fmt(order.totalAmount)} ${currency}</span>
      </div>
      <div class="row">
        <span>${tr("Commission indicative acheteur :", "عمولة الوكالة المشترية :", "Estimated buyer commission:")}</span>
        <span>${fmt(order.commission || 0)} ${currency}</span>
      </div>
      <div class="row border-top">
        <span>${tr("Montant réglé confirmé :", "المبلغ المدفوع المؤكّد :", "Confirmed paid amount:")}</span>
        <span class="bold">${fmt(paidAmt)} ${currency} (${escapeHtml(paymentStatusText)})</span>
      </div>
      <div class="row bold">
        <span>${tr("Reste à régler :", "المبلغ المتبقي :", "Remaining balance:")}</span>
        <span>${fmt(balanceDue)} ${currency}</span>
      </div>
      ${order.meta?.paymentRef ? `<p class="muted" style="margin-top:6px;">${tr("Réf. paiement", "مرجع الدفع", "Payment ref")} : ${escapeHtml(paymentMethodLabel(order.meta.paymentMethod || ""))} — ${escapeHtml(order.meta.paymentRef)}</p>` : ""}
    </div>
  </div>

  <div class="clauses">
    <p class="box-label" style="font-size:10.5px; color:#0f172a; margin-bottom:6px;">${tr("Clauses d'Engagement & Sécurité Mutuelle", "بنود الالتزام والضمان المتبادل", "Mutual Commitment & Protection Clauses")}</p>
    <p><strong>${tr("1. Garantie d'allotement :", "1. ضمان المقاعد :", "1. Allotment Guarantee:")}</strong> ${tr(
      `L'agence vendeuse s'engage à garantir la disponibilité ferme des ${order.seatsCount} place(s) confirmées au tarif net convenu ci-dessus dès validation numérique du présent contrat.`,
      `تلتزم الوكالة البائعة بضمان توفر ${order.seatsCount} مقعد(مقاعد) مؤكدة بالسعر الصافي المتفق عليه أعلاه فور المصادقة الرقمية على هذا العقد.`,
      `The selling agency guarantees firm availability of the ${order.seatsCount} confirmed seat(s) at the agreed net rate upon digital approval of this contract.`
    )}</p>
    <p><strong>${tr("2. Engagement de règlement :", "2. التزام التسديد :", "2. Payment Commitment:")}</strong> ${tr(
      "L'agence acheteuse s'engage à régler le montant net convenu selon les modalités arrêtées entre les deux parties et à transmettre la liste nominative complète des passagers dans les délais requis.",
      "تلتزم الوكالة المشترية بتسديد المبلغ الصافي المتفق عليه حسب الشروط المحددة بين الطرفين، وإرسال القائمة الاسمية الكاملة للمسافرين في الآجال المطلوبة.",
      "The buying agency commits to settling the agreed net amount under the mutually agreed payment terms and providing the complete passenger list on time."
    )}</p>
    <p><strong>${tr("3. Confidentialité & Non-contournement :", "3. السرية وعدم الالتفاف :", "3. Confidentiality & Non-Circumvention:")}</strong> ${tr(
      "L'agence vendeuse s'interdit de démarcher directement les clients finaux apportés par l'agence acheteuse.",
      "تلتزم الوكالة البائعة بعدم التواصل المباشر أو استقطاب الزبائن النهائيين التابعين للوكالة المشترية.",
      "The selling agency agrees not to directly solicit or bypass end clients brought by the buying agency."
    )}</p>
    <p><strong>${tr("4. Preuve numérique :", "4. الإثبات الرقمي :", "4. Digital Proof:")}</strong> ${tr(
      `La demande (${createdDate}) et l'acceptation (${acceptedDate}) sont horodatées dans le système sous la référence ${order.meta?.contractNumber || order.id} (${order.meta?.verificationCode || "VERIFIE"}).`,
      `الطلب (${createdDate}) والموافقة (${acceptedDate}) مسجلان ومؤرخان في النظام تحت المرجع ${order.meta?.contractNumber || order.id} (${order.meta?.verificationCode || "VERIFIE"}).`,
      `The request (${createdDate}) and acceptance (${acceptedDate}) are timestamped in the system under reference ${order.meta?.contractNumber || order.id} (${order.meta?.verificationCode || "VERIFIE"}).`
    )}</p>
  </div>

  <div class="sigs">
    <div class="sig-box">
      <div class="bold" style="font-size:10.5px; text-transform:uppercase;">${tr("Cachet & Signature — Agence Vendeuse", "ختم وتوقيع — الوكالة البائعة", "Stamp & Signature — Selling Agency")}</div>
      <div class="muted">${escapeHtml(order.sellerName)}</div>
    </div>
    <div class="sig-box">
      <div class="bold" style="font-size:10.5px; text-transform:uppercase;">${tr("Cachet & Signature — Agence Acheteuse", "ختم وتوقيع — الوكالة المشترية", "Stamp & Signature — Buying Agency")}</div>
      <div class="muted">${escapeHtml(order.buyerName)}</div>
    </div>
  </div>
</body>
</html>`;

    printIsolatedHtml(html);
  };

  const renderOrderStatusBadge = (status: string) => {
    if (status === "CONFIRME") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />{" "}
          {tr("Contrat Confirmé", "عقد مؤكد", "Contract Confirmed")}
        </span>
      );
    }
    if (status === "EN_ATTENTE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <Clock className="w-3.5 h-3.5" />{" "}
          {tr("En attente validation", "بانتظار الموافقة", "Pending approval")}
        </span>
      );
    }
    if (status === "REFUSE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
          <XCircle className="w-3.5 h-3.5" />{" "}
          {tr("Refusée", "مرفوض", "Rejected")}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 dark:bg-slate-800 text-slate-500">
        <Ban className="w-3.5 h-3.5" /> {tr("Annulée", "ملغى", "Cancelled")}
      </span>
    );
  };

  const renderPaymentBadge = (meta: any) => {
    if (meta?.paymentStatus === "PAYE") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          {tr("PAYÉ", "مدفوع", "PAID")}
        </span>
      );
    }
    if (meta?.paymentStatus === "ACOMPTE") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-600 dark:text-amber-400">
          {tr("ACOMPTE", "تسبيق", "DEPOSIT")} (
          {new Intl.NumberFormat("fr-DZ").format(meta.paidAmount)} {currency})
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-500">
        {tr("EN ATTENTE PAIEMENT", "بانتظار الدفع", "AWAITING PAYMENT")}
      </span>
    );
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
            {tr(
              "Réseau National 58 Wilayas & Contrats B2B",
              "الشبكة الوطنية 58 ولاية وعقود B2B",
              "National 58-Province Network & B2B Contracts"
            )}
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            {tr(
              "B2B Marketplace & Allotements",
              "سوق الوكالات B2B وتبادل المقاعد",
              "B2B Marketplace & Allotments"
            )}
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            {tr(
              "Publie par wilaya, valide chaque demande partenaire avec notification et génère un contrat PDF officiel.",
              "انشر عروضك حسب الولاية، صادق على طلبات الوكالات الشريكة مع الإشعارات وأنشئ عقد PDF رسمياً.",
              "Publish by province, approve partner requests with notifications, and generate official PDF contracts."
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 shadow-lg transition-all"
          >
            <Plus className="w-5 h-5" />{" "}
            {tr(
              "Publier des Places B2B",
              "نشر مقاعد B2B",
              "Publish B2B Seats"
            )}
          </button>
        </div>
      </div>

      {/* ALERTE DEMANDES EN ATTENTE D'APPROBATION */}
      {pendingIncoming.length > 0 && (
        <div className="p-4 md:p-5 rounded-3xl bg-amber-500/15 border border-amber-500/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-400 text-slate-950">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="font-black text-sm text-amber-900 dark:text-amber-300">
                {tr(
                  `${pendingIncoming.length} demande(s) de réservation B2B attendent votre validation !`,
                  `${pendingIncoming.length} طلب(طلبات) حجز B2B بانتظار موافقتك!`,
                  `${pendingIncoming.length} B2B booking request(s) awaiting your approval!`
                )}
              </p>
              <p className="text-xs font-bold text-amber-800/80 dark:text-amber-200/80">
                {tr(
                  "Acceptez pour verrouiller les places et générer le contrat légal, ou refusez avec un motif.",
                  "اقبل الطلب لتأكيد المقاعد وإنشاء العقد الرسمي، أو ارفض مع ذكر السبب.",
                  "Accept to lock seats and generate the official contract, or reject with a reason."
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab("requests")}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs whitespace-nowrap"
          >
            {tr("Voir les demandes", "عرض الطلبات", "View requests")} (
            {pendingIncoming.length})
          </button>
        </div>
      )}

      {/* STATS B2B */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Handshake className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              {tr("Offres B2B Actives", "عروض B2B النشطة", "Active B2B Offers")}
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white">
              {filteredListings.length} / {listings.length}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              {tr(
                "Volume Ventes Confirmées",
                "حجم المبيعات المؤكدة",
                "Confirmed Sales Volume"
              )}
            </p>
            <p className="text-2xl font-black text-emerald-600">
              {new Intl.NumberFormat("fr-DZ").format(confirmedSalesVolume)}{" "}
              {currency}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              {tr(
                "Commissions Confirmées",
                "العمولات المؤكدة",
                "Confirmed Commissions"
              )}
            </p>
            <p className="text-2xl font-black text-indigo-600">
              {new Intl.NumberFormat("fr-DZ").format(confirmedCommissionEarned)}{" "}
              {currency}
            </p>
          </div>
        </div>
      </div>

      {/* ONGLETS */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("catalog")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm ${
            tab === "catalog"
              ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          {tr("Offres & Places", "العروض والمقاعد", "Offers & Seats")} (
          {filteredListings.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("requests")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm inline-flex items-center gap-2 ${
            tab === "requests"
              ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          {tr("Demandes à Valider", "طلبات بانتظار الموافقة", "Requests to Approve")}
          {pendingIncoming.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-rose-500 text-white">
              {pendingIncoming.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm ${
            tab === "orders"
              ? "bg-slate-900 text-white dark:bg-indigo-500 dark:text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          {tr(
            "Contrats, Achats & Ventes",
            "العقود، المشتريات والمبيعات",
            "Contracts, Purchases & Sales"
          )}{" "}
          ({myPurchases.length + mySales.length})
        </button>
      </div>

      {/* BARRE DE RECHERCHE AVANCÉE, WILAYA, CATÉGORIE & TRI */}
      {tab !== "requests" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl space-y-3 shadow-sm">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  tab === "orders"
                    ? tr(
                        "Rechercher par N° contrat, offre ou agence partenaire...",
                        "ابحث برقم العقد، العرض أو الوكالة الشريكة...",
                        "Search by contract no., offer, or partner agency..."
                      )
                    : tr(
                        "Rechercher une offre, destination, wilaya (ex: Alger, Batna, 31), agence...",
                        "ابحث عن عرض، وجهة، ولاية (مثال: الجزائر، باتنة، 31) أو وكالة...",
                        "Search an offer, destination, province (e.g. Algiers, Oran, 31), agency..."
                      )
                }
                className="w-full ps-10 pe-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute end-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {tab === "catalog" && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <MapIcon className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                  <select
                    value={wilayaFilter}
                    onChange={(e) => setWilayaFilter(e.target.value)}
                    className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none max-w-[175px]"
                  >
                    <option value="ALL">
                      {tr("Toutes les wilayas (58)", "كل الولايات (58)", "All provinces (58)")}
                    </option>
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} - {isAr ? w.nameAr : `${w.nameFr} (${w.nameAr})`}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as any)}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-amber-500"
                >
                  <option value="ALL">
                    {tr("Toutes catégories", "كل الفئات", "All categories")}
                  </option>
                  <option value="OMRA">{categoryLabel("OMRA")}</option>
                  <option value="VOYAGE">{categoryLabel("VOYAGE")}</option>
                  <option value="QUOTA">{categoryLabel("QUOTA")}</option>
                </select>

                <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <ArrowUpDown className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
                  >
                    <option value="NEWEST">
                      {tr("Trier : Plus récentes", "الترتيب : الأحدث", "Sort: Newest")}
                    </option>
                    <option value="PRICE_ASC">
                      {tr("Prix net : croissant", "السعر الصافي : تصاعدي", "Net price: Low to High")}
                    </option>
                    <option value="PRICE_DESC">
                      {tr("Prix net : décroissant", "السعر الصافي : تنازلي", "Net price: High to Low")}
                    </option>
                    <option value="COMMISSION_DESC">
                      {tr("Meilleure commission", "أعلى عمولة", "Highest commission")}
                    </option>
                    <option value="DEPARTURE_ASC">
                      {tr("Départ le plus proche", "الأقرب انطلاقاً", "Earliest departure")}
                    </option>
                    <option value="SEATS_DESC">
                      {tr("Plus de places libres", "أكثر مقاعد متاحة", "Most seats available")}
                    </option>
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyAvailable}
                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                    className="w-3.5 h-3.5 accent-amber-500"
                  />
                  {tr("Dispo uniquement", "المتاح فقط", "Available only")}
                </label>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setWilayaFilter("ALL");
                      setCategoryFilter("ALL");
                      setOnlyAvailable(false);
                      setSortBy("NEWEST");
                    }}
                    className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />{" "}
                    {tr("Réinitialiser", "إعادة ضبط", "Reset")}
                  </button>
                )}
              </div>
            )}
          </div>

          {tab === "catalog" && activeWilayas.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-black uppercase text-slate-400 me-1">
                {tr("Wilayas actives :", "الولايات النشطة :", "Active provinces:")}
              </span>
              <button
                type="button"
                onClick={() => setWilayaFilter("ALL")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                  wilayaFilter === "ALL"
                    ? "bg-amber-400 text-slate-950"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {tr("Toutes", "الكل", "All")}
              </button>
              {activeWilayas.map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() =>
                    setWilayaFilter(wilayaFilter === code ? "ALL" : code)
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                    wilayaFilter === code
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 1 : CATALOGUE B2B */}
      {tab === "catalog" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredListings.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 font-bold">
              {listings.length === 0
                ? tr(
                    "Aucune place publiée sur le B2B Marketplace pour le moment.",
                    "لا توجد مقاعد منشورة في سوق الوكالات حالياً.",
                    "No seats published on the B2B Marketplace yet."
                  )
                : tr(
                    "Aucune offre B2B ne correspond à votre recherche ou à cette wilaya.",
                    "لا توجد عروض B2B مطابقة لبحثك أو لهذه الولاية.",
                    "No B2B offers match your search or selected province."
                  )}
            </div>
          ) : (
            filteredListings.map((item) => {
              const isOwn = item.sellerAgencyId === currentAgencyId;
              const isClosed = item.status === "FERME";
              const wilayaDisplay =
                isAr && item.wilayaCode && item.wilayaNameAr
                  ? `${item.wilayaCode} - ${item.wilayaNameAr}`
                  : item.wilayaLabel;

              return (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-slate-900 rounded-[2rem] p-6 border transition-all shadow-sm flex flex-col justify-between gap-5 ${
                    isClosed
                      ? "border-slate-300 dark:border-slate-800 opacity-75"
                      : "border-slate-200 dark:border-slate-800 hover:border-amber-500/60"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                          {categoryLabel(item.category)}
                        </span>
                        {wilayaDisplay && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                            <MapIcon className="w-3 h-3" /> {wilayaDisplay}
                          </span>
                        )}
                        {isClosed && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-500/15 text-rose-500">
                            {tr("FERMÉ", "مغلق", "CLOSED")}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs font-black ${
                          item.availableSeats > 0 && !isClosed
                            ? "text-emerald-600"
                            : "text-rose-500"
                        }`}
                      >
                        {item.availableSeats} / {item.totalSeats}{" "}
                        {tr("libres", "شاغر", "left")}
                      </span>
                    </div>

                    <h3 className="text-xl font-black text-slate-900 dark:text-white">
                      {item.title}
                    </h3>

                    <div className="space-y-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                      <p className="flex items-center gap-1.5 flex-wrap">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                        <span>{item.destination}</span>
                        <span>•</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {item.sellerName}
                        </strong>
                        {item.sellerConfirmedDeals > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full">
                            <BadgeCheck className="w-3 h-3" />{" "}
                            {item.sellerConfirmedDeals}{" "}
                            {tr("contrat(s)", "عقد", "deal(s)")}
                          </span>
                        )}
                      </p>
                      {item.departureDate && (
                        <p className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                          <span>
                            {tr("Départ", "الذهاب", "Departure")} :{" "}
                            <span dir="ltr">
                              {new Date(item.departureDate).toLocaleDateString(
                                dateLocale
                              )}
                            </span>
                          </span>
                        </p>
                      )}
                      {item.sellerPhone && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                          <span dir="ltr">{item.sellerPhone}</span>
                        </p>
                      )}
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-1 text-xs font-bold">
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          {tr("Tarif Net Agence :", "السعر الصافي للوكالة :", "Net Agency Rate:")}
                        </span>
                        <span className="font-black text-slate-900 dark:text-white">
                          {new Intl.NumberFormat("fr-DZ").format(item.netPrice)}{" "}
                          {currency}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          {tr("Commission / Marge :", "العمولة / الهامش :", "Commission / Margin:")}
                        </span>
                        <span className="font-black text-emerald-600">
                          +
                          {new Intl.NumberFormat("fr-DZ").format(
                            item.commission || 0
                          )}{" "}
                          {currency} / {tr("place", "مقعد", "seat")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOwn ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-black text-center">
                        {tr("Votre publication", "عرضك المنشور", "Your listing")}
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title={tr("Modifier l'offre", "تعديل العرض", "Edit offer")}
                        className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteListing(item)}
                        title={tr("Supprimer l'offre", "حذف العرض", "Delete offer")}
                        className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={item.availableSeats <= 0 || isClosed}
                      onClick={() => {
                        setSeatsCount(1);
                        setOrderPassengers("");
                        setOrderNotes("");
                        setBookingListing(item);
                      }}
                      className="w-full py-3 bg-slate-900 hover:bg-emerald-600 disabled:opacity-40 text-white font-black rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {isClosed
                        ? tr("Offre Fermée", "العرض مغلق", "Offer Closed")
                        : item.availableSeats > 0
                        ? tr(
                            "Demander une Réservation + Contrat",
                            "طلب حجز + عقد B2B",
                            "Request Booking + Contract"
                          )
                        : tr("Complet", "مكتمل", "Sold Out")}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ONGLET 2 : FILE DE VALIDATION VENDEUR */}
      {tab === "requests" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />{" "}
            {tr(
              "Demandes reçues en attente de votre accord",
              "الطلبات الواردة بانتظار موافقتك",
              "Incoming requests awaiting approval"
            )}{" "}
            ({pendingIncoming.length})
          </h3>

          {pendingIncoming.length === 0 ? (
            <p className="text-sm text-slate-400 font-bold py-10 text-center">
              {tr(
                "Aucune demande en attente pour le moment.",
                "لا توجد طلبات معلقة حالياً.",
                "No pending requests at the moment."
              )}
            </p>
          ) : (
            <div className="space-y-4">
              {pendingIncoming.map((req) => (
                <div
                  key={req.id}
                  className="p-5 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-500/5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
                >
                  <div className="space-y-1.5 text-xs font-bold">
                    <div className="flex flex-wrap items-center gap-2">
                      {renderOrderStatusBadge(req.status)}
                      <span className="text-slate-400">
                        {tr("Reçue le", "ورد بتاريخ", "Received on")}{" "}
                        <span dir="ltr">
                          {new Date(req.createdAt).toLocaleString(dateLocale, {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      </span>
                    </div>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">
                      {req.buyerName}{" "}
                      {req.buyerPhone ? (
                        <span dir="ltr">({req.buyerPhone})</span>
                      ) : (
                        ""
                      )}{" "}
                      — {req.listingTitle}
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300">
                      {tr("Demande", "الطلب", "Request")} :{" "}
                      <strong className="text-amber-600">
                        {req.seatsCount} {tr("place(s)", "مقعد", "seat(s)")}
                      </strong>{" "}
                      • {tr("Total Net", "الإجمالي الصافي", "Net Total")} :{" "}
                      <strong>
                        {new Intl.NumberFormat("fr-DZ").format(req.totalAmount)}{" "}
                        {currency}
                      </strong>
                    </p>
                    {req.meta?.passengers && (
                      <p className="text-slate-600 dark:text-slate-300">
                        {tr("Passagers", "المسافرون", "Passengers")} :{" "}
                        {req.meta.passengers}
                      </p>
                    )}
                    {req.meta?.buyerNotes && (
                      <p className="text-slate-500">
                        {tr("Note agence", "ملاحظة الوكالة", "Agency note")} :{" "}
                        {req.meta.buyerNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                    {req.buyerPhone && (
                      <a
                        href={buildWhatsappUrl(
                          req.buyerPhone,
                          tr(
                            `Bonjour ${req.buyerName}, suite à votre demande B2B de ${req.seatsCount} place(s) sur "${req.listingTitle}"...`,
                            `السلام عليكم ${req.buyerName}، بخصوص طلبكم B2B لعدد ${req.seatsCount} مقعد على عرض "${req.listingTitle}"...`,
                            `Hello ${req.buyerName}, regarding your B2B request for ${req.seatsCount} seat(s) on "${req.listingTitle}"...`
                          )
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-black text-xs inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4" /> WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleAcceptOrder(req.id)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs inline-flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />{" "}
                      {tr(
                        "Accepter & Créer Contrat",
                        "قبول وإنشاء العقد",
                        "Accept & Create Contract"
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setRejectReason("");
                        setRejectOrder(req);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs inline-flex items-center gap-1.5"
                    >
                      <X className="w-4 h-4" />{" "}
                      {tr("Refuser", "رفض", "Reject")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 3 : CONTRATS, ACHATS & VENTES */}
      {tab === "orders" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* MES ACHATS / DEMANDES ENVOYÉES */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              {tr(
                "Mes Demandes & Contrats d'Achat",
                "طلباتي وعقود الشراء",
                "My Purchase Requests & Contracts"
              )}{" "}
              ({filteredPurchases.length})
            </h3>
            {filteredPurchases.length === 0 ? (
              <p className="text-sm text-slate-400 font-bold py-6 text-center">
                {tr(
                  "Aucune réservation B2B trouvée.",
                  "لا توجد حجوزات B2B.",
                  "No B2B bookings found."
                )}
              </p>
            ) : (
              filteredPurchases.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs font-bold"
                >
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="font-black text-sm text-slate-900 dark:text-white">
                      {p.listingTitle}
                    </span>
                    {renderOrderStatusBadge(p.status)}
                  </div>

                  {p.meta?.contractNumber && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-[11px] font-black px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-amber-600 dark:text-amber-400"
                      >
                        {p.meta.contractNumber}
                      </span>
                      {renderPaymentBadge(p.meta)}
                    </div>
                  )}

                  <p className="text-slate-500">
                    {tr("Vendeur", "البائع", "Seller")} :{" "}
                    <strong>{p.sellerName}</strong>{" "}
                    {p.sellerPhone ? (
                      <span dir="ltr">({p.sellerPhone})</span>
                    ) : (
                      ""
                    )}{" "}
                    • {p.seatsCount} {tr("place(s)", "مقعد", "seat(s)")}
                  </p>
                  <p className="text-slate-800 dark:text-slate-200">
                    {tr("Total Net", "الإجمالي الصافي", "Net Total")} :{" "}
                    {new Intl.NumberFormat("fr-DZ").format(p.totalAmount)}{" "}
                    {currency} • {tr("Commission", "العمولة", "Commission")} :{" "}
                    <span className="text-emerald-600">
                      +{new Intl.NumberFormat("fr-DZ").format(p.commission)}{" "}
                      {currency}
                    </span>
                  </p>

                  {p.status === "REFUSE" && p.meta?.rejectionReason && (
                    <p className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300">
                      {tr("Motif du refus", "سبب الرفض", "Rejection reason")} :{" "}
                      {p.meta.rejectionReason}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {p.status === "CONFIRME" && (
                      <button
                        type="button"
                        onClick={() => triggerPrintContract(p)}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />{" "}
                        {tr("Contrat PDF", "عقد PDF", "Contract PDF")}
                      </button>
                    )}
                    {p.status === "EN_ATTENTE" && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleCancelMyRequest(p.id)}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-black text-xs"
                      >
                        {tr("Annuler la demande", "إلغاء الطلب", "Cancel request")}
                      </button>
                    )}
                    {p.sellerPhone && (
                      <a
                        href={buildWhatsappUrl(
                          p.sellerPhone,
                          tr(
                            `Bonjour ${p.sellerName}, concernant la commande B2B ${p.meta?.contractNumber || ""} sur "${p.listingTitle}" (${p.seatsCount} places)...`,
                            `السلام عليكم ${p.sellerName}، بخصوص طلب B2B رقم ${p.meta?.contractNumber || ""} على عرض "${p.listingTitle}" (${p.seatsCount} مقاعد)...`,
                            `Hello ${p.sellerName}, regarding B2B order ${p.meta?.contractNumber || ""} for "${p.listingTitle}" (${p.seatsCount} seats)...`
                          )
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-black text-xs inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* MES VENTES / DEMANDES REÇUES */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              {tr(
                "Ventes & Contrats Partenaires",
                "المبيعات وعقود الشركاء",
                "Partner Sales & Contracts"
              )}{" "}
              ({filteredSales.length})
            </h3>
            {filteredSales.length === 0 ? (
              <p className="text-sm text-slate-400 font-bold py-6 text-center">
                {tr("Aucune vente B2B trouvée.", "لا توجد مبيعات B2B.", "No B2B sales found.")}
              </p>
            ) : (
              filteredSales.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs font-bold"
                >
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="font-black text-sm text-slate-900 dark:text-white">
                      {s.listingTitle}
                    </span>
                    {renderOrderStatusBadge(s.status)}
                  </div>

                  {s.meta?.contractNumber && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-[11px] font-black px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-amber-600 dark:text-amber-400"
                      >
                        {s.meta.contractNumber}
                      </span>
                      {renderPaymentBadge(s.meta)}
                    </div>
                  )}

                  <p className="text-slate-500">
                    {tr("Acheteur", "المشتري", "Buyer")} :{" "}
                    <strong>{s.buyerName}</strong>{" "}
                    {s.buyerPhone ? (
                      <span dir="ltr">({s.buyerPhone})</span>
                    ) : (
                      ""
                    )}{" "}
                    • {s.seatsCount} {tr("place(s)", "مقعد", "seat(s)")}
                  </p>
                  <p className="text-emerald-600 font-black">
                    {tr("Montant Net", "المبلغ الصافي", "Net Amount")} :{" "}
                    {new Intl.NumberFormat("fr-DZ").format(s.totalAmount)}{" "}
                    {currency}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {s.status === "EN_ATTENTE" && (
                      <>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAcceptOrder(s.id)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />{" "}
                          {tr("Accepter", "قبول", "Accept")}
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            setRejectReason("");
                            setRejectOrder(s);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-black text-xs inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />{" "}
                          {tr("Refuser", "رفض", "Reject")}
                        </button>
                      </>
                    )}

                    {s.status === "CONFIRME" && (
                      <>
                        <button
                          type="button"
                          onClick={() => triggerPrintContract(s)}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />{" "}
                          {tr("Contrat PDF", "عقد PDF", "Contract PDF")}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPayAmount(s.meta?.paidAmount || s.totalAmount);
                            setPayMethod(
                              s.meta?.paymentMethod || "Virement / CCP"
                            );
                            setPayRef(s.meta?.paymentRef || "");
                            setPaymentOrder(s);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-black text-xs inline-flex items-center gap-1.5"
                        >
                          <Banknote className="w-3.5 h-3.5" />{" "}
                          {tr("Paiement", "الدفع", "Payment")}
                        </button>
                      </>
                    )}

                    {s.buyerPhone && (
                      <a
                        href={buildWhatsappUrl(
                          s.buyerPhone,
                          tr(
                            `Bonjour ${s.buyerName}, concernant le contrat B2B ${s.meta?.contractNumber || ""} sur "${s.listingTitle}"...`,
                            `السلام عليكم ${s.buyerName}، بخصوص عقد B2B رقم ${s.meta?.contractNumber || ""} على عرض "${s.listingTitle}"...`,
                            `Hello ${s.buyerName}, regarding B2B contract ${s.meta?.contractNumber || ""} for "${s.listingTitle}"...`
                          )
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-black text-xs inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL PUBLICATION OFFRE B2B */}
      {publishOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {tr(
                  "Publier des Places sur le Marketplace B2B",
                  "نشر مقاعد في سوق الوكالات B2B",
                  "Publish Seats on B2B Marketplace"
                )}
              </h3>
              <button
                type="button"
                onClick={() => setPublishOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePublish} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Titre *", "العنوان *", "Title *")}
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={tr(
                    "Ex: Allotement 10 Places Omra Janvier",
                    "مثال: حصة 10 مقاعد عمرة جانفي",
                    "e.g. 10-Seat January Umrah Allotment"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr(
                      "Wilaya de votre agence / départ *",
                      "ولاية الوكالة / الانطلاق *",
                      "Agency / Departure Province *"
                    )}
                  </label>
                  <select
                    required
                    value={wilayaCode}
                    onChange={(e) => setWilayaCode(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} - {isAr ? w.nameAr : `${w.nameFr} (${w.nameAr})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Catégorie", "الفئة", "Category")}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="OMRA">{categoryLabel("OMRA")}</option>
                    <option value="VOYAGE">{categoryLabel("VOYAGE")}</option>
                    <option value="QUOTA">{categoryLabel("QUOTA")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Destination *", "الوجهة *", "Destination *")}
                </label>
                <input
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder={tr(
                    "Ex: Makkah & Madinah / Istanbul / Tunisie",
                    "مثال: مكة والمدينة / إسطنبول / تونس",
                    "e.g. Makkah & Madinah / Istanbul / Tunisia"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Tarif Net (DA)", "السعر الصافي", "Net Rate (DA)")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={netPrice}
                    onChange={(e) => setNetPrice(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Commission (DA)", "العمولة", "Commission (DA)")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={commission}
                    onChange={(e) => setCommission(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Nb Places *", "عدد المقاعد *", "Seats *")}
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={totalSeats}
                    onChange={(e) => setTotalSeats(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Date de départ (optionnel)",
                    "تاريخ الذهاب (اختياري)",
                    "Departure date (optional)"
                  )}
                </label>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-slate-900 hover:bg-amber-400 hover:text-slate-950 text-white font-black rounded-xl transition-colors"
              >
                {submitting
                  ? tr("Publication...", "جاري النشر...", "Publishing...")
                  : tr("Publier sur le B2B", "نشر في سوق B2B", "Publish on B2B")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFIER OFFRE B2B */}
      {editListing && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {tr("Modifier l'Offre B2B", "تعديل عرض B2B", "Edit B2B Offer")}
              </h3>
              <button
                type="button"
                onClick={() => setEditListing(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Titre *", "العنوان *", "Title *")}
                </label>
                <input
                  required
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Wilaya", "الولاية", "Province")}
                  </label>
                  <select
                    value={editForm.wilayaCode}
                    onChange={(e) =>
                      setEditForm({ ...editForm, wilayaCode: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} - {isAr ? w.nameAr : w.nameFr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Statut", "الحالة", "Status")}
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        status: e.target.value as "DISPONIBLE" | "FERME",
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="DISPONIBLE">
                      {tr("DISPONIBLE (Ouvert)", "متاح (مفتوح)", "AVAILABLE (Open)")}
                    </option>
                    <option value="FERME">
                      {tr("FERMÉ (Clôturé)", "مغلق (مقفل)", "CLOSED")}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Catégorie", "الفئة", "Category")}
                  </label>
                  <select
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        category: e.target.value as any,
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="OMRA">{categoryLabel("OMRA")}</option>
                    <option value="VOYAGE">{categoryLabel("VOYAGE")}</option>
                    <option value="QUOTA">{categoryLabel("QUOTA")}</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Destination *", "الوجهة *", "Destination *")}
                  </label>
                  <input
                    required
                    value={editForm.destination}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        destination: e.target.value,
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Tarif Net (DA)", "السعر الصافي", "Net Rate")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.netPrice}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        netPrice: Number(e.target.value),
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Commission (DA)", "العمولة", "Commission")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.commission}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        commission: Number(e.target.value),
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Total Places *", "إجمالي المقاعد *", "Total Seats *")}
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editForm.totalSeats}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        totalSeats: Number(e.target.value),
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Date de départ", "تاريخ الذهاب", "Departure date")}
                </label>
                <input
                  type="date"
                  value={editForm.departureDate}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      departureDate: e.target.value,
                    })
                  }
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditListing(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
                >
                  {tr("Annuler", "إلغاء", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {tr("Enregistrer", "حفظ", "Save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SUPPRIMER OFFRE B2B */}
      {deleteListing && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-500/30 rounded-[2rem] p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/15 text-rose-500">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {tr(
                    "Supprimer cette offre B2B ?",
                    "حذف عرض B2B هذا؟",
                    "Delete this B2B offer?"
                  )}
                </h3>
                <p className="text-xs font-bold text-slate-500">
                  {deleteListing.title}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
              {tr(
                "Si aucun contrat confirmé n'est attaché à cette publication, elle sera retirée définitivement du marketplace.",
                "إذا لم يكن هناك عقد مؤكد مرتبط بهذا العرض، سيتم حذفه نهائياً من سوق الوكالات.",
                "If no confirmed contract is linked to this listing, it will be permanently removed from the marketplace."
              )}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteListing(null)}
                className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
              >
                {tr("Annuler", "إلغاء", "Cancel")}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {tr("Supprimer", "حذف", "Delete")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DEMANDE DE RÉSERVATION B2B */}
      {bookingListing && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-500" />{" "}
                {tr("Demande B2B", "طلب حجز B2B", "B2B Request")}
              </h3>
              <button
                type="button"
                onClick={() => setBookingListing(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-3 rounded-xl">
              {tr(
                `Votre demande sera notifiée immédiatement à ${bookingListing.sellerName}. Dès son acceptation, un Contrat B2B PDF officiel sera disponible pour les 2 agences.`,
                `سيصل إشعار فوري بطلبكم إلى وكالة ${bookingListing.sellerName}. فور الموافقة، سيصبح عقد B2B PDF الرسمي متاحاً للوكالتين.`,
                `Your request will immediately notify ${bookingListing.sellerName}. Once accepted, an official B2B PDF contract will be available to both agencies.`
              )}
            </p>

            <form onSubmit={handleBookSeats} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    `Nombre de places (Max : ${bookingListing.availableSeats})`,
                    `عدد المقاعد (الأقصى : ${bookingListing.availableSeats})`,
                    `Number of seats (Max: ${bookingListing.availableSeats})`
                  )}
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  max={bookingListing.availableSeats}
                  value={seatsCount}
                  onChange={(e) => setSeatsCount(Number(e.target.value))}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Noms des passagers / N° Passeports (recommandé)",
                    "أسماء المسافرين / أرقام الجوازات (موصى به)",
                    "Passenger names / Passport Nos. (recommended)"
                  )}
                </label>
                <textarea
                  rows={2}
                  value={orderPassengers}
                  onChange={(e) => setOrderPassengers(e.target.value)}
                  placeholder={tr(
                    "Ex: Benali Ahmed (P123456), Benali Sara...",
                    "مثال: بن علي أحمد (P123456)، بن علي سارة...",
                    "e.g. Ahmed Benali (P123456), Sara Benali..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Conditions / Remarques",
                    "الشروط / الملاحظات",
                    "Terms / Remarks"
                  )}
                </label>
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder={tr(
                    "Ex: Règlement par virement sous 24h...",
                    "مثال: الدفع عبر تحويل خلال 24 ساعة...",
                    "e.g. Bank transfer settlement within 24h..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs font-black space-y-1">
                <div className="flex justify-between">
                  <span>
                    {tr("Montant Net à régler :", "المبلغ الصافي للدفع :", "Net amount due:")}
                  </span>
                  <span>
                    {new Intl.NumberFormat("fr-DZ").format(
                      seatsCount * bookingListing.netPrice
                    )}{" "}
                    {currency}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>
                    {tr("Commission Estimée :", "العمولة المتوقعة :", "Estimated commission:")}
                  </span>
                  <span>
                    +
                    {new Intl.NumberFormat("fr-DZ").format(
                      seatsCount * (bookingListing.commission || 0)
                    )}{" "}
                    {currency}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl transition-colors"
              >
                {submitting
                  ? tr("Envoi en cours...", "جاري الإرسال...", "Sending...")
                  : tr(
                      "Envoyer la Demande de Réservation",
                      "إرسال طلب الحجز",
                      "Send Booking Request"
                    )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL REFUSER DEMANDE B2B */}
      {rejectOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-500/30 rounded-[2rem] p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {tr("Refuser la demande", "رفض الطلب", "Reject request")} —{" "}
                {rejectOrder.buyerName}
              </h3>
              <button
                type="button"
                onClick={() => setRejectOrder(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRejectOrderSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Motif du refus (envoyé en notification) *",
                    "سبب الرفض (يُرسل في إشعار) *",
                    "Rejection reason (sent as notification) *"
                  )}
                </label>
                <textarea
                  required
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder={tr(
                    "Ex: Allotement complet sur ce vol, merci de nous contacter pour la date suivante...",
                    "مثال: المقاعد مكتملة في هذه الرحلة، يرجى التواصل معنا للتاريخ القادم...",
                    "e.g. Allotment full for this flight, please contact us for the next date..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl text-sm"
              >
                {submitting
                  ? tr("Envoi...", "جاري الإرسال...", "Sending...")
                  : tr("Confirmer le Refus", "تأكيد الرفض", "Confirm Rejection")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SUIVI PAIEMENT CONTRAT B2B */}
      {paymentOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Banknote className="w-5 h-5 text-emerald-500" />{" "}
                {tr("Règlement Contrat", "تسوية العقد", "Contract Payment")}
              </h3>
              <button
                type="button"
                onClick={() => setPaymentOrder(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-bold text-slate-500">
              {tr("Contrat", "العقد", "Contract")} :{" "}
              <strong dir="ltr" className="font-mono text-amber-500">
                {paymentOrder.meta?.contractNumber}
              </strong>{" "}
              • {tr("Total Net", "الإجمالي الصافي", "Net Total")} :{" "}
              <strong>
                {new Intl.NumberFormat("fr-DZ").format(paymentOrder.totalAmount)}{" "}
                {currency}
              </strong>
            </p>

            <form onSubmit={handleSavePayment} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Montant total reçu (DA) *",
                    "إجمالي المبلغ المستلم (دج) *",
                    "Total amount received (DA) *"
                  )}
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Mode de règlement", "طريقة الدفع", "Payment method")}
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="Virement / CCP">
                    {paymentMethodLabel("Virement / CCP")}
                  </option>
                  <option value="BaridiMob">
                    {paymentMethodLabel("BaridiMob")}
                  </option>
                  <option value="Espèces">
                    {paymentMethodLabel("Espèces")}
                  </option>
                  <option value="Chèque certifié">
                    {paymentMethodLabel("Chèque certifié")}
                  </option>
                </select>
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Référence reçu / virement (preuve)",
                    "مرجع الوصل / التحويل (إثبات)",
                    "Receipt / transfer reference (proof)"
                  )}
                </label>
                <input
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder={tr(
                    "Ex: VIR-2026-8842 / Reçu CCP...",
                    "مثال: VIR-2026-8842 / وصل بريدي...",
                    "e.g. VIR-2026-8842 / Bank receipt..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-sm"
              >
                {submitting
                  ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                  : tr(
                      "Valider le Paiement sur le Contrat",
                      "تأكيد الدفع على العقد",
                      "Confirm Contract Payment"
                    )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}