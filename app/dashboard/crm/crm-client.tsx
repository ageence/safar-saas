"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  PhoneCall,
  BellRing,
  Plus,
  CheckCircle2,
  Circle,
  MessageSquare,
  FileText,
  MapPin,
  X,
  Clock,
  Search,
  RotateCcw,
} from "lucide-react";
import {
  addClientInteractionAction,
  createClientReminderAction,
  toggleReminderDoneAction,
} from "@/app/actions/crm";
import { useLanguage } from "@/components/language-provider";

export function CrmClient({
  clients,
  notes,
  reminders,
}: {
  clients: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    status: string;
  }[];
  notes: any[];
  reminders: any[];
}) {
  const router = useRouter();
  const { lang, dir, tr } = useLanguage();
  const dateLocale = lang === "en" ? "en-US" : "fr-FR";

  const noteTypeLabel = (type: string) => {
    if (type === "APPEL") return tr("Appel téléphonique", "مكالمة هاتفية", "Phone Call");
    if (type === "WHATSAPP") return tr("Message WhatsApp", "رسالة واتساب", "WhatsApp Message");
    if (type === "VISITE") return tr("Visite à l'agence", "زيارة للوكالة", "Agency Visit");
    if (type === "NOTE") return tr("Note interne", "ملاحظة داخلية", "Internal Note");
    return type;
  };

  const noteTypeShort = (type: string) => {
    if (type === "APPEL") return tr("Appel", "مكالمة", "Call");
    if (type === "WHATSAPP") return tr("WhatsApp", "واتساب", "WhatsApp");
    if (type === "VISITE") return tr("Visite", "زيارة", "Visit");
    if (type === "NOTE") return tr("Note", "ملاحظة", "Note");
    return type;
  };

  const priorityLabel = (p: string) => {
    if (p === "BASSE") return tr("Basse", "منخفضة", "Low");
    if (p === "NORMALE") return tr("Normale", "عادية", "Normal");
    if (p === "HAUTE") return tr("Haute", "عالية", "High");
    return p;
  };

  const [modal, setModal] = useState<"note" | "reminder" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Recherche & Filtres
  const [searchQuery, setSearchQuery] = useState("");
  const [filterClientId, setFilterClientId] = useState("");
  const [noteTypeFilter, setNoteTypeFilter] = useState("ALL");
  const [reminderFilter, setReminderFilter] = useState<
    "ALL" | "PENDING" | "OVERDUE" | "DONE"
  >("ALL");

  // Formulaire Appel / Note
  const [noteClientId, setNoteClientId] = useState(clients[0]?.id || "");
  const [noteType, setNoteType] = useState<
    "APPEL" | "NOTE" | "WHATSAPP" | "VISITE"
  >("APPEL");
  const [noteSummary, setNoteSummary] = useState("");
  const [noteOutcome, setNoteOutcome] = useState("");

  // Formulaire Rappel
  const [remClientId, setRemClientId] = useState(clients[0]?.id || "");
  const [remTitle, setRemTitle] = useState("");
  const [remDueAt, setRemDueAt] = useState("");
  const [remPriority, setRemPriority] = useState<"BASSE" | "NORMALE" | "HAUTE">(
    "NORMALE"
  );

  const now = new Date();
  const pendingReminders = reminders.filter((r) => !r.isDone);
  const overdueReminders = pendingReminders.filter(
    (r) => new Date(r.dueAt) < now
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterClientId && n.clientId !== filterClientId) return false;
      if (noteTypeFilter !== "ALL" && n.type !== noteTypeFilter) return false;
      if (!q) return true;
      return (
        (n.clientName || "").toLowerCase().includes(q) ||
        (n.summary || "").toLowerCase().includes(q) ||
        (n.outcome || "").toLowerCase().includes(q) ||
        (n.type || "").toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, filterClientId, noteTypeFilter]);

  const filteredReminders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return reminders.filter((r) => {
      if (filterClientId && r.clientId !== filterClientId) return false;
      if (reminderFilter === "PENDING" && r.isDone) return false;
      if (reminderFilter === "DONE" && !r.isDone) return false;
      if (
        reminderFilter === "OVERDUE" &&
        (r.isDone || new Date(r.dueAt).getTime() >= nowMs)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (r.title || "").toLowerCase().includes(q) ||
        (r.clientName || "").toLowerCase().includes(q) ||
        (r.clientPhone || "").toLowerCase().includes(q) ||
        (r.priority || "").toLowerCase().includes(q)
      );
    });
  }, [reminders, searchQuery, filterClientId, reminderFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    filterClientId !== "" ||
    noteTypeFilter !== "ALL" ||
    reminderFilter !== "ALL";

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteClientId || !noteSummary.trim()) return;
    setSubmitting(true);
    const res = await addClientInteractionAction({
      clientId: noteClientId,
      type: noteType,
      summary: noteSummary,
      outcome: noteOutcome,
    });
    setSubmitting(false);
    if (res.success) {
      setModal(null);
      setNoteSummary("");
      setNoteOutcome("");
      router.refresh();
    }
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remClientId || !remTitle.trim() || !remDueAt) return;
    setSubmitting(true);
    const res = await createClientReminderAction({
      clientId: remClientId,
      title: remTitle,
      dueAt: remDueAt,
      priority: remPriority,
    });
    setSubmitting(false);
    if (res.success) {
      setModal(null);
      setRemTitle("");
      setRemDueAt("");
      router.refresh();
    }
  };

  const handleToggleReminder = async (id: string, currentDone: boolean) => {
    await toggleReminderDoneAction(id, !currentDone);
    router.refresh();
  };

  const renderTypeIcon = (type: string) => {
    if (type === "APPEL")
      return <PhoneCall className="w-4 h-4 text-emerald-600" />;
    if (type === "WHATSAPP")
      return <MessageSquare className="w-4 h-4 text-teal-600" />;
    if (type === "VISITE")
      return <MapPin className="w-4 h-4 text-amber-600" />;
    return <FileText className="w-4 h-4 text-indigo-600" />;
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-cyan-400 text-xs font-black uppercase tracking-widest mb-1">
            {tr(
              "Suivi Relation Client",
              "متابعة العلاقة مع العملاء",
              "Client Relationship Management"
            )}
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            {tr(
              "CRM Avancé : Appels, Notes & Rappels",
              "إدارة العملاء المتقدمة : المكالمات، الملاحظات والتذكير",
              "Advanced CRM: Calls, Notes & Reminders"
            )}
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            {tr(
              "Garde l'historique des échanges clients et ne rate aucun rappel de suivi ou de paiement.",
              "احتفظ بسجل كامل للمحادثات مع الزبائن ولا تفوّت أي موعد متابعة أو تحصيل.",
              "Keep a full history of client interactions and never miss a follow-up or payment reminder."
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              if (!noteClientId && clients[0]) setNoteClientId(clients[0].id);
              setModal("note");
            }}
            className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-sm flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />{" "}
            {tr("Appel / Note Client", "مكالمة / ملاحظة", "Log Call / Note")}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!remClientId && clients[0]) setRemClientId(clients[0].id);
              setModal("reminder");
            }}
            className="px-5 py-3 bg-indigo-500 hover:bg-indigo-400 text-white font-black rounded-xl text-sm flex items-center gap-2 transition-all"
          >
            <BellRing className="w-4 h-4" />{" "}
            {tr("Nouveau Rappel", "تذكير جديد", "New Reminder")}
          </button>
        </div>
      </div>

      {/* STATS RAPIDES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            {tr("Rappels à Traiter", "تذكيرات قيد الانتظار", "Pending Reminders")}
          </p>
          <p className="text-3xl font-black text-indigo-600 mt-1">
            {pendingReminders.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            {tr("Rappels en Retard", "تذكيرات متأخرة", "Overdue Reminders")}
          </p>
          <p className="text-3xl font-black text-rose-600 mt-1">
            {overdueReminders.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            {tr("Interactions Enregistrées", "التفاعلات المسجلة", "Logged Interactions")}
          </p>
          <p className="text-3xl font-black text-emerald-600 mt-1">
            {notes.length}
          </p>
        </div>
      </div>

      {/* BARRE DE RECHERCHE & FILTRES CRM */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              "Rechercher un client, téléphone, rappel, note ou résultat...",
              "ابحث عن زبون، هاتف، تذكير، ملاحظة أو نتيجة...",
              "Search a client, phone, reminder, note, or outcome..."
            )}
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
          <select
            value={filterClientId}
            onChange={(e) => setFilterClientId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="">
              {tr("Tous les clients", "كل الزبائن", "All clients")}
            </option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName}
              </option>
            ))}
          </select>

          <select
            value={reminderFilter}
            onChange={(e) => setReminderFilter(e.target.value as any)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="ALL">
              {tr("Rappels : Tous", "التذكيرات : الكل", "Reminders: All")}
            </option>
            <option value="PENDING">
              {tr("À faire", "قيد الانتظار", "Pending")}
            </option>
            <option value="OVERDUE">
              {tr("En retard", "متأخرة", "Overdue")}
            </option>
            <option value="DONE">
              {tr("Terminés", "منجزة", "Completed")}
            </option>
          </select>

          <select
            value={noteTypeFilter}
            onChange={(e) => setNoteTypeFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="ALL">
              {tr("Échanges : Tous", "التفاعلات : الكل", "Interactions: All")}
            </option>
            <option value="APPEL">{tr("Appels", "المكالمات", "Calls")}</option>
            <option value="WHATSAPP">
              {tr("WhatsApp", "واتساب", "WhatsApp")}
            </option>
            <option value="VISITE">{tr("Visites", "الزيارات", "Visits")}</option>
            <option value="NOTE">{tr("Notes", "الملاحظات", "Notes")}</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilterClientId("");
                setNoteTypeFilter("ALL");
                setReminderFilter("ALL");
              }}
              className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />{" "}
              {tr("Réinitialiser", "إعادة ضبط", "Reset")}
            </button>
          )}
        </div>
      </div>

      {/* CONTENU 2 COLONNES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* COLONNE GAUCHE : RAPPELS */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 h-fit">
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BellRing className="w-5 h-5 text-indigo-500" />{" "}
            {tr("Rappels de Suivi", "تذكيرات المتابعة", "Follow-up Reminders")} (
            {filteredReminders.length})
          </h2>

          {filteredReminders.length === 0 ? (
            <p className="text-center py-8 text-slate-400 font-bold text-sm">
              {tr(
                "Aucun rappel correspondant.",
                "لا توجد تذكيرات مطابقة.",
                "No matching reminders."
              )}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredReminders.map((rem) => {
                const isOverdue = !rem.isDone && new Date(rem.dueAt) < new Date();
                return (
                  <div
                    key={rem.id}
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                      rem.isDone
                        ? "bg-slate-50/60 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 opacity-70"
                        : isOverdue
                        ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleReminder(rem.id, rem.isDone)}
                      className="mt-0.5 text-slate-500 hover:text-emerald-600"
                      title={
                        rem.isDone
                          ? tr("Marquer non fait", "تحديد كغير منجز", "Mark as pending")
                          : tr("Marquer comme fait", "تحديد كمنجز", "Mark as done")
                      }
                    >
                      {rem.isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="flex-1">
                      <p
                        className={`font-black text-sm ${
                          rem.isDone
                            ? "line-through text-slate-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="text-xs font-bold text-slate-500 mt-0.5">
                        {rem.clientName}{" "}
                        {rem.clientPhone ? (
                          <span dir="ltr">• {rem.clientPhone}</span>
                        ) : (
                          ""
                        )}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 text-[11px] font-bold">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 text-slate-500"
                        >
                          <Clock className="w-3 h-3" />
                          {new Date(rem.dueAt).toLocaleString(dateLocale, {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full uppercase text-[10px] font-black ${
                            rem.priority === "HAUTE"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {priorityLabel(rem.priority)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* COLONNE DROITE : HISTORIQUE APPELS & NOTES */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <PhoneCall className="w-5 h-5 text-emerald-500" />{" "}
            {tr(
              "Historique Appels & Notes",
              "سجل المكالمات والملاحظات",
              "Calls & Notes History"
            )}{" "}
            ({filteredNotes.length})
          </h2>

          {filteredNotes.length === 0 ? (
            <p className="text-center py-10 text-slate-400 font-bold text-sm">
              {tr(
                "Aucun appel ou note correspondant.",
                "لا توجد مكالمات أو ملاحظات مطابقة.",
                "No matching calls or notes."
              )}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((n) => (
                <div
                  key={n.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                        {renderTypeIcon(n.type)}
                      </span>
                      <span className="font-black text-sm text-slate-900 dark:text-white">
                        {n.clientName}
                      </span>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {noteTypeShort(n.type)}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-400" dir="ltr">
                      {new Date(n.createdAt).toLocaleString(dateLocale, {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">
                    {n.summary}
                  </p>
                  {n.outcome && (
                    <p className="text-xs font-bold text-emerald-600">
                      {tr("Résultat", "النتيجة", "Outcome")} : {n.outcome}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL AJOUT APPEL / NOTE */}
      {modal === "note" && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {tr(
                  "Enregistrer un Appel ou une Note",
                  "تسجيل مكالمة أو ملاحظة",
                  "Log a Call or Note"
                )}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateNote} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Client *", "الزبون *", "Client *")}
                </label>
                <select
                  required
                  value={noteClientId}
                  onChange={(e) => setNoteClientId(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Type d'échange", "نوع التفاعل", "Interaction type")}
                </label>
                <select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value as any)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="APPEL">{noteTypeLabel("APPEL")}</option>
                  <option value="WHATSAPP">{noteTypeLabel("WHATSAPP")}</option>
                  <option value="VISITE">{noteTypeLabel("VISITE")}</option>
                  <option value="NOTE">{noteTypeLabel("NOTE")}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Résumé *", "الملخص *", "Summary *")}
                </label>
                <textarea
                  required
                  rows={3}
                  value={noteSummary}
                  onChange={(e) => setNoteSummary(e.target.value)}
                  placeholder={tr(
                    "Détails de l'appel ou de la demande du client...",
                    "تفاصيل المكالمة أو طلب الزبون...",
                    "Details of the call or client request..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Résultat / Suite à donner",
                    "النتيجة / الخطوة القادمة",
                    "Outcome / Next step"
                  )}
                </label>
                <input
                  value={noteOutcome}
                  onChange={(e) => setNoteOutcome(e.target.value)}
                  placeholder={tr(
                    "Ex: Passe à l'agence demain, demande devis Omra...",
                    "مثال: سيزور الوكالة غداً، طلب عرض سعر عمرة...",
                    "e.g. Visiting agency tomorrow, requested Umrah quote..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl"
              >
                {submitting
                  ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                  : tr(
                      "Enregistrer dans l'historique",
                      "حفظ في السجل",
                      "Save to History"
                    )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJOUT RAPPEL */}
      {modal === "reminder" && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {tr(
                  "Planifier un Rappel Client",
                  "برمجة تذكير للزبون",
                  "Schedule Client Reminder"
                )}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateReminder} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Client *", "الزبون *", "Client *")}
                </label>
                <select
                  required
                  value={remClientId}
                  onChange={(e) => setRemClientId(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Objet du rappel *", "موضوع التذكير *", "Reminder subject *")}
                </label>
                <input
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder={tr(
                    "Ex: Rappeler pour confirmation billet / versement...",
                    "مثال: معاودة الاتصال لتأكيد التذكرة / الدفعة...",
                    "e.g. Call back for ticket confirmation / deposit..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Date & Heure *", "التاريخ والوقت *", "Date & Time *")}
                  </label>
                  <input
                    required
                    type="datetime-local"
                    value={remDueAt}
                    onChange={(e) => setRemDueAt(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Priorité", "الأولوية", "Priority")}
                  </label>
                  <select
                    value={remPriority}
                    onChange={(e) => setRemPriority(e.target.value as any)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="BASSE">{priorityLabel("BASSE")}</option>
                    <option value="NORMALE">{priorityLabel("NORMALE")}</option>
                    <option value="HAUTE">{priorityLabel("HAUTE")}</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl"
              >
                {submitting
                  ? tr("Création...", "جاري الإنشاء...", "Creating...")
                  : tr("Créer le rappel", "إنشاء التذكير", "Create Reminder")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}