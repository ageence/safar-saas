"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/language-provider";
import {
  Users,
  Eye,
  PlaneTakeoff,
  Pencil,
  Trash2,
  X,
  Loader2,
  AlertTriangle,
  Search,
  ArrowUpDown,
  RotateCcw,
  Plus,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { AddClientDialog } from "./add-client-dialog";
import { ScanPassportDialog } from "./scan-passport-dialog";
import {
  updateClientBookingAction,
  deleteClientBookingAction,
  createBookingForClientAction,
} from "./actions";

export default function ClientsClient({
  bookings,
  clients = [],
  offers = [],
}: {
  bookings: any[];
  clients?: any[];
  offers?: {
    id: string;
    title: string;
    destination?: string | null;
    price?: number;
  }[];
}) {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const currentLang = String(lang);
  const isAr = currentLang === "ar";
  const isEn = currentLang === "en";

  const lbl = {
    tabClients: isAr ? "كل الزبائن" : isEn ? "All Clients" : "Tous les Clients",
    tabBookings: isAr
      ? "حجوزات الرحلات"
      : isEn
      ? "Trip Bookings"
      : "Réservations Voyages",
    searchPlaceholder: isAr
      ? "ابحث بالاسم، الهاتف، الجواز أو الرحلة..."
      : isEn
      ? "Search by name, phone, passport or trip..."
      : "Rechercher par nom, téléphone, passeport ou voyage...",
    allStatuses: isAr
      ? "كل الحالات"
      : isEn
      ? "All statuses"
      : "Tous les statuts",
    allSources: isAr
      ? "كل المصادر"
      : isEn
      ? "All sources"
      : "Toutes les sources",
    sortNewest: isAr ? "الأحدث أولاً" : isEn ? "Newest first" : "Plus récents",
    sortOldest: isAr ? "الأقدم أولاً" : isEn ? "Oldest first" : "Plus anciens",
    sortNameAsc: isAr ? "الاسم (أ - ي)" : isEn ? "Name (A → Z)" : "Nom (A → Z)",
    reset: isAr ? "إعادة ضبط" : isEn ? "Reset" : "Réinitialiser",
    noClients: isAr
      ? "لا يوجد زبائن مسجلون بعد."
      : isEn
      ? "No clients registered yet."
      : "Aucun client enregistré pour le moment.",
    noResults: isAr
      ? "لا توجد نتائج مطابقة للبحث."
      : isEn
      ? "No matching clients found."
      : "Aucun résultat ne correspond à votre recherche.",
    bookTrip: isAr ? "+ حجز رحلة" : isEn ? "+ Book Trip" : "+ Réserver",
    bookModalTitle: isAr
      ? "ربط الزبون برحلة"
      : isEn
      ? "Assign Trip to Client"
      : "Associer un voyage",
    chooseTrip: isAr
      ? "اختر الرحلة *"
      : isEn
      ? "Select Trip *"
      : "Choisir le voyage *",
    noOffers: isAr
      ? "أنشئ رحلة أولاً في قسم الرحلات."
      : isEn
      ? "Create a trip first in the Trips module."
      : "Créez d'abord une offre dans le module Voyages.",
    createDossier: isAr
      ? "إنشاء الملف"
      : isEn
      ? "Create File"
      : "Créer le dossier",
    edit: isAr ? "تعديل" : isEn ? "Edit" : "Modifier",
    del: isAr ? "حذف" : isEn ? "Delete" : "Supprimer",
    editTitle: isAr
      ? "تعديل معلومات الزبون"
      : isEn
      ? "Edit Client"
      : "Modifier la fiche client",
    firstName: isAr ? "الاسم *" : isEn ? "First Name *" : "Prénom *",
    lastName: isAr ? "اللقب *" : isEn ? "Last Name *" : "Nom *",
    phone: isAr ? "الهاتف *" : isEn ? "Phone *" : "Téléphone *",
    email: isAr ? "البريد الإلكتروني" : isEn ? "Email" : "Email",
    passport: isAr ? "رقم الجواز" : isEn ? "Passport No." : "N° Passeport",
    nationality: isAr ? "الجنسية" : isEn ? "Nationality" : "Nationalité",
    source: isAr ? "المصدر" : isEn ? "Source" : "Source",
    status: isAr
      ? "حالة الحجز"
      : isEn
      ? "Booking Status"
      : "Statut réservation",
    notes: isAr ? "ملاحظات" : isEn ? "Notes" : "Notes",
    save: isAr ? "حفظ التعديلات" : isEn ? "Save Changes" : "Enregistrer",
    cancel: isAr ? "إلغاء" : isEn ? "Cancel" : "Annuler",
    saving: isAr ? "جاري الحفظ..." : isEn ? "Saving..." : "Enregistrement...",
    deleteTitle: isAr
      ? "تأكيد الحذف"
      : isEn
      ? "Confirm Deletion"
      : "Confirmer la suppression",
    deleteBookingDesc: isAr
      ? "هل أنت متأكد من حذف هذا الحجز؟"
      : isEn
      ? "Are you sure you want to delete this booking?"
      : "Voulez-vous vraiment supprimer cette réservation ?",
    deleteClientDesc: isAr
      ? "سيتم حذف ملف الزبون نهائياً مع جميع حجوزاته وتأشيراته المرتبطة."
      : isEn
      ? "This will permanently delete the client and all linked files."
      : "Cette action supprimera définitivement la fiche client et tous ses dossiers liés.",
    deleteClientCheck: isAr
      ? "حذف ملف الزبون نهائياً (مع جميع حجوزاته وتأشيراته)"
      : isEn
      ? "Also delete the client permanently (and all linked files)"
      : "Supprimer aussi définitivement la fiche client (et ses dossiers liés)",
    deleting: isAr ? "جاري الحذف..." : isEn ? "Deleting..." : "Suppression...",
  };

  const [activeTab, setActiveTab] = useState<"clients" | "bookings">("clients");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "OLDEST" | "NAME_ASC">(
    "NEWEST"
  );

  const latestBookingByClient = useMemo(() => {
    const map: Record<string, any> = {};
    for (const b of bookings) {
      if (b.clientId && !map[b.clientId]) {
        map[b.clientId] = b;
      }
    }
    return map;
  }, [bookings]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = clients.filter((c) => {
      if (sourceFilter !== "ALL" && (c.source || "AGENCE") !== sourceFilter) {
        return false;
      }
      if (!q) return true;
      const fullName = `${c.firstName || ""} ${c.lastName || ""}`.toLowerCase();
      const reverseName =
        `${c.lastName || ""} ${c.firstName || ""}`.toLowerCase();
      const linkedTrip = (
        latestBookingByClient[c.id]?.offer?.title || ""
      ).toLowerCase();
      return (
        fullName.includes(q) ||
        reverseName.includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.passport || "").toLowerCase().includes(q) ||
        (c.source || "").toLowerCase().includes(q) ||
        linkedTrip.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "OLDEST") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortBy === "NAME_ASC") {
        const na = `${a.firstName || ""} ${a.lastName || ""}`.toLowerCase();
        const nb = `${b.firstName || ""} ${b.lastName || ""}`.toLowerCase();
        return na.localeCompare(nb);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [clients, searchQuery, sourceFilter, sortBy, latestBookingByClient]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = bookings.filter((b) => {
      if (
        statusFilter !== "ALL" &&
        (b.status || "EN_ATTENTE") !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const fullName =
        `${b.client?.firstName || ""} ${b.client?.lastName || ""}`.toLowerCase();
      const reverseName =
        `${b.client?.lastName || ""} ${b.client?.firstName || ""}`.toLowerCase();
      return (
        fullName.includes(q) ||
        reverseName.includes(q) ||
        (b.client?.phone || "").toLowerCase().includes(q) ||
        (b.client?.email || "").toLowerCase().includes(q) ||
        (b.client?.passport || "").toLowerCase().includes(q) ||
        (b.offer?.title || "").toLowerCase().includes(q) ||
        (b.offer?.destination || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "OLDEST") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortBy === "NAME_ASC") {
        const na =
          `${a.client?.firstName || ""} ${a.client?.lastName || ""}`.toLowerCase();
        const nb =
          `${b.client?.firstName || ""} ${b.client?.lastName || ""}`.toLowerCase();
        return na.localeCompare(nb);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [bookings, searchQuery, statusFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "ALL" ||
    sourceFilter !== "ALL" ||
    sortBy !== "NEWEST";

  const [editTarget, setEditTarget] = useState<{
    client: any;
    bookingId?: string;
    bookingStatus?: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    mode: "booking" | "client";
    bookingId?: string;
    clientId: string;
    label: string;
  } | null>(null);

  const [bookModalClient, setBookModalClient] = useState<any | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState(offers[0]?.id || "");

  const [deleteClientAlso, setDeleteClientAlso] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    passport: "",
    nationality: "",
    source: "AGENCE",
    notes: "",
    bookingStatus: "EN_ATTENTE",
  });

  const openEditClient = (client: any, booking?: any) => {
    setEditTarget({
      client,
      bookingId: booking?.id,
      bookingStatus: booking?.status,
    });
    setForm({
      firstName: client?.firstName || "",
      lastName: client?.lastName || "",
      phone: client?.phone || "",
      email: client?.email || "",
      passport: client?.passport || "",
      nationality: client?.nationality || "",
      source: client?.source || "AGENCE",
      notes: client?.notes || "",
      bookingStatus: booking?.status || "EN_ATTENTE",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget?.client?.id) return;
    setSubmitting(true);

    const res = await updateClientBookingAction({
      clientId: editTarget.client.id,
      bookingId: editTarget.bookingId,
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      email: form.email,
      passport: form.passport,
      nationality: form.nationality,
      source: form.source,
      notes: form.notes,
      bookingStatus: editTarget.bookingId ? form.bookingStatus : undefined,
    });

    setSubmitting(false);
    if (res.success) {
      setEditTarget(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);

    const res = await deleteClientBookingAction({
      bookingId: deleteTarget.bookingId,
      clientId: deleteTarget.clientId,
      deleteClientAlso:
        deleteTarget.mode === "client" ? true : deleteClientAlso,
    });

    setSubmitting(false);
    if (res.success) {
      setDeleteTarget(null);
      setDeleteClientAlso(false);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleAssignTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookModalClient || !selectedOfferId) return;
    setSubmitting(true);

    const res = await createBookingForClientAction({
      clientId: bookModalClient.id,
      offerId: selectedOfferId,
    });

    setSubmitting(false);
    if (res.success && res.bookingId) {
      setBookModalClient(null);
      router.push(`/dashboard/clients/${res.bookingId}`);
    } else if (res.error) {
      alert(res.error);
    }
  };

  const crmTitleParts = t("crmReservations").split(" & ");
  const firstPart = crmTitleParts[0];
  const secondPart =
    crmTitleParts.length > 1
      ? isAr
        ? "و " + crmTitleParts[1]
        : "& " + crmTitleParts[1]
      : "";

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 w-full pb-10 dark:text-white transition-colors"
    >
      {/* HEADER CRM */}
      <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 p-8 rounded-[2rem] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 transition-colors">
        <div className="flex items-center gap-5">
          <div className="p-4 bg-gradient-to-tr from-emerald-400 to-cyan-500 rounded-2xl shadow-lg shadow-cyan-500/20 text-white animate-float flex-shrink-0">
            <Users className="h-8 w-8" />
          </div>
          <div className={isAr ? "text-right" : "text-left"}>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tighter transition-colors">
              {firstPart}{" "}
              <span className="text-royal-ocean dark:text-cyan-400">
                {secondPart}
              </span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1 transition-colors">
              {t("crmDesc")}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <ScanPassportDialog
            offers={offers}
            onCreated={(hasBooking) => {
              setActiveTab(hasBooking ? "bookings" : "clients");
            }}
          />
          <AddClientDialog
            offers={offers}
            onCreated={(hasBooking) => {
              setActiveTab(hasBooking ? "bookings" : "clients");
            }}
          />
        </div>
      </div>

      {/* ONGLETS TOUS LES CLIENTS / RÉSERVATIONS VOYAGES */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("clients")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm inline-flex items-center gap-2 transition-all ${
            activeTab === "clients"
              ? "bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-md"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>
            {lbl.tabClients} ({clients.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm inline-flex items-center gap-2 transition-all ${
            activeTab === "bookings"
              ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-md"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <PlaneTakeoff className="w-4 h-4" />
          <span>
            {lbl.tabBookings} ({bookings.length})
          </span>
        </button>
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
            className="w-full ps-10 pe-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-cyan-500"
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
          {activeTab === "bookings" ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-cyan-500"
            >
              <option value="ALL">{lbl.allStatuses}</option>
              <option value="EN_ATTENTE">EN_ATTENTE</option>
              <option value="CONFIRME">CONFIRME</option>
              <option value="PAYE">PAYE</option>
              <option value="ANNULE">ANNULE</option>
            </select>
          ) : (
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-cyan-500"
            >
              <option value="ALL">{lbl.allSources}</option>
              <option value="AGENCE">AGENCE</option>
              <option value="SCAN_PASSEPORT">SCAN_PASSEPORT</option>
              <option value="FACEBOOK">FACEBOOK</option>
              <option value="INSTAGRAM">INSTAGRAM</option>
              <option value="TIKTOK">TIKTOK</option>
              <option value="TELEPHONE">TELEPHONE</option>
            </select>
          )}

          <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="NEWEST">{lbl.sortNewest}</option>
              <option value="OLDEST">{lbl.sortOldest}</option>
              <option value="NAME_ASC">{lbl.sortNameAsc}</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
                setSourceFilter("ALL");
                setSortBy("NEWEST");
              }}
              className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {lbl.reset}
            </button>
          )}
        </div>
      </div>

      {/* ONGLET 1 : TOUS LES CLIENTS */}
      {activeTab === "clients" && (
        <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 rounded-[2rem] p-8 transition-colors">
          <div className="flex items-center justify-between mb-8 border-b border-slate-100 dark:border-slate-800 pb-4 transition-colors">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white transition-colors">
              {lbl.tabClients}
            </h3>
            <Badge className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-none transition-colors">
              {filteredClients.length} / {clients.length}
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr
                  className={`border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs uppercase tracking-widest transition-colors ${
                    isAr ? "text-right" : "text-left"
                  }`}
                >
                  <th className="pb-4 font-bold px-2">{t("thClient")}</th>
                  <th className="pb-4 font-bold px-2">{t("thPhone")}</th>
                  <th className="pb-4 font-bold px-2">{t("passport")}</th>
                  <th className="pb-4 font-bold px-2">{t("source")}</th>
                  <th className="pb-4 font-bold px-2">{t("thDate")}</th>
                  <th className="pb-4 font-bold px-2 text-center w-64">
                    {t("thFile")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50 transition-colors">
                {filteredClients.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-400 dark:text-slate-500 font-medium"
                    >
                      {clients.length === 0 ? lbl.noClients : lbl.noResults}
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((client) => {
                    const latestBooking = latestBookingByClient[client.id];
                    return (
                      <tr
                        key={client.id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group"
                      >
                        <td
                          className={`py-4 px-2 ${
                            isAr ? "text-right" : "text-left"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold flex-shrink-0">
                              {client.firstName?.charAt(0)}
                              {client.lastName?.charAt(0)}
                            </div>
                            <div>
                              <span className="font-extrabold text-slate-800 dark:text-slate-200 block">
                                {client.firstName} {client.lastName}
                              </span>
                              {latestBooking?.offer?.title && (
                                <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400">
                                  {latestBooking.offer.title}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td
                          className={`py-4 px-2 font-semibold text-slate-600 dark:text-slate-400 ${
                            isAr ? "text-right" : "text-left"
                          }`}
                          dir="ltr"
                        >
                          {client.phone}
                        </td>
                        <td
                          className={`py-4 px-2 font-mono text-xs font-bold text-slate-600 dark:text-slate-300 ${
                            isAr ? "text-right" : "text-left"
                          }`}
                        >
                          {client.passport || "—"}
                        </td>
                        <td
                          className={`py-4 px-2 ${
                            isAr ? "text-right" : "text-left"
                          }`}
                        >
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-black uppercase text-slate-600 dark:text-slate-300">
                            {client.source || "AGENCE"}
                          </span>
                        </td>
                        <td
                          className={`py-4 px-2 font-medium text-slate-500 dark:text-slate-400 ${
                            isAr ? "text-right" : "text-left"
                          }`}
                          dir="ltr"
                        >
                          {new Date(client.createdAt).toLocaleDateString(
                            "fr-FR"
                          )}
                        </td>
                        <td className="py-4 px-2 text-center">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            {latestBooking ? (
                              <Link
                                href={`/dashboard/clients/${latestBooking.id}`}
                              >
                                <button className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl hover:border-cyan-500 hover:text-cyan-500 shadow-sm transition-all inline-flex items-center gap-1.5">
                                  <Eye className="w-4 h-4" />
                                  <span>{t("openFile")}</span>
                                </button>
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOfferId(offers[0]?.id || "");
                                  setBookModalClient(client);
                                }}
                                className="px-3 py-2 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-bold text-xs rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-all inline-flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>{lbl.bookTrip}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                openEditClient(client, latestBooking)
                              }
                              title={lbl.edit}
                              className="p-2 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  mode: "client",
                                  clientId: client.id,
                                  label: `${client.firstName} ${client.lastName}`,
                                })
                              }
                              title={lbl.del}
                              className="p-2 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ONGLET 2 : RÉSERVATIONS VOYAGES */}
      {activeTab === "bookings" && (
        <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 rounded-[2rem] p-8 transition-colors">
          <div className="flex items-center justify-between mb-8 border-b border-slate-100 dark:border-slate-800 pb-4 transition-colors">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white transition-colors">
              {t("lastBookings")}
            </h3>
            <Badge className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-none transition-colors">
              {filteredBookings.length} / {bookings.length} {t("demands")}
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr
                  className={`border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs uppercase tracking-widest transition-colors ${
                    isAr ? "text-right" : "text-left"
                  }`}
                >
                  <th className="pb-4 font-bold px-2">{t("thClient")}</th>
                  <th className="pb-4 font-bold px-2">{t("thPhone")}</th>
                  <th className="pb-4 font-bold px-2">{t("thTrip")}</th>
                  <th className="pb-4 font-bold px-2">{t("thDate")}</th>
                  <th className="pb-4 font-bold px-2 text-center w-56">
                    {t("thFile")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50 transition-colors">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-slate-400 dark:text-slate-500 font-medium"
                    >
                      {bookings.length === 0 ? t("noBookings") : lbl.noResults}
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group"
                    >
                      <td
                        className={`py-4 px-2 ${
                          isAr ? "text-right" : "text-left"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold flex-shrink-0 transition-colors">
                            {booking.client?.firstName?.charAt(0)}
                            {booking.client?.lastName?.charAt(0)}
                          </div>
                          <span className="font-extrabold text-slate-800 dark:text-slate-200 transition-colors">
                            {booking.client?.firstName}{" "}
                            {booking.client?.lastName}
                          </span>
                        </div>
                      </td>
                      <td
                        className={`py-4 px-2 font-semibold text-slate-600 dark:text-slate-400 transition-colors ${
                          isAr ? "text-right" : "text-left"
                        }`}
                        dir="ltr"
                      >
                        {booking.client?.phone}
                      </td>
                      <td
                        className={`py-4 px-2 ${
                          isAr ? "text-right" : "text-left"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <PlaneTakeoff
                            className={`w-4 h-4 text-orange-400 flex-shrink-0 ${
                              isAr ? "ml-2" : "mr-2"
                            }`}
                          />
                          <span className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[200px] transition-colors">
                            {booking.offer?.title}
                          </span>
                        </div>
                      </td>
                      <td
                        className={`py-4 px-2 font-medium text-slate-500 dark:text-slate-400 transition-colors ${
                          isAr ? "text-right" : "text-left"
                        }`}
                        dir="ltr"
                      >
                        {new Date(booking.createdAt).toLocaleDateString(
                          "fr-FR"
                        )}
                      </td>
                      <td className="py-4 px-2 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <Link href={`/dashboard/clients/${booking.id}`}>
                            <button className="px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl hover:border-cyan-500 dark:hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400 shadow-sm transition-all inline-flex items-center justify-center gap-1.5">
                              <Eye className="w-4 h-4" />
                              <span>{t("openFile")}</span>
                            </button>
                          </Link>

                          <button
                            type="button"
                            onClick={() =>
                              openEditClient(booking.client, booking)
                            }
                            title={lbl.edit}
                            className="p-2 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setDeleteClientAlso(false);
                              setDeleteTarget({
                                mode: "booking",
                                bookingId: booking.id,
                                clientId: booking.client?.id || "",
                                label: `${booking.client?.firstName || ""} ${booking.client?.lastName || ""} — ${booking.offer?.title || ""}`,
                              });
                            }}
                            title={lbl.del}
                            className="p-2 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL ASSOCIER UN VOYAGE À UN CLIENT */}
      {bookModalClient && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {lbl.bookModalTitle}
                </h3>
                <p className="text-xs font-bold text-slate-500">
                  {bookModalClient.firstName} {bookModalClient.lastName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookModalClient(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {offers.length === 0 ? (
              <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                {lbl.noOffers}
              </p>
            ) : (
              <form onSubmit={handleAssignTrip} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {lbl.chooseTrip}
                  </label>
                  <select
                    required
                    value={selectedOfferId}
                    onChange={(e) => setSelectedOfferId(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  >
                    {offers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title}
                        {o.price
                          ? ` — ${new Intl.NumberFormat("fr-DZ").format(o.price)} DA`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setBookModalClient(null)}
                    className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
                  >
                    {lbl.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {lbl.createDossier}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL MODIFIER CLIENT */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 md:p-7 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {lbl.editTitle}
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.firstName}
                  </label>
                  <input
                    required
                    value={form.firstName}
                    onChange={(e) =>
                      setForm({ ...form, firstName: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.lastName}
                  </label>
                  <input
                    required
                    value={form.lastName}
                    onChange={(e) =>
                      setForm({ ...form, lastName: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.phone}
                  </label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.email}
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.passport}
                  </label>
                  <input
                    value={form.passport}
                    onChange={(e) =>
                      setForm({ ...form, passport: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.nationality}
                  </label>
                  <input
                    value={form.nationality}
                    onChange={(e) =>
                      setForm({ ...form, nationality: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.source}
                  </label>
                  <input
                    value={form.source}
                    onChange={(e) =>
                      setForm({ ...form, source: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
                {editTarget.bookingId && (
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {lbl.status}
                    </label>
                    <select
                      value={form.bookingStatus}
                      onChange={(e) =>
                        setForm({ ...form, bookingStatus: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    >
                      <option value="EN_ATTENTE">EN_ATTENTE</option>
                      <option value="CONFIRME">CONFIRME</option>
                      <option value="PAYE">PAYE</option>
                      <option value="ANNULE">ANNULE</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                  {lbl.notes}
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-medium text-sm"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
                >
                  {lbl.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? lbl.saving : lbl.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SUPPRIMER CLIENT / RÉSERVATION */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-500/30 rounded-[2rem] p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/15 text-rose-500">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {lbl.deleteTitle}
                </h3>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {deleteTarget.label}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
              {deleteTarget.mode === "client"
                ? lbl.deleteClientDesc
                : lbl.deleteBookingDesc}
            </p>

            {deleteTarget.mode === "booking" && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteClientAlso}
                  onChange={(e) => setDeleteClientAlso(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-rose-600"
                />
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                  {lbl.deleteClientCheck}
                </span>
              </label>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
              >
                {lbl.cancel}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? lbl.deleting : lbl.del}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}