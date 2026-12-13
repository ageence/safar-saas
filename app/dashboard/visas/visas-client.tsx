"use client";
import { CountrySelect } from "@/components/country-select";
import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/language-provider";
import {
  FileText,
  Calendar,
  AlertCircle,
  Eye,
  Globe,
  Pencil,
  Trash2,
  X,
  Loader2,
  AlertTriangle,
  Search,
  ArrowUpDown,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { AddVisaDialog } from "./add-visa-dialog";
import {
  ScanPassportDialog,
  type ScannedClientInfo,
} from "@/app/dashboard/clients/scan-passport-dialog";
import {
  updateVisaApplicationAction,
  deleteVisaApplicationAction,
} from "./actions";

function toDateInput(val: any): string {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export default function VisasClient({
  visas,
  clients,
}: {
  visas: any[];
  clients: any[];
}) {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const currentLang = String(lang);
  const isAr = currentLang === "ar";
  const isEn = currentLang === "en";
const uiLang: "fr" | "ar" | "en" = isAr ? "ar" : isEn ? "en" : "fr";
  // Synchronisation Scanner OCR -> Nouveau Dossier Visa
  const [addVisaOpen, setAddVisaOpen] = useState(false);
  const [preselectedClientId, setPreselectedClientId] = useState("");
  const [optimisticClients, setOptimisticClients] = useState<any[]>([]);
  const [pendingScan, setPendingScan] = useState<ScannedClientInfo | null>(null);

  const mergedClients = useMemo(() => {
    const existingIds = new Set(clients.map((c) => c.id));
    const extras = optimisticClients.filter((c) => c.id && !existingIds.has(c.id));
    return [...extras, ...clients];
  }, [clients, optimisticClients]);

  useEffect(() => {
    if (!pendingScan) return;
    const matched = mergedClients.find((c) => {
      if (pendingScan.id && c.id === pendingScan.id) return true;
      if (
        pendingScan.passport &&
        c.passport &&
        String(c.passport).toLowerCase() === pendingScan.passport.toLowerCase()
      ) {
        return true;
      }
      return (
        String(c.phone || "").trim() === pendingScan.phone &&
        String(c.lastName || "").toLowerCase() === pendingScan.lastName.toLowerCase()
      );
    });

    if (matched) {
      setPreselectedClientId(matched.id);
      setAddVisaOpen(true);
      setPendingScan(null);
    }
  }, [mergedClients, pendingScan]);

  const handleScannedClientSaved = (saved: ScannedClientInfo) => {
    if (saved.id) {
      setOptimisticClients((prev) => [saved, ...prev]);
      setPreselectedClientId(saved.id);
      setAddVisaOpen(true);
    } else {
      setPendingScan(saved);
    }
  };

  const lbl = {
    searchPlaceholder: isAr
      ? "ابحث بالزبون، الهاتف، البلد، نوع التأشيرة أو الملاحظات..."
      : isEn
      ? "Search by client, phone, country, visa type or notes..."
      : "Rechercher par client, téléphone, pays, type de visa ou remarques...",
    allStatuses: isAr ? "كل الحالات" : isEn ? "All statuses" : "Tous les statuts",
    sortNewest: isAr ? "الأحدث أولاً" : isEn ? "Newest first" : "Plus récents",
    sortRdvSoon: isAr ? "أقرب موعد" : isEn ? "Nearest appointment" : "RDV le plus proche",
    sortCountry: isAr ? "البلد (أ - ي)" : isEn ? "Country (A → Z)" : "Pays (A → Z)",
    reset: isAr ? "إعادة ضبط" : isEn ? "Reset" : "Réinitialiser",
    noResults: isAr
      ? "لا توجد ملفات مطابقة للبحث."
      : isEn
      ? "No matching visa files found."
      : "Aucun dossier visa ne correspond à votre recherche.",
    edit: isAr ? "تعديل" : isEn ? "Edit" : "Modifier",
    del: isAr ? "حذف" : isEn ? "Delete" : "Supprimer",
    editTitle: isAr
      ? "تعديل ملف التأشيرة"
      : isEn
      ? "Edit Visa Application"
      : "Modifier le dossier Visa",
    country: isAr ? "البلد / الوجهة *" : isEn ? "Country *" : "Pays / Destination *",
    type: isAr ? "نوع التأشيرة" : isEn ? "Visa Type" : "Type de visa",
    price: isAr ? "السعر (دج)" : isEn ? "Price (DA)" : "Tarif (DA)",
    status: isAr ? "الحالة" : isEn ? "Status" : "Statut",
    rdvDate: isAr ? "تاريخ الموعد" : isEn ? "Appointment Date" : "Date du rendez-vous",
    rdvLink: isAr ? "رابط الموعد" : isEn ? "Appointment Link" : "Lien du rendez-vous",
    notes: isAr
      ? "ملاحظات / وثائق ناقصة"
      : isEn
      ? "Notes / Missing Docs"
      : "Remarques / Documents manquants",
    save: isAr ? "حفظ التعديلات" : isEn ? "Save Changes" : "Enregistrer",
    saving: isAr ? "جاري الحفظ..." : isEn ? "Saving..." : "Enregistrement...",
    cancel: isAr ? "إلغاء" : isEn ? "Cancel" : "Annuler",
    deleteTitle: isAr
      ? "حذف ملف التأشيرة"
      : isEn
      ? "Delete Visa File"
      : "Supprimer le dossier Visa",
    deleteDesc: isAr
      ? "هل أنت متأكد من حذف هذا الملف نهائياً؟ سيتم حذف المدفوعات والوثائق المرتبطة به."
      : isEn
      ? "Are you sure you want to permanently delete this visa file and its linked records?"
      : "Voulez-vous vraiment supprimer définitivement ce dossier Visa (ainsi que ses documents et paiements liés) ?",
    deleting: isAr ? "جاري الحذف..." : isEn ? "Deleting..." : "Suppression...",
  };

  // Recherche, filtre & tri
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "RDV_SOON" | "COUNTRY_ASC">("NEWEST");

  const filteredVisas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = visas.filter((v) => {
      if (statusFilter !== "ALL") {
        const s = v.status || "";
        if (statusFilter === "EN_ATTENTE" && s !== "EN_ATTENTE" && s !== "DOC_MANQUANTS") return false;
        if (statusFilter === "RNDV_PRIS" && s !== "RNDV_PRIS" && s !== "EN_ATTENTE_RDV") return false;
        if (statusFilter === "EN_COURS" && s !== "EN_COURS" && s !== "DEPOT_FAIT") return false;
        if (statusFilter === "APPROUVE" && s !== "APPROUVE") return false;
        if (statusFilter === "REFUSE" && s !== "REFUSE") return false;
      }
      if (!q) return true;
      const clientName = `${v.client?.firstName || ""} ${v.client?.lastName || ""} ${v.client?.lastName || ""} ${v.client?.firstName || ""}`.toLowerCase();
      const phone = (v.client?.phone || "").toLowerCase();
      const country = (v.country || "").toLowerCase();
      const type = (v.type || "").toLowerCase();
      const notes = (v.notes || "").toLowerCase();
      return (
        clientName.includes(q) ||
        phone.includes(q) ||
        country.includes(q) ||
        type.includes(q) ||
        notes.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "RDV_SOON") {
        const ta = a.appointmentDate ? new Date(a.appointmentDate).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.appointmentDate ? new Date(b.appointmentDate).getTime() : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      }
      if (sortBy === "COUNTRY_ASC") {
        return (a.country || "").localeCompare(b.country || "");
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [visas, searchQuery, statusFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || statusFilter !== "ALL" || sortBy !== "NEWEST";

  const [editTarget, setEditTarget] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    country: "",
    type: "Touristique",
    price: 0,
    status: "EN_ATTENTE",
    appointmentDate: "",
    appointmentLink: "",
    notes: "",
  });

  const openEditModal = (visa: any) => {
    setEditTarget(visa);
    setForm({
      country: visa.country || "",
      type: visa.type || "Touristique",
      price: Number(visa.price) || 0,
      status: visa.status || "EN_ATTENTE",
      appointmentDate: toDateInput(visa.appointmentDate),
      appointmentLink: visa.appointmentLink || "",
      notes: visa.notes || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);

    const res = await updateVisaApplicationAction({
      visaId: editTarget.id,
      ...form,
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

    const res = await deleteVisaApplicationAction(deleteTarget.id);

    setSubmitting(false);
    if (res.success) {
      setDeleteTarget(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "EN_ATTENTE":
      case "DOC_MANQUANTS":
        return (
          <Badge className="bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-900/50 border-none px-3 py-1 transition-colors">
            {t("waitingDocs")}
          </Badge>
        );
      case "RNDV_PRIS":
      case "EN_ATTENTE_RDV":
        return (
          <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 border-none px-3 py-1 transition-colors">
            {t("appointmentBooked")}
          </Badge>
        );
      case "EN_COURS":
      case "DEPOT_FAIT":
        return (
          <Badge className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 hover:bg-purple-200 dark:hover:bg-purple-900/50 border-none px-3 py-1 transition-colors">
            {t("processing")}
          </Badge>
        );
      case "APPROUVE":
        return (
          <Badge className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 border-none px-3 py-1 transition-colors">
            {t("visaApproved")}
          </Badge>
        );
      case "REFUSE":
        return (
          <Badge className="bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 hover:bg-rose-200 dark:hover:bg-rose-900/50 border-none px-3 py-1 transition-colors">
            {t("visaRefused")}
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className="px-3 py-1 dark:border-slate-700 dark:text-slate-300 transition-colors"
          >
            {status}
          </Badge>
        );
    }
  };

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 w-full pb-10 dark:text-white transition-colors"
    >
      {/* HEADER VISAS */}
      <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 p-8 rounded-[2rem] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 transition-colors">
        <div className="flex items-center gap-5">
          <div className="p-4 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl shadow-lg shadow-indigo-500/20 text-white animate-float flex-shrink-0">
            <Globe className="h-8 w-8" />
          </div>
          <div className={isAr ? "text-right" : "text-left"}>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tighter transition-colors">
              {t("visaManagement")}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1 transition-colors">
              {t("visaDesc")}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="w-full sm:w-auto">
            <ScanPassportDialog onClientSaved={handleScannedClientSaved} />
          </div>
          <Link href="/dashboard/visas/campagnes" className="w-full sm:w-auto">
            <button className="w-full sm:w-auto px-5 py-3 bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all border border-indigo-400/50">
              <Globe className="w-5 h-5" /> <span>{t("campaignsLinks")}</span>
            </button>
          </Link>
          <div className="w-full sm:w-auto">
            <AddVisaDialog
              clients={mergedClients}
              open={addVisaOpen}
              onOpenChange={setAddVisaOpen}
              preselectedClientId={preselectedClientId}
            />
          </div>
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
            className="w-full ps-10 pe-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500"
          >
            <option value="ALL">{lbl.allStatuses}</option>
            <option value="EN_ATTENTE">{t("waitingDocs")}</option>
            <option value="RNDV_PRIS">{t("appointmentBooked")}</option>
            <option value="EN_COURS">{t("processing")}</option>
            <option value="APPROUVE">{t("visaApproved")}</option>
            <option value="REFUSE">{t("visaRefused")}</option>
          </select>

          <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="NEWEST">{lbl.sortNewest}</option>
              <option value="RDV_SOON">{lbl.sortRdvSoon}</option>
              <option value="COUNTRY_ASC">{lbl.sortCountry}</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
                setSortBy("NEWEST");
              }}
              className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {lbl.reset}
            </button>
          )}
        </div>
      </div>

      {/* TABLEAU DES VISAS */}
      <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 rounded-[2rem] p-8 overflow-x-auto transition-colors">
        <div className="flex justify-end mb-4">
          <Badge className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border-none">
            {filteredVisas.length} / {visas.length}
          </Badge>
        </div>

        <table className="w-full border-collapse">
          <thead>
            <tr
              className={`border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs uppercase tracking-widest transition-colors ${
                isAr ? "text-right" : "text-left"
              }`}
            >
              <th className="pb-4 font-bold px-4">{t("thClient")}</th>
              <th className="pb-4 font-bold px-4">{t("countryDestination")}</th>
              <th className="pb-4 font-bold px-4">{t("status")}</th>
              <th className="pb-4 font-bold px-4">{t("appointmentDate")}</th>
              <th className="pb-4 font-bold px-4">{t("remarksNotes")}</th>
              <th className="pb-4 font-bold px-4 text-center w-56">
                {t("action")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50 transition-colors">
            {filteredVisas.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="h-32 text-center text-slate-400 dark:text-slate-500 font-medium"
                >
                  {visas.length === 0 ? t("noVisas") : lbl.noResults}
                </td>
              </tr>
            ) : (
              filteredVisas.map((visa) => (
                <tr
                  key={visa.id}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 border-b border-slate-50 dark:border-slate-800/50 transition-colors group"
                >
                  <td
                    className={`py-4 px-4 font-extrabold text-slate-800 dark:text-slate-200 transition-colors ${
                      isAr ? "text-right" : "text-left"
                    }`}
                  >
                    {visa.client?.lastName} {visa.client?.firstName}
                  </td>
                  <td
                    className={`py-4 px-4 ${isAr ? "text-right" : "text-left"}`}
                  >
                    <div className="flex items-center gap-2 font-bold text-slate-600 dark:text-slate-300 transition-colors">
                      <FileText className="h-4 w-4 text-indigo-500 flex-shrink-0" />
                      <span>{visa.country}</span>
                    </div>
                  </td>
                  <td
                    className={`py-4 px-4 ${isAr ? "text-right" : "text-left"}`}
                  >
                    {getStatusBadge(visa.status)}
                  </td>
                  <td
                    className={`py-4 px-4 ${isAr ? "text-right" : "text-left"}`}
                  >
                    {visa.appointmentDate ? (
                      <div
                        className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 w-fit px-3 py-1 rounded-lg transition-colors"
                        dir="ltr"
                      >
                        <Calendar className="h-4 w-4 text-orange-500 flex-shrink-0" />
                        {new Date(visa.appointmentDate).toLocaleDateString("fr-FR")}
                      </div>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600 text-sm font-medium transition-colors">
                        -
                      </span>
                    )}
                  </td>
                  <td
                    className={`py-4 px-4 text-sm max-w-[200px] ${
                      isAr ? "text-right" : "text-left"
                    }`}
                  >
                    {visa.notes ? (
                      <div className="flex items-start gap-2 text-rose-500 dark:text-rose-400 transition-colors">
                        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2 text-xs font-bold leading-tight">
                          {visa.notes}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600 transition-colors">
                        -
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <Link href={`/dashboard/visas/${visa.id}`}>
                        <button className="px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 font-bold text-xs rounded-xl hover:border-indigo-500 dark:hover:border-indigo-400 shadow-sm inline-flex items-center justify-center gap-1.5 transition-all">
                          <Eye className="w-4 h-4" />
                          <span>{t("openFile")}</span>
                        </button>
                      </Link>

                      <button
                        type="button"
                        onClick={() => openEditModal(visa)}
                        title={lbl.edit}
                        className="p-2 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(visa)}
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

      {/* MODAL MODIFIER VISA */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 md:p-7 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {lbl.editTitle}
                </h3>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {editTarget.client?.lastName} {editTarget.client?.firstName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.country}
                  </label>
                  <div className="mt-1">
                    <CountrySelect
                      name="country"
                      value={form.country}
                      onChange={(val) => setForm({ ...form, country: val })}
                      required
                      lang={uiLang}
                      variant="default"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.type}
                  </label>
                  <input
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.status}
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  >
                    <option value="EN_ATTENTE">EN_ATTENTE / DOC_MANQUANTS</option>
                    <option value="RNDV_PRIS">RNDV_PRIS</option>
                    <option value="EN_COURS">EN_COURS / DEPOT_FAIT</option>
                    <option value="APPROUVE">APPROUVE</option>
                    <option value="REFUSE">REFUSE</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.price}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.rdvDate}
                  </label>
                  <input
                    type="date"
                    value={form.appointmentDate}
                    onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                    {lbl.rdvLink}
                  </label>
                  <input
                    value={form.appointmentLink}
                    onChange={(e) => setForm({ ...form, appointmentLink: e.target.value })}
                    placeholder="https://..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                  {lbl.notes}
                </label>
                <textarea
                  rows={3}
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

      {/* MODAL SUPPRIMER VISA */}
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
                  {deleteTarget.client?.lastName} {deleteTarget.client?.firstName} —{" "}
                  {deleteTarget.country}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
              {lbl.deleteDesc}
            </p>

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