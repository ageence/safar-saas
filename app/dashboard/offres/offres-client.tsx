"use client";

import { useState, useMemo } from "react";
import { useLanguage } from "@/components/language-provider";
import {
  PlaneTakeoff,
  MapPin,
  Calendar,
  Users,
  Edit,
  Search,
  ArrowUpDown,
  RotateCcw,
  X,
} from "lucide-react";
import Link from "next/link";
import { AddOfferDialog } from "./add-offer-dialog";
import { DeleteButton } from "./delete-button";

export default function OffresClient({
  offers,
  deleteOfferAction,
}: {
  offers: any[];
  deleteOfferAction: any;
}) {
  const { t, tr, lang } = useLanguage();
  const currentLang = String(lang);
  const isAr = currentLang === "ar";
  const isEn = currentLang === "en";
  const dateLocale = isEn ? "en-US" : "fr-FR";
  const currency = isAr ? "دج" : "DA";

  const lbl = {
    searchPlaceholder: tr(
      "Rechercher par titre, destination ou type de voyage...",
      "ابحث بالوجهة، اسم الرحلة أو النوع...",
      "Search by trip title, destination or category..."
    ),
    allTypes: tr("Tous les types", "كل الأنواع", "All types"),
    sortNewest: tr("Plus récents", "الأحدث أولاً", "Newest first"),
    sortDeparture: tr("Départ le plus proche", "أقرب موعد انطلاق", "Nearest departure"),
    sortPriceAsc: tr("Prix croissant", "السعر: الأقل أولاً", "Price: Low to High"),
    sortPriceDesc: tr("Prix décroissant", "السعر: الأعلى أولاً", "Price: High to Low"),
    reset: tr("Réinitialiser", "إعادة ضبط", "Reset"),
    noResults: tr(
      "Aucun voyage ne correspond à votre recherche.",
      "لا توجد رحلات مطابقة للبحث.",
      "No matching trips found."
    ),
    onQuote: tr("Sur devis", "حسب الطلب", "On quote"),
    editTrip: tr("Modifier l'offre", "تعديل العرض", "Edit offer"),
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<
    "NEWEST" | "DEPARTURE_ASC" | "PRICE_ASC" | "PRICE_DESC"
  >("NEWEST");

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = offers.filter((o) => {
      if (typeFilter !== "ALL") {
        if (typeFilter === "OMRA" && o.type !== "OMRA") return false;
        if (typeFilter === "VOYAGE" && o.type === "OMRA") return false;
      }
      if (!q) return true;
      return (
        (o.title || "").toLowerCase().includes(q) ||
        (o.destination || "").toLowerCase().includes(q) ||
        (o.type || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "PRICE_ASC") return (a.price || 0) - (b.price || 0);
      if (sortBy === "PRICE_DESC") return (b.price || 0) - (a.price || 0);
      if (sortBy === "DEPARTURE_ASC") {
        const ta = a.startDate
          ? new Date(a.startDate).getTime()
          : Number.MAX_SAFE_INTEGER;
        const tb = b.startDate
          ? new Date(b.startDate).getTime()
          : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      }
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });
  }, [offers, searchQuery, typeFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || typeFilter !== "ALL" || sortBy !== "NEWEST";

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 w-full pb-10"
    >
      {/* HEADER CATALOGUE */}
      <div className="glass-promax p-8 rounded-[2rem] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div
          className={`flex items-center gap-5 ${
            isAr ? "text-right" : "text-left"
          } w-full sm:w-auto`}
        >
          <div className="p-4 bg-gradient-to-tr from-orange-400 to-rose-500 rounded-2xl shadow-lg shadow-rose-500/20 text-white animate-float flex-shrink-0">
            <PlaneTakeoff className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tighter">
              {t("tripCatalog")}{" "}
              <span className="text-royal-gold">{t("voyages")}</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-300 font-medium text-sm mt-1">
              {t("tripDesc")}
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto">
          <AddOfferDialog />
        </div>
      </div>

      {/* BARRE DE RECHERCHE, FILTRE & TRI */}
      <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 p-4 md:p-5 rounded-3xl flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={lbl.searchPlaceholder}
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-amber-500"
          >
            <option value="ALL">{lbl.allTypes}</option>
            <option value="VOYAGE">{t("catVoyage")}</option>
            <option value="OMRA">{t("catOmra")}</option>
          </select>

          <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="NEWEST">{lbl.sortNewest}</option>
              <option value="DEPARTURE_ASC">{lbl.sortDeparture}</option>
              <option value="PRICE_ASC">{lbl.sortPriceAsc}</option>
              <option value="PRICE_DESC">{lbl.sortPriceDesc}</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setTypeFilter("ALL");
                setSortBy("NEWEST");
              }}
              className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {lbl.reset}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {offers.length === 0 ? (
          <div className="col-span-full glass-promax p-16 text-center flex flex-col items-center">
            <PlaneTakeoff className="h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-2xl font-bold text-slate-700 dark:text-white">
              {t("noTrips")}
            </h3>
            <p className="text-slate-500 dark:text-slate-300 mt-2">
              {t("createTripBtn")}
            </p>
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="col-span-full glass-promax p-12 text-center text-slate-500 dark:text-slate-300 font-bold">
            {lbl.noResults}
          </div>
        ) : (
          filteredOffers.map((offer) => {
            const startDate = offer.startDate;
            const endDate = offer.endDate;
            const places = offer.totalSpots ?? offer.totalSeats ?? "—";
            const price = offer.price || 0;
            const isOmra = offer.type === "OMRA";

            return (
              <div
                key={offer.id}
                className={`glass-promax flex flex-col overflow-hidden group relative ${
                  isAr ? "text-right" : "text-left"
                }`}
              >
                {/* BOUTONS MODIFIER / SUPPRIMER */}
                <div
                  className={`absolute top-4 z-50 flex items-center gap-2 ${
                    isAr ? "left-4" : "right-4"
                  }`}
                >
                  <Link
                    href={`/dashboard/offres/${offer.id}/edit`}
                    title={lbl.editTrip}
                    className="p-2.5 bg-slate-900/85 hover:bg-cyan-600 text-white rounded-xl shadow-lg backdrop-blur-md transition-all hover:scale-110 border border-white/25"
                  >
                    <Edit className="h-4 w-4" />
                  </Link>
                  <form action={deleteOfferAction}>
                    <input type="hidden" name="offerId" value={offer.id} />
                    <DeleteButton />
                  </form>
                </div>

                {/* IMAGE & BADGE CATÉGORIE (CONTRASTE GARANTI CLAIR + SOMBRE) */}
                <div className="h-48 bg-gradient-to-br from-slate-800 to-slate-900 relative overflow-hidden">
                  {offer.imageUrl ? (
                    <img
                      src={offer.imageUrl}
                      alt={offer.title || tr("Affiche", "ملصق", "Poster")}
                      className="w-full h-full object-cover opacity-80 group-hover:scale-110 group-hover:opacity-100 transition-all duration-700"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center opacity-20">
                      <PlaneTakeoff className="h-20 w-20 text-white" />
                    </div>
                  )}
                  <div
                    className={`absolute top-4 z-10 ${
                      isAr ? "right-4" : "left-4"
                    }`}
                  >
                    <span
                      className={`inline-flex items-center px-4 py-1.5 rounded-full font-black uppercase tracking-wider text-xs shadow-lg border ${
                        isOmra
                          ? "bg-emerald-600 text-white border-emerald-400/50"
                          : "bg-sky-600 text-white border-sky-400/50"
                      }`}
                    >
                      {isOmra ? t("catOmra") : t("catVoyage")}
                    </span>
                  </div>
                </div>

                {/* CORPS DE LA CARTE */}
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-4 line-clamp-2 leading-tight group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                    {offer.title}
                  </h3>

                  <div className="space-y-3 mt-2 flex-1">
                    {offer.destination && (
                      <div className="flex items-center text-slate-600 dark:text-slate-200 font-medium">
                        <MapPin
                          className={`h-5 w-5 text-cyan-500 flex-shrink-0 ${
                            isAr ? "ml-3" : "mr-3"
                          }`}
                        />
                        <span>{offer.destination}</span>
                      </div>
                    )}
                    {startDate && (
                      <div className="flex items-center text-slate-600 dark:text-slate-200 font-medium">
                        <Calendar
                          className={`h-5 w-5 text-orange-500 flex-shrink-0 ${
                            isAr ? "ml-3" : "mr-3"
                          }`}
                        />
                        <span dir="ltr">
                          {new Date(startDate).toLocaleDateString(dateLocale)}
                          {endDate &&
                            ` → ${new Date(endDate).toLocaleDateString(
                              dateLocale
                            )}`}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center text-slate-600 dark:text-slate-200 font-medium">
                      <Users
                        className={`h-5 w-5 text-purple-500 flex-shrink-0 ${
                          isAr ? "ml-3" : "mr-3"
                        }`}
                      />
                      <span>
                        {places} {t("availableSeats")}
                      </span>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-4">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {t("priceDa")}
                      </p>
                      <p
                        className="text-2xl font-black text-slate-900 dark:text-white"
                        dir="ltr"
                      >
                        {price > 0
                          ? new Intl.NumberFormat("fr-DZ").format(price)
                          : lbl.onQuote}{" "}
                        {price > 0 && (
                          <span className="text-sm text-slate-500 dark:text-slate-300">
                            {currency}
                          </span>
                        )}
                      </p>
                    </div>
                    <a
                      href={`/offre/${offer.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/60 border border-slate-200 dark:border-slate-700 hover:border-cyan-300 text-slate-800 dark:text-white hover:text-cyan-700 dark:hover:text-cyan-300 font-bold transition-all shadow-sm rounded-xl py-3 flex justify-center items-center gap-2"
                    >
                      {t("viewPublicPage")}
                    </a>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}