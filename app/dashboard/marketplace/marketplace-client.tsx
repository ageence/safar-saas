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
  Map,
} from "lucide-react";
import { ALGERIA_WILAYAS } from "@/lib/wilayas";
import { createB2bListingAction, bookB2bSeatsAction } from "@/app/actions/b2b";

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
  const [tab, setTab] = useState<"catalog" | "orders">("catalog");
  const [publishOpen, setPublishOpen] = useState(false);
  const [bookingListing, setBookingListing] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Recherche, Filtres & Tri B2B
  const [searchQuery, setSearchQuery] = useState("");
  const [wilayaFilter, setWilayaFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "OMRA" | "VOYAGE" | "QUOTA">("ALL");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<
    "NEWEST" | "PRICE_ASC" | "PRICE_DESC" | "COMMISSION_DESC" | "DEPARTURE_ASC" | "SEATS_DESC"
  >("NEWEST");

  // Formulaire Publication Place B2B
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"OMRA" | "VOYAGE" | "QUOTA">("OMRA");
  const [wilayaCode, setWilayaCode] = useState("16");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [netPrice, setNetPrice] = useState(210000);
  const [suggestedPrice, setSuggestedPrice] = useState(245000);
  const [commission, setCommission] = useState(15000);
  const [totalSeats, setTotalSeats] = useState(10);

  // Formulaire Réservation B2B
  const [seatsCount, setSeatsCount] = useState(1);
  const [orderNotes, setOrderNotes] = useState("");

  const totalSalesVolume = mySales.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const totalCommissionEarned = myPurchases.reduce((s, o) => s + (o.commission || 0), 0);

  // Wilayas actives présentes dans les offres (pour accès rapide en chips)
  const activeWilayas = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of listings) {
      if (item.wilayaCode && item.wilayaNameFr) {
        map.set(item.wilayaCode, `${item.wilayaCode} - ${item.wilayaNameFr}`);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = listings.filter((item) => {
      if (wilayaFilter !== "ALL" && item.wilayaCode !== wilayaFilter) return false;
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) return false;
      if (onlyAvailable && item.availableSeats <= 0) return false;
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
      if (sortBy === "COMMISSION_DESC") return (b.commission || 0) - (a.commission || 0);
      if (sortBy === "SEATS_DESC") return (b.availableSeats || 0) - (a.availableSeats || 0);
      if (sortBy === "DEPARTURE_ASC") {
        const ta = a.departureDate ? new Date(a.departureDate).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.departureDate ? new Date(b.departureDate).getTime() : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [listings, searchQuery, wilayaFilter, categoryFilter, onlyAvailable, sortBy]);

  const filteredPurchases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return myPurchases;
    return myPurchases.filter(
      (p) =>
        (p.listingTitle || "").toLowerCase().includes(q) ||
        (p.sellerName || "").toLowerCase().includes(q)
    );
  }, [myPurchases, searchQuery]);

  const filteredSales = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mySales;
    return mySales.filter(
      (s) =>
        (s.listingTitle || "").toLowerCase().includes(q) ||
        (s.buyerName || "").toLowerCase().includes(q)
    );
  }, [mySales, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    wilayaFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    onlyAvailable ||
    sortBy !== "NEWEST";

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

  const handleBookSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingListing) return;
    setSubmitting(true);
    const res = await bookB2bSeatsAction({
      listingId: bookingListing.id,
      seatsCount,
      notes: orderNotes,
    });
    setSubmitting(false);
    if (res.success) {
      setBookingListing(null);
      setSeatsCount(1);
      setOrderNotes("");
      router.refresh();
    } else if (res.error) {
      alert(res.error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
            Module 6 • Réseau National 58 Wilayas
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            B2B Marketplace & Allotements
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Publie tes places par wilaya, filtre les offres des agences partenaires et suis tes commissions.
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

      {/* STATS B2B */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Handshake className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">Offres B2B Actives</p>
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
            <p className="text-xs font-black uppercase text-slate-400">Volume Places Vendues</p>
            <p className="text-2xl font-black text-emerald-600">
              {new Intl.NumberFormat("fr-DZ").format(totalSalesVolume)} DA
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">Commissions Réservations</p>
            <p className="text-2xl font-black text-indigo-600">
              {new Intl.NumberFormat("fr-DZ").format(totalCommissionEarned)} DA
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
          Offres & Places Disponibles ({filteredListings.length})
        </button>
        <button
          onClick={() => setTab("orders")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm ${
            tab === "orders"
              ? "bg-slate-900 text-white dark:bg-indigo-500 dark:text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          Mes Achats, Ventes & Commissions ({myPurchases.length + mySales.length})
        </button>
      </div>

      {/* BARRE DE RECHERCHE AVANCÉE, WILAYA, CATÉGORIE & TRI */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl space-y-3 shadow-sm">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* RECHERCHE LIBRE */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une offre, destination, wilaya (ex: Alger, Batna, 31), agence..."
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
              {/* SÉLECTEUR 58 WILAYAS */}
              <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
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

              {/* CATÉGORIE */}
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

              {/* TRIER PAR */}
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

              {/* PLACES LIBRES UNIQUEMENT */}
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

        {/* RACCOURCIS WILAYAS ACTIVES */}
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
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              Toutes
            </button>
            {activeWilayas.map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setWilayaFilter(wilayaFilter === code ? "ALL" : code)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                  wilayaFilter === code
                    ? "bg-amber-400 text-slate-950"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CATALOGUE B2B */}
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
              return (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 transition-all shadow-sm flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                          {item.category}
                        </span>
                        {item.wilayaLabel && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                             {item.wilayaLabel}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs font-black ${
                          item.availableSeats > 0 ? "text-emerald-600" : "text-rose-500"
                        }`}
                      >
                        {item.availableSeats} / {item.totalSeats} places libres
                      </span>
                    </div>

                    <h3 className="text-xl font-black text-slate-900 dark:text-white">
                      {item.title}
                    </h3>

                    <div className="space-y-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                        <span>{item.destination}</span>
                        <span>•</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {item.sellerName}
                        </strong>
                      </p>
                      {item.departureDate && (
                        <p className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                          <span>
                            Départ : {new Date(item.departureDate).toLocaleDateString("fr-FR")}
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
                        <span className="text-slate-500">Tarif Net Agence :</span>
                        <span className="font-black text-slate-900 dark:text-white">
                          {new Intl.NumberFormat("fr-DZ").format(item.netPrice)} DA
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Commission / Marge :</span>
                        <span className="font-black text-emerald-600">
                          +{new Intl.NumberFormat("fr-DZ").format(item.commission || 0)} DA / place
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOwn ? (
                    <div className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-black text-center">
                      Publié par votre agence
                    </div>
                  ) : (
                    <button
                      disabled={item.availableSeats <= 0}
                      onClick={() => {
                        setSeatsCount(1);
                        setOrderNotes("");
                        setBookingListing(item);
                      }}
                      className="w-full py-3 bg-slate-900 hover:bg-emerald-600 disabled:opacity-40 text-white font-black rounded-xl text-xs transition-colors"
                    >
                      {item.availableSeats > 0 ? "Réserver des Places" : "Complet"}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* HISTORIQUE ACHATS, VENTES & COMMISSIONS */}
      {tab === "orders" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Places Réservées par Votre Agence ({filteredPurchases.length})
            </h3>
            {filteredPurchases.length === 0 ? (
              <p className="text-sm text-slate-400 font-bold py-6 text-center">
                Aucune réservation B2B trouvée.
              </p>
            ) : (
              filteredPurchases.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1 text-xs font-bold"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-sm text-slate-900 dark:text-white">
                      {p.listingTitle}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-black">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {p.status}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    Vendeur : {p.sellerName} • {p.seatsCount} place(s)
                  </p>
                  <p className="text-slate-800 dark:text-slate-200">
                    Total : {new Intl.NumberFormat("fr-DZ").format(p.totalAmount)} DA • Commission :{" "}
                    <span className="text-emerald-600">
                      +{new Intl.NumberFormat("fr-DZ").format(p.commission)} DA
                    </span>
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Places Vendues à d&apos;Autres Agences ({filteredSales.length})
            </h3>
            {filteredSales.length === 0 ? (
              <p className="text-sm text-slate-400 font-bold py-6 text-center">
                Aucune vente B2B trouvée.
              </p>
            ) : (
              filteredSales.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1 text-xs font-bold"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-sm text-slate-900 dark:text-white">
                      {s.listingTitle}
                    </span>
                    <span className="text-emerald-600 font-black">
                      {new Intl.NumberFormat("fr-DZ").format(s.totalAmount)} DA
                    </span>
                  </div>
                  <p className="text-slate-500">
                    Agence acheteuse : {s.buyerName} • {s.seatsCount} place(s)
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL PUBLICATION OFFRE B2B (AVEC SÉLECTION WILAYA) */}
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
                <label className="text-xs font-black uppercase text-slate-500">Titre *</label>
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
                  <label className="text-xs font-black uppercase text-slate-500">Catégorie</label>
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

      {/* MODAL RÉSERVATION PLACES B2B */}
      {bookingListing && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-500" /> Réserver — {bookingListing.title}
              </h3>
              <button
                onClick={() => setBookingListing(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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
                  Remarques / Noms passagers
                </label>
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs font-black space-y-1">
                <div className="flex justify-between">
                  <span>Montant Net :</span>
                  <span>
                    {new Intl.NumberFormat("fr-DZ").format(
                      seatsCount * bookingListing.netPrice
                    )}{" "}
                    DA
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700">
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
                {submitting ? "Confirmation..." : "Confirmer la Réservation B2B"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}