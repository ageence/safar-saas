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
  FileCheck2,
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
  const [tab, setTab] = useState<"catalog" | "requests" | "orders">("catalog");
  const [publishOpen, setPublishOpen] = useState(false);
  const [editListing, setEditListing] = useState<any | null>(null);
  const [deleteListing, setDeleteListing] = useState<any | null>(null);
  const [bookingListing, setBookingListing] = useState<any | null>(null);
  const [rejectOrder, setRejectOrder] = useState<any | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<any | null>(null);
  const [contractOrder, setContractOrder] = useState<any | null>(null);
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
      if (item.wilayaCode && item.wilayaNameFr) {
        map[item.wilayaCode] = `${item.wilayaCode} - ${item.wilayaNameFr}`;
      }
    }
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [listings]);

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
        "Accepter cette demande ? Les places seront déduites et le Contrat B2B officiel sera généré entre les 2 agences."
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
    if (!confirm("Annuler cette demande en attente ?")) return;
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

  const triggerPrintContract = (order: any) => {
    setContractOrder(order);
    setTimeout(() => {
      window.print();
    }, 180);
  };

  const renderOrderStatusBadge = (status: string) => {
    if (status === "CONFIRME") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" /> Contrat Confirmé
        </span>
      );
    }
    if (status === "EN_ATTENTE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <Clock className="w-3.5 h-3.5" /> En attente validation
        </span>
      );
    }
    if (status === "REFUSE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
          <XCircle className="w-3.5 h-3.5" /> Refusée
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 dark:bg-slate-800 text-slate-500">
        <Ban className="w-3.5 h-3.5" /> Annulée
      </span>
    );
  };

  const renderPaymentBadge = (meta: any) => {
    if (meta?.paymentStatus === "PAYE") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          PAYÉ
        </span>
      );
    }
    if (meta?.paymentStatus === "ACOMPTE") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-600 dark:text-amber-400">
          ACOMPTE ({new Intl.NumberFormat("fr-DZ").format(meta.paidAmount)} DA)
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-500">
        EN ATTENTE PAIEMENT
      </span>
    );
  };

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #b2b-contract-print, #b2b-contract-print * { visibility: visible !important; }
          #b2b-contract-print {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #000000 !important;
            z-index: 99999 !important;
            padding: 28px !important;
          }
        }
      `}</style>

      {/* ====================================================== */}
      {/* 1. INTERFACE B2B MARKETPLACE (CACHÉE À L'IMPRESSION)   */}
      {/* ====================================================== */}
      <div className="print:hidden max-w-7xl mx-auto space-y-8 pb-20">
        {/* HEADER */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
              Module 6 • Réseau National 58 Wilayas & Contrats B2B
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              B2B Marketplace & Allotements
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              Publie par wilaya, valide chaque demande partenaire avec notification et génère un contrat PDF officiel.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setPublishOpen(true)}
              className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 shadow-lg transition-all"
            >
              <Plus className="w-5 h-5" /> Publier des Places B2B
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
                  {pendingIncoming.length} demande(s) de réservation B2B attendent votre validation !
                </p>
                <p className="text-xs font-bold text-amber-800/80 dark:text-amber-200/80">
                  Acceptez pour verrouiller les places et générer le contrat légal, ou refusez avec un motif.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab("requests")}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs whitespace-nowrap"
            >
              Voir les demandes ({pendingIncoming.length})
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
                Offres B2B Actives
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
                Volume Ventes Confirmées
              </p>
              <p className="text-2xl font-black text-emerald-600">
                {new Intl.NumberFormat("fr-DZ").format(confirmedSalesVolume)} DA
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-slate-400">
                Commissions Confirmées
              </p>
              <p className="text-2xl font-black text-indigo-600">
                {new Intl.NumberFormat("fr-DZ").format(confirmedCommissionEarned)}{" "}
                DA
              </p>
            </div>
          </div>
        </div>

        {/* ONGLETS */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab("catalog")}
            className={`px-5 py-2.5 rounded-xl font-black text-sm ${
              tab === "catalog"
                ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            }`}
          >
            Offres & Places ({filteredListings.length})
          </button>

          <button
            onClick={() => setTab("requests")}
            className={`px-5 py-2.5 rounded-xl font-black text-sm inline-flex items-center gap-2 ${
              tab === "requests"
                ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            }`}
          >
            Demandes à Valider
            {pendingIncoming.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-rose-500 text-white">
                {pendingIncoming.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setTab("orders")}
            className={`px-5 py-2.5 rounded-xl font-black text-sm ${
              tab === "orders"
                ? "bg-slate-900 text-white dark:bg-indigo-500 dark:text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            }`}
          >
            Contrats, Achats & Ventes ({myPurchases.length + mySales.length})
          </button>
        </div>

        {/* BARRE DE RECHERCHE AVANCÉE, WILAYA, CATÉGORIE & TRI */}
        {tab !== "requests" && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl space-y-3 shadow-sm">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    tab === "orders"
                      ? "Rechercher par N° contrat, offre ou agence partenaire..."
                      : "Rechercher une offre, destination, wilaya (ex: Alger, Batna, 31), agence..."
                  }
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-white"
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
                      <option value="ALL">Toutes les wilayas (58)</option>
                      {ALGERIA_WILAYAS.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.code} - {w.nameFr} ({w.nameAr})
                        </option>
                      ))}
                    </select>
                  </div>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as any)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-amber-500"
                  >
                    <option value="ALL">Toutes catégories</option>
                    <option value="OMRA">Omra</option>
                    <option value="VOYAGE">Voyage Organisé</option>
                    <option value="QUOTA">Quota / Billet</option>
                  </select>

                  <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <ArrowUpDown className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
                    >
                      <option value="NEWEST">Trier : Plus récentes</option>
                      <option value="PRICE_ASC">Prix net : croissant</option>
                      <option value="PRICE_DESC">Prix net : décroissant</option>
                      <option value="COMMISSION_DESC">Meilleure commission</option>
                      <option value="DEPARTURE_ASC">Départ le plus proche</option>
                      <option value="SEATS_DESC">Plus de places libres</option>
                    </select>
                  </div>

                  <label className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyAvailable}
                      onChange={(e) => setOnlyAvailable(e.target.checked)}
                      className="w-3.5 h-3.5 accent-amber-500"
                    />
                    Dispo uniquement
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
                      <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser
                    </button>
                  )}
                </div>
              )}
            </div>

            {tab === "catalog" && activeWilayas.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-black uppercase text-slate-400 mr-1">
                  Wilayas actives :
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
                  Toutes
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
                  ? "Aucune place publiée sur le B2B Marketplace pour le moment."
                  : "Aucune offre B2B ne correspond à votre recherche ou à cette wilaya."}
              </div>
            ) : (
              filteredListings.map((item) => {
                const isOwn = item.sellerAgencyId === currentAgencyId;
                const isClosed = item.status === "FERME";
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
                            {item.category}
                          </span>
                          {item.wilayaLabel && (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                              <MapIcon className="w-3 h-3" /> {item.wilayaLabel}
                            </span>
                          )}
                          {isClosed && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-500/15 text-rose-500">
                              FERMÉ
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
                          {item.availableSeats} / {item.totalSeats} libres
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
                              {item.sellerConfirmedDeals} contrat(s)
                            </span>
                          )}
                        </p>
                        {item.departureDate && (
                          <p className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                            <span>
                              Départ :{" "}
                              {new Date(item.departureDate).toLocaleDateString(
                                "fr-FR"
                              )}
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
                            Tarif Net Agence :
                          </span>
                          <span className="font-black text-slate-900 dark:text-white">
                            {new Intl.NumberFormat("fr-DZ").format(
                              item.netPrice
                            )}{" "}
                            DA
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">
                            Commission / Marge :
                          </span>
                          <span className="font-black text-emerald-600">
                            +
                            {new Intl.NumberFormat("fr-DZ").format(
                              item.commission || 0
                            )}{" "}
                            DA / place
                          </span>
                        </div>
                      </div>
                    </div>

                    {isOwn ? (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-black text-center">
                          Votre publication
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Modifier l'offre"
                          className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteListing(item)}
                          title="Supprimer l'offre"
                          className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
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
                          ? "Offre Fermée"
                          : item.availableSeats > 0
                          ? "Demander une Réservation + Contrat"
                          : "Complet"}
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
              <Clock className="w-5 h-5 text-amber-500" /> Demandes reçues en
              attente de votre accord ({pendingIncoming.length})
            </h3>

            {pendingIncoming.length === 0 ? (
              <p className="text-sm text-slate-400 font-bold py-10 text-center">
                Aucune demande en attente pour le moment.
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
                          Reçue le{" "}
                          {new Date(req.createdAt).toLocaleString("fr-FR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      </div>
                      <h4 className="text-base font-black text-slate-900 dark:text-white">
                        {req.buyerName}{" "}
                        {req.buyerPhone ? `(${req.buyerPhone})` : ""} —{" "}
                        {req.listingTitle}
                      </h4>
                      <p className="text-slate-600 dark:text-slate-300">
                        Demande :{" "}
                        <strong className="text-amber-600">
                          {req.seatsCount} place(s)
                        </strong>{" "}
                        • Total Net :{" "}
                        <strong>
                          {new Intl.NumberFormat("fr-DZ").format(
                            req.totalAmount
                          )}{" "}
                          DA
                        </strong>
                      </p>
                      {req.meta?.passengers && (
                        <p className="text-slate-600 dark:text-slate-300">
                          Passagers : {req.meta.passengers}
                        </p>
                      )}
                      {req.meta?.buyerNotes && (
                        <p className="text-slate-500">
                          Note agence : {req.meta.buyerNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                      {req.buyerPhone && (
                        <a
                          href={buildWhatsappUrl(
                            req.buyerPhone,
                            `Bonjour ${req.buyerName}, suite à votre demande B2B de ${req.seatsCount} place(s) sur "${req.listingTitle}"...`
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
                        <Check className="w-4 h-4" /> Accepter & Créer Contrat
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
                        <X className="w-4 h-4" /> Refuser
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
                Mes Demandes & Contrats d&apos;Achat ({filteredPurchases.length})
              </h3>
              {filteredPurchases.length === 0 ? (
                <p className="text-sm text-slate-400 font-bold py-6 text-center">
                  Aucune réservation B2B trouvée.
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
                        <span className="font-mono text-[11px] font-black px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-amber-600 dark:text-amber-400">
                          {p.meta.contractNumber}
                        </span>
                        {renderPaymentBadge(p.meta)}
                      </div>
                    )}

                    <p className="text-slate-500">
                      Vendeur : <strong>{p.sellerName}</strong>{" "}
                      {p.sellerPhone ? `(${p.sellerPhone})` : ""} •{" "}
                      {p.seatsCount} place(s)
                    </p>
                    <p className="text-slate-800 dark:text-slate-200">
                      Total Net :{" "}
                      {new Intl.NumberFormat("fr-DZ").format(p.totalAmount)} DA
                      • Commission :{" "}
                      <span className="text-emerald-600">
                        +{new Intl.NumberFormat("fr-DZ").format(p.commission)}{" "}
                        DA
                      </span>
                    </p>

                    {p.status === "REFUSE" && p.meta?.rejectionReason && (
                      <p className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300">
                        Motif du refus : {p.meta.rejectionReason}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {p.status === "CONFIRME" && (
                        <button
                          type="button"
                          onClick={() => triggerPrintContract(p)}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" /> Contrat PDF
                        </button>
                      )}
                      {p.status === "EN_ATTENTE" && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleCancelMyRequest(p.id)}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-black text-xs"
                        >
                          Annuler la demande
                        </button>
                      )}
                      {p.sellerPhone && (
                        <a
                          href={buildWhatsappUrl(
                            p.sellerPhone,
                            `Bonjour ${p.sellerName}, concernant la commande B2B ${p.meta?.contractNumber || ""} sur "${p.listingTitle}" (${p.seatsCount} places)...`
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
                Ventes & Contrats Partenaires ({filteredSales.length})
              </h3>
              {filteredSales.length === 0 ? (
                <p className="text-sm text-slate-400 font-bold py-6 text-center">
                  Aucune vente B2B trouvée.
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
                        <span className="font-mono text-[11px] font-black px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-amber-600 dark:text-amber-400">
                          {s.meta.contractNumber}
                        </span>
                        {renderPaymentBadge(s.meta)}
                      </div>
                    )}

                    <p className="text-slate-500">
                      Acheteur : <strong>{s.buyerName}</strong>{" "}
                      {s.buyerPhone ? `(${s.buyerPhone})` : ""} •{" "}
                      {s.seatsCount} place(s)
                    </p>
                    <p className="text-emerald-600 font-black">
                      Montant Net :{" "}
                      {new Intl.NumberFormat("fr-DZ").format(s.totalAmount)} DA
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
                            <Check className="w-3.5 h-3.5" /> Accepter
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
                            <X className="w-3.5 h-3.5" /> Refuser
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
                            <Printer className="w-3.5 h-3.5" /> Contrat PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPayAmount(
                                s.meta?.paidAmount || s.totalAmount
                              );
                              setPayMethod(
                                s.meta?.paymentMethod || "Virement / CCP"
                              );
                              setPayRef(s.meta?.paymentRef || "");
                              setPaymentOrder(s);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-black text-xs inline-flex items-center gap-1.5"
                          >
                            <Banknote className="w-3.5 h-3.5" /> Paiement
                          </button>
                        </>
                      )}

                      {s.buyerPhone && (
                        <a
                          href={buildWhatsappUrl(
                            s.buyerPhone,
                            `Bonjour ${s.buyerName}, concernant le contrat B2B ${s.meta?.contractNumber || ""} sur "${s.listingTitle}"...`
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
                  Publier des Places sur le Marketplace B2B
                </h3>
                <button
                  onClick={() => setPublishOpen(false)}
                  className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handlePublish} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Titre *
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Allotement 10 Places Omra Janvier"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Wilaya de votre agence / départ *
                    </label>
                    <select
                      required
                      value={wilayaCode}
                      onChange={(e) => setWilayaCode(e.target.value)}
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                    >
                      {ALGERIA_WILAYAS.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.code} - {w.nameFr} ({w.nameAr})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Catégorie
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                    >
                      <option value="OMRA">Omra</option>
                      <option value="VOYAGE">Voyage Organisé</option>
                      <option value="QUOTA">Quota / Billet</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Destination *
                  </label>
                  <input
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Ex: Makkah & Madinah / Istanbul / Tunisie"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Tarif Net (DA)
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
                      Commission (DA)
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
                      Nb Places *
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
                    Date de départ (optionnel)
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
                  {submitting ? "Publication..." : "Publier sur le B2B"}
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
                  Modifier l&apos;Offre B2B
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
                    Titre *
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
                      Wilaya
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
                          {w.code} - {w.nameFr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Statut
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
                      <option value="DISPONIBLE">DISPONIBLE (Ouvert)</option>
                      <option value="FERME">FERMÉ (Clôturé)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Catégorie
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
                      <option value="OMRA">Omra</option>
                      <option value="VOYAGE">Voyage Organisé</option>
                      <option value="QUOTA">Quota / Billet</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Destination *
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
                      Tarif Net (DA)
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
                      Commission (DA)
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
                      Total Places *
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
                    Date de départ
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
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Enregistrer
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
                    Supprimer cette offre B2B ?
                  </h3>
                  <p className="text-xs font-bold text-slate-500">
                    {deleteListing.title}
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
                Si aucun contrat confirmé n&apos;est attaché à cette publication, elle sera retirée définitivement du marketplace.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteListing(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmDelete}
                  className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Supprimer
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
                  <Users className="w-5 h-5 text-emerald-500" /> Demande B2B
                </h3>
                <button
                  onClick={() => setBookingListing(null)}
                  className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-3 rounded-xl">
                Votre demande sera notifiée immédiatement à{" "}
                <strong>{bookingListing.sellerName}</strong>. Dès son acceptation, un Contrat B2B PDF officiel sera disponible pour les 2 agences.
              </p>

              <form onSubmit={handleBookSeats} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Nombre de places (Max : {bookingListing.availableSeats})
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
                    Noms des passagers / N° Passeports (recommandé)
                  </label>
                  <textarea
                    rows={2}
                    value={orderPassengers}
                    onChange={(e) => setOrderPassengers(e.target.value)}
                    placeholder="Ex: Benali Ahmed (P123456), Benali Sara..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Conditions / Remarques
                  </label>
                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Ex: Règlement par virement sous 24h..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs font-black space-y-1">
                  <div className="flex justify-between">
                    <span>Montant Net à régler :</span>
                    <span>
                      {new Intl.NumberFormat("fr-DZ").format(
                        seatsCount * bookingListing.netPrice
                      )}{" "}
                      DA
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Commission Estimée :</span>
                    <span>
                      +
                      {new Intl.NumberFormat("fr-DZ").format(
                        seatsCount * (bookingListing.commission || 0)
                      )}{" "}
                      DA
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl transition-colors"
                >
                  {submitting
                    ? "Envoi en cours..."
                    : "Envoyer la Demande de Réservation"}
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
                  Refuser la demande — {rejectOrder.buyerName}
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
                    Motif du refus (envoyé en notification) *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Ex: Allotement complet sur ce vol, merci de nous contacter pour la date suivante..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl text-sm"
                >
                  {submitting ? "Envoi..." : "Confirmer le Refus"}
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
                  <Banknote className="w-5 h-5 text-emerald-500" /> Règlement
                  Contrat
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
                Contrat :{" "}
                <strong className="font-mono text-amber-500">
                  {paymentOrder.meta?.contractNumber}
                </strong>{" "}
                • Total Net :{" "}
                <strong>
                  {new Intl.NumberFormat("fr-DZ").format(
                    paymentOrder.totalAmount
                  )}{" "}
                  DA
                </strong>
              </p>

              <form onSubmit={handleSavePayment} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Montant total reçu (DA) *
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
                    Mode de règlement
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="Virement / CCP">Virement Bancaire / CCP</option>
                    <option value="BaridiMob">BaridiMob</option>
                    <option value="Espèces">Espèces (Cash)</option>
                    <option value="Chèque certifié">Chèque certifié</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Référence reçu / virement (preuve)
                  </label>
                  <input
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Ex: VIR-2026-8842 / Reçu CCP..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-sm"
                >
                  {submitting
                    ? "Enregistrement..."
                    : "Valider le Paiement sur le Contrat"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ====================================================== */}
      {/* 2. CONTRAT B2B OFFICIEL A4 IMPRIMABLE / PDF (PREUVE)   */}
      {/* ====================================================== */}
      {contractOrder && (
        <div
          id="b2b-contract-print"
          className="hidden print:block bg-white text-black font-sans text-xs leading-relaxed"
        >
          {/* ENTÊTE CONTRAT */}
          <div className="flex justify-between items-start border-b-2 border-black pb-4 mb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">
                Convention & Bon d&apos;Engagement Inter-Agences (B2B)
              </p>
              <h1 className="text-xl font-black uppercase mt-1 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5" /> CONTRAT D&apos;ALLOTEMENT B2B
              </h1>
              <p className="text-[11px] text-gray-600 mt-0.5">
                Émis via la plateforme SAFAR.PRO • Preuve commerciale horodatée
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono font-black text-sm">
                {contractOrder.meta?.contractNumber || contractOrder.id}
              </p>
              <p className="font-mono text-[10px] text-gray-600">
                Code Vérif. :{" "}
                {contractOrder.meta?.verificationCode || "VERIFIE"}
              </p>
              <p className="text-[11px] text-gray-700 mt-1">
                Confirmé le :{" "}
                {new Date(
                  contractOrder.meta?.acceptedAt || contractOrder.createdAt
                ).toLocaleString("fr-FR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </p>
            </div>
          </div>

          {/* LES DEUX PARTIES */}
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="p-3.5 border border-gray-400 rounded">
              <p className="text-[10px] font-black uppercase text-gray-500 mb-1">
                1. Agence Vendeuse (Fournisseur d&apos;allotement)
              </p>
              <p className="font-black text-sm">{contractOrder.sellerName}</p>
              {contractOrder.sellerPhone && (
                <p>Tél : {contractOrder.sellerPhone}</p>
              )}
              {contractOrder.sellerAddress && (
                <p>Adresse : {contractOrder.sellerAddress}</p>
              )}
              {contractOrder.listingWilaya && (
                <p>Wilaya : {contractOrder.listingWilaya}</p>
              )}
            </div>

            <div className="p-3.5 border border-gray-400 rounded">
              <p className="text-[10px] font-black uppercase text-gray-500 mb-1">
                2. Agence Acheteuse (Partenaire Revendeur)
              </p>
              <p className="font-black text-sm">{contractOrder.buyerName}</p>
              {contractOrder.buyerPhone && (
                <p>Tél : {contractOrder.buyerPhone}</p>
              )}
              {contractOrder.buyerAddress && (
                <p>Adresse : {contractOrder.buyerAddress}</p>
              )}
            </div>
          </div>

          {/* DÉTAIL DE LA PRESTATION */}
          <table className="w-full border-collapse border border-gray-400 mb-5">
            <thead>
              <tr className="bg-gray-200">
                <th className="border border-gray-400 p-2 text-left">
                  Prestation / Programme
                </th>
                <th className="border border-gray-400 p-2 text-center">
                  Départ
                </th>
                <th className="border border-gray-400 p-2 text-center">
                  Places
                </th>
                <th className="border border-gray-400 p-2 text-right">
                  Tarif Net / Place
                </th>
                <th className="border border-gray-400 p-2 text-right">
                  Total Net (DA)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-400 p-2 font-bold">
                  [{contractOrder.listingCategory}] {contractOrder.listingTitle}
                  <br />
                  <span className="font-normal text-gray-600">
                    Destination : {contractOrder.listingDestination}
                  </span>
                </td>
                <td className="border border-gray-400 p-2 text-center">
                  {contractOrder.listingDepartureDate
                    ? new Date(
                        contractOrder.listingDepartureDate
                      ).toLocaleDateString("fr-FR")
                    : "Selon programme"}
                </td>
                <td className="border border-gray-400 p-2 text-center font-black">
                  {contractOrder.seatsCount}
                </td>
                <td className="border border-gray-400 p-2 text-right">
                  {new Intl.NumberFormat("fr-DZ").format(
                    contractOrder.unitPrice
                  )}{" "}
                  DA
                </td>
                <td className="border border-gray-400 p-2 text-right font-black">
                  {new Intl.NumberFormat("fr-DZ").format(
                    contractOrder.totalAmount
                  )}{" "}
                  DA
                </td>
              </tr>
            </tbody>
          </table>

          {/* RÉCAPITULATIF FINANCIER & RÈGLEMENT */}
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="p-3 border border-gray-300 rounded bg-gray-50 space-y-1">
              <p className="font-black uppercase text-[10px] text-gray-600">
                Passagers & Remarques
              </p>
              <p>
                <strong>Passagers :</strong>{" "}
                {contractOrder.meta?.passengers || "À communiquer avant émission"}
              </p>
              {contractOrder.meta?.buyerNotes && (
                <p>
                  <strong>Notes acheteur :</strong>{" "}
                  {contractOrder.meta.buyerNotes}
                </p>
              )}
            </div>

            <div className="p-3 border border-gray-400 rounded space-y-1">
              <div className="flex justify-between font-black text-sm">
                <span>TOTAL NET DÛ AU VENDEUR :</span>
                <span>
                  {new Intl.NumberFormat("fr-DZ").format(
                    contractOrder.totalAmount
                  )}{" "}
                  DA
                </span>
              </div>
              <div className="flex justify-between">
                <span>Commission indicative acheteur :</span>
                <span>
                  {new Intl.NumberFormat("fr-DZ").format(
                    contractOrder.commission || 0
                  )}{" "}
                  DA
                </span>
              </div>
              <div className="flex justify-between border-t border-gray-300 pt-1">
                <span>Montant réglé confirmé :</span>
                <span className="font-bold">
                  {new Intl.NumberFormat("fr-DZ").format(
                    contractOrder.meta?.paidAmount || 0
                  )}{" "}
                  DA ({contractOrder.meta?.paymentStatus || "NON_PAYE"})
                </span>
              </div>
              <div className="flex justify-between font-black">
                <span>Reste à régler :</span>
                <span>
                  {new Intl.NumberFormat("fr-DZ").format(
                    Math.max(
                      0,
                      contractOrder.totalAmount -
                        (contractOrder.meta?.paidAmount || 0)
                    )
                  )}{" "}
                  DA
                </span>
              </div>
              {contractOrder.meta?.paymentRef && (
                <p className="text-[10px] text-gray-600 pt-1">
                  Réf. paiement : {contractOrder.meta.paymentMethod} —{" "}
                  {contractOrder.meta.paymentRef}
                </p>
              )}
            </div>
          </div>

          {/* CLAUSES DE PROTECTION DES DEUX AGENCES */}
          <div className="p-3.5 border border-gray-400 rounded mb-6 space-y-1.5 text-[11px]">
            <p className="font-black uppercase text-xs">
              Clauses d&apos;Engagement & Sécurité Mutuelle
            </p>
            <p>
              <strong>1. Garantie d&apos;allotement :</strong> L&apos;agence vendeuse
              s&apos;engage à garantir la disponibilité ferme des{" "}
              <strong>{contractOrder.seatsCount} place(s)</strong> confirmées au
              tarif net convenu ci-dessus dès validation numérique du présent
              contrat.
            </p>
            <p>
              <strong>2. Engagement de règlement :</strong> L&apos;agence acheteuse
              s&apos;engage à régler le montant net convenu selon les modalités
              arrêtées entre les deux parties et à transmettre la liste
              nominative complète des passagers dans les délais requis.
            </p>
            <p>
              <strong>3. Confidentialité & Non-contournement :</strong> L&apos;agence
              vendeuse s&apos;interdit de démarcher directement les clients finaux
              apportés par l&apos;agence acheteuse.
            </p>
            <p>
              <strong>4. Preuve numérique :</strong> La demande (
              {new Date(contractOrder.createdAt).toLocaleString("fr-FR")}) et
              l&apos;acceptation (
              {new Date(
                contractOrder.meta?.acceptedAt || contractOrder.createdAt
              ).toLocaleString("fr-FR")}
              ) sont horodatées dans le système sous la référence{" "}
              <strong>{contractOrder.meta?.contractNumber}</strong> (
              {contractOrder.meta?.verificationCode}).
            </p>
          </div>

          {/* SIGNATURES & CACHETS */}
          <div className="grid grid-cols-2 gap-8 pt-4">
            <div className="border border-dashed border-gray-400 p-4 h-28 flex flex-col justify-between">
              <p className="font-black uppercase text-[11px]">
                Cachet & Signature — Agence Vendeuse
              </p>
              <p className="text-[10px] text-gray-500">
                {contractOrder.sellerName}
              </p>
            </div>
            <div className="border border-dashed border-gray-400 p-4 h-28 flex flex-col justify-between">
              <p className="font-black uppercase text-[11px]">
                Cachet & Signature — Agence Acheteuse
              </p>
              <p className="text-[10px] text-gray-500">
                {contractOrder.buyerName}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}