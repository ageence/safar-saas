"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Moon,
  Plus,
  Calendar,
  Users,
  BedDouble,
  BusFront,
  ArrowRight,
  X,
  UserCheck,
  Pencil,
  Trash2,
  Loader2,
  AlertTriangle,
  Search,
  ArrowUpDown,
  RotateCcw,
} from "lucide-react";
import { createOmraProgram } from "@/app/actions/omra";
import { updateOmraProgramAction, deleteOmraProgramAction } from "./actions";
import { useLanguage } from "@/components/language-provider";

type ProgramItem = {
  id: string;
  title: string;
  status: string;
  price: number;
  guideName: string | null;
  guidePhone: string | null;
  departureDate: string;
  returnDate: string;
  bookingsCount: number;
  roomsCount: number;
  busesCount: number;
};

function toDateInput(val: string | Date | null | undefined) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export function OmraListClient({
  agencyId,
  programs,
}: {
  agencyId: string;
  programs: ProgramItem[];
}) {
  const router = useRouter();
  const { lang, dir, tr } = useLanguage();
  const isAr = lang === "ar";
  const dateLocale = lang === "en" ? "en-US" : "fr-FR";
  const currency = isAr ? "دج" : "DA";

  const statusLabel = (s: string) => {
    const map: Record<string, [string, string, string]> = {
      OUVERT: ["OUVERT", "مفتوح", "OPEN"],
      COMPLET: ["COMPLET", "مكتمل", "FULL"],
      EN_COURS: ["EN COURS", "جاري", "IN PROGRESS"],
      TERMINE: ["TERMINÉ", "منتهي", "COMPLETED"],
      ANNULE: ["ANNULÉ", "ملغى", "CANCELLED"],
    };
    const entry = map[s];
    return entry ? tr(entry[0], entry[1], entry[2]) : s;
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Recherche, filtre & tri
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<
    "DEPARTURE_ASC" | "PRICE_ASC" | "PRICE_DESC" | "PILGRIMS_DESC"
  >("DEPARTURE_ASC");

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = programs.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.guideName || "").toLowerCase().includes(q) ||
        (p.guidePhone || "").toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "PRICE_ASC") return a.price - b.price;
      if (sortBy === "PRICE_DESC") return b.price - a.price;
      if (sortBy === "PILGRIMS_DESC") return b.bookingsCount - a.bookingsCount;
      return (
        new Date(a.departureDate).getTime() -
        new Date(b.departureDate).getTime()
      );
    });
  }, [programs, searchQuery, statusFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "ALL" ||
    sortBy !== "DEPARTURE_ASC";

  // Création
  const [title, setTitle] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [price, setPrice] = useState(250000);
  const [guideName, setGuideName] = useState("");
  const [guidePhone, setGuidePhone] = useState("");

  // Modification & Suppression
  const [editTarget, setEditTarget] = useState<ProgramItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProgramItem | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    departureDate: "",
    returnDate: "",
    price: 0,
    guideName: "",
    guidePhone: "",
    status: "OUVERT",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !departureDate || !returnDate) return;

    setIsSubmitting(true);
    const res = await createOmraProgram(agencyId, {
      title,
      departureDate,
      returnDate,
      price,
      guideName,
      guidePhone,
    });
    setIsSubmitting(false);

    if (res.success && res.programId) {
      setIsModalOpen(false);
      router.push(`/dashboard/omra/${res.programId}`);
    }
  };

  const openEditModal = (program: ProgramItem) => {
    setEditTarget(program);
    setEditForm({
      title: program.title || "",
      departureDate: toDateInput(program.departureDate),
      returnDate: toDateInput(program.returnDate),
      price: Number(program.price) || 0,
      guideName: program.guideName || "",
      guidePhone: program.guidePhone || "",
      status: program.status || "OUVERT",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setIsSubmitting(true);

    const res = await updateOmraProgramAction({
      programId: editTarget.id,
      ...editForm,
    });

    setIsSubmitting(false);
    if (res.success) {
      setEditTarget(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSubmitting(true);

    const res = await deleteOmraProgramAction(deleteTarget.id);

    setIsSubmitting(false);
    if (res.success) {
      setDeleteTarget(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/15 rounded-full blur-[90px] pointer-events-none" />
        <div className="relative z-10 flex items-center gap-5">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <Moon className="w-8 h-8 text-white" />
          </div>
          <div>
            <p className="text-emerald-400 text-xs font-black uppercase tracking-widest mb-1">
              {tr("Gestion Pèlerinage", "تسيير رحلات العمرة والحج", "Pilgrimage Management")}
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              {tr("Programmes Omra & Hajj", "برامج العمرة والحج", "Umrah & Hajj Programs")}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="relative z-10 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl transition-all flex items-center gap-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />{" "}
          {tr("Nouveau Programme", "برنامج جديد", "New Program")}
        </button>
      </div>

      {/* BARRE DE RECHERCHE, FILTRE & TRI */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              "Rechercher un programme Omra, guide / mourafiq, téléphone...",
              "ابحث عن برنامج عمرة، مرشد / مرافق، أو رقم هاتف...",
              "Search an Umrah program, guide, or phone..."
            )}
            className="w-full ps-10 pe-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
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
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-emerald-500"
          >
            <option value="ALL">
              {tr("Tous les statuts", "كل الحالات", "All statuses")}
            </option>
            <option value="OUVERT">{statusLabel("OUVERT")}</option>
            <option value="COMPLET">{statusLabel("COMPLET")}</option>
            <option value="EN_COURS">{statusLabel("EN_COURS")}</option>
            <option value="TERMINE">{statusLabel("TERMINE")}</option>
            <option value="ANNULE">{statusLabel("ANNULE")}</option>
          </select>

          <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="DEPARTURE_ASC">
                {tr("Départ le plus proche", "الأقرب انطلاقاً", "Earliest departure")}
              </option>
              <option value="PRICE_ASC">
                {tr("Prix croissant", "السعر: الأقل أولاً", "Price: Low to High")}
              </option>
              <option value="PRICE_DESC">
                {tr("Prix décroissant", "السعر: الأعلى أولاً", "Price: High to Low")}
              </option>
              <option value="PILGRIMS_DESC">
                {tr("Plus de pèlerins", "الأكثر معتمرين", "Most pilgrims")}
              </option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
                setSortBy("DEPARTURE_ASC");
              }}
              className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />{" "}
              {tr("Réinitialiser", "إعادة ضبط", "Reset")}
            </button>
          )}
        </div>
      </div>

      {programs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-800 p-16 text-center">
          <Moon className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-4" />
          <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2">
            {tr("Aucun programme Omra créé", "لا يوجد أي برنامج عمرة بعد", "No Umrah program created yet")}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium mb-6">
            {tr(
              "Crée ton premier départ pour gérer les pèlerins, chambres, bus, Mahrams, guides et paiements.",
              "أنشئ أول برنامج لتسيير المعتمرين، الغرف، الحافلات، المحارم، المرافقين والمدفوعات.",
              "Create your first departure to manage pilgrims, rooms, buses, Mahrams, guides, and payments."
            )}
          </p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-black rounded-xl inline-flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />{" "}
            {tr("Créer un programme", "إنشاء برنامج", "Create program")}
          </button>
        </div>
      ) : filteredPrograms.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 font-bold">
          {tr(
            "Aucun programme Omra ne correspond à votre recherche.",
            "لا يوجد برنامج عمرة مطابق لبحثك.",
            "No Umrah programs match your search."
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPrograms.map((program) => (
            <div
              key={program.id}
              className="group bg-white dark:bg-slate-900 rounded-[2rem] p-6 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all shadow-sm hover:shadow-xl flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex justify-between items-center gap-2 mb-4">
                  <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    {statusLabel(program.status)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(program)}
                      title={tr("Modifier le programme", "تعديل البرنامج", "Edit program")}
                      className="p-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(program)}
                      title={tr("Supprimer le programme", "حذف البرنامج", "Delete program")}
                      className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <Link
                      href={`/dashboard/omra/${program.id}`}
                      title={tr("Ouvrir le programme", "فتح البرنامج", "Open program")}
                      className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-emerald-500 transition-all"
                    >
                      <ArrowRight
                        className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`}
                      />
                    </Link>
                  </div>
                </div>

                <Link href={`/dashboard/omra/${program.id}`} className="block">
                  <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2 group-hover:text-emerald-500 transition-colors">
                    {program.title}
                  </h2>

                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 mb-3">
                    {new Intl.NumberFormat("fr-DZ").format(program.price)}{" "}
                    {currency}
                  </p>

                  <div className="space-y-1.5 text-sm font-bold text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-emerald-500" />
                      <span dir="ltr">
                        {new Date(program.departureDate).toLocaleDateString(
                          dateLocale
                        )}{" "}
                        →{" "}
                        {new Date(program.returnDate).toLocaleDateString(
                          dateLocale
                        )}
                      </span>
                    </div>
                    {program.guideName && (
                      <div className="flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-amber-500" />
                        <span>
                          {tr("Mourafiq", "المرافق", "Guide")} :{" "}
                          {program.guideName}
                        </span>
                      </div>
                    )}
                  </div>
                </Link>
              </div>

              <Link
                href={`/dashboard/omra/${program.id}`}
                className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 dark:border-slate-800"
              >
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 text-center">
                  <Users className="w-4 h-4 text-indigo-500 mx-auto mb-1" />
                  <p className="text-sm font-black text-slate-800 dark:text-white">
                    {program.bookingsCount}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    {tr("Pèlerins", "المعتمرين", "Pilgrims")}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 text-center">
                  <BedDouble className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
                  <p className="text-sm font-black text-slate-800 dark:text-white">
                    {program.roomsCount}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    {tr("Chambres", "الغرف", "Rooms")}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 text-center">
                  <BusFront className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                  <p className="text-sm font-black text-slate-800 dark:text-white">
                    {program.busesCount}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    {tr("Bus", "الحافلات", "Buses")}
                  </p>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* MODAL CRÉATION PROGRAMME */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-8 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                {tr("Nouveau Programme Omra", "برنامج عمرة جديد", "New Umrah Program")}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                  {tr("Titre du programme", "عنوان البرنامج", "Program title")}
                </label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={tr(
                    "Ex: Omra Ramadan 2027 - 15 Jours",
                    "مثال: عمرة رمضان 2027 - 15 يوماً",
                    "e.g. Ramadan Umrah 2027 - 15 Days"
                  )}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Départ", "تاريخ الذهاب", "Departure")}
                  </label>
                  <input
                    required
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Retour", "تاريخ العودة", "Return")}
                  </label>
                  <input
                    required
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                  {tr("Tarif de base (DA)", "السعر الأساسي (دج)", "Base price (DA)")}
                </label>
                <input
                  required
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Guide / Mourafiq", "المرشد / المرافق", "Guide / Leader")}
                  </label>
                  <input
                    type="text"
                    value={guideName}
                    onChange={(e) => setGuideName(e.target.value)}
                    placeholder={tr("Nom du guide", "اسم المرشد", "Guide name")}
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Tél. Guide", "هاتف المرشد", "Guide Phone")}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={guidePhone}
                    onChange={(e) => setGuidePhone(e.target.value)}
                    placeholder="0550..."
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl transition-all shadow-lg"
              >
                {isSubmitting
                  ? tr("Création...", "جاري الإنشاء...", "Creating...")
                  : tr("Créer le programme", "إنشاء البرنامج", "Create program")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFIER PROGRAMME OMRA */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                {tr("Modifier le Programme Omra", "تعديل برنامج العمرة", "Edit Umrah Program")}
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                  {tr("Titre du programme *", "عنوان البرنامج *", "Program title *")}
                </label>
                <input
                  required
                  type="text"
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Départ *", "الذهاب *", "Departure *")}
                  </label>
                  <input
                    required
                    type="date"
                    value={editForm.departureDate}
                    onChange={(e) =>
                      setEditForm({ ...editForm, departureDate: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Retour *", "العودة *", "Return *")}
                  </label>
                  <input
                    required
                    type="date"
                    value={editForm.returnDate}
                    onChange={(e) =>
                      setEditForm({ ...editForm, returnDate: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Tarif de base (DA) *", "السعر الأساسي (دج) *", "Base price (DA) *")}
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editForm.price}
                    onChange={(e) =>
                      setEditForm({ ...editForm, price: Number(e.target.value) })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Statut", "الحالة", "Status")}
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({ ...editForm, status: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="OUVERT">{statusLabel("OUVERT")}</option>
                    <option value="COMPLET">{statusLabel("COMPLET")}</option>
                    <option value="EN_COURS">{statusLabel("EN_COURS")}</option>
                    <option value="TERMINE">{statusLabel("TERMINE")}</option>
                    <option value="ANNULE">{statusLabel("ANNULE")}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Guide / Mourafiq", "المرشد / المرافق", "Guide / Leader")}
                  </label>
                  <input
                    type="text"
                    value={editForm.guideName}
                    onChange={(e) =>
                      setEditForm({ ...editForm, guideName: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    {tr("Tél. Guide", "هاتف المرشد", "Guide Phone")}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editForm.guidePhone}
                    onChange={(e) =>
                      setEditForm({ ...editForm, guidePhone: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
                >
                  {tr("Annuler", "إلغاء", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSubmitting
                    ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                    : tr("Enregistrer", "حفظ", "Save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SUPPRIMER PROGRAMME OMRA */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-500/30 rounded-[2rem] p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/15 text-rose-500">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {tr("Supprimer le programme ?", "حذف البرنامج؟", "Delete program?")}
                </h3>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {deleteTarget.title}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
              {tr(
                `Cette action supprime définitivement le programme ainsi que ses chambres, bus, guides et inscriptions (${deleteTarget.bookingsCount} pèlerin(s)).`,
                `سيحذف هذا الإجراء البرنامج نهائياً مع الغرف والحافلات والمرشدين والتسجيلات (${deleteTarget.bookingsCount} معتمر).`,
                `This permanently deletes the program along with its rooms, buses, guides, and registrations (${deleteTarget.bookingsCount} pilgrim(s)).`
              )}
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
              >
                {tr("Annuler", "إلغاء", "Cancel")}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting
                  ? tr("Suppression...", "جاري الحذف...", "Deleting...")
                  : tr("Supprimer", "حذف", "Delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}