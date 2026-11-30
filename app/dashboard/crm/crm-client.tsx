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
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-cyan-400 text-xs font-black uppercase tracking-widest mb-1">
            Module 4 • Suivi Relation Client
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            CRM Avancé : Appels, Notes & Rappels
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Garde l&apos;historique des échanges clients et ne rate aucun rappel de suivi ou de paiement.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              if (!noteClientId && clients[0]) setNoteClientId(clients[0].id);
              setModal("note");
            }}
            className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-sm flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" /> Appel / Note Client
          </button>
          <button
            onClick={() => {
              if (!remClientId && clients[0]) setRemClientId(clients[0].id);
              setModal("reminder");
            }}
            className="px-5 py-3 bg-indigo-500 hover:bg-indigo-400 text-white font-black rounded-xl text-sm flex items-center gap-2 transition-all"
          >
            <BellRing className="w-4 h-4" /> Nouveau Rappel
          </button>
        </div>
      </div>

      {/* STATS RAPIDES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            Rappels à Traiter
          </p>
          <p className="text-3xl font-black text-indigo-600 mt-1">
            {pendingReminders.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            Rappels en Retard
          </p>
          <p className="text-3xl font-black text-rose-600 mt-1">
            {overdueReminders.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            Interactions Enregistrées
          </p>
          <p className="text-3xl font-black text-emerald-600 mt-1">
            {notes.length}
          </p>
        </div>
      </div>

      {/* BARRE DE RECHERCHE & FILTRES CRM */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un client, téléphone, rappel, note ou résultat..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-cyan-500"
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterClientId}
            onChange={(e) => setFilterClientId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="">Tous les clients</option>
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
            <option value="ALL">Rappels : Tous</option>
            <option value="PENDING">À faire</option>
            <option value="OVERDUE">En retard</option>
            <option value="DONE">Terminés</option>
          </select>

          <select
            value={noteTypeFilter}
            onChange={(e) => setNoteTypeFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="ALL">Échanges : Tous</option>
            <option value="APPEL">Appels</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="VISITE">Visites</option>
            <option value="NOTE">Notes</option>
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
              <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser
            </button>
          )}
        </div>
      </div>

      {/* CONTENU 2 COLONNES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* COLONNE GAUCHE : RAPPELS */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 h-fit">
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BellRing className="w-5 h-5 text-indigo-500" /> Rappels de Suivi (
            {filteredReminders.length})
          </h2>

          {filteredReminders.length === 0 ? (
            <p className="text-center py-8 text-slate-400 font-bold text-sm">
              Aucun rappel correspondant.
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
                      onClick={() => handleToggleReminder(rem.id, rem.isDone)}
                      className="mt-0.5 text-slate-500 hover:text-emerald-600"
                      title={
                        rem.isDone ? "Marquer non fait" : "Marquer comme fait"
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
                        {rem.clientPhone ? `• ${rem.clientPhone}` : ""}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 text-[11px] font-bold">
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="w-3 h-3" />
                          {new Date(rem.dueAt).toLocaleString("fr-FR", {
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
                          {rem.priority}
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
            <PhoneCall className="w-5 h-5 text-emerald-500" /> Historique Appels
            & Notes ({filteredNotes.length})
          </h2>

          {filteredNotes.length === 0 ? (
            <p className="text-center py-10 text-slate-400 font-bold text-sm">
              Aucun appel ou note correspondant.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((n) => (
                <div
                  key={n.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                        {renderTypeIcon(n.type)}
                      </span>
                      <span className="font-black text-sm text-slate-900 dark:text-white">
                        {n.clientName}
                      </span>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {n.type}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-400">
                      {new Date(n.createdAt).toLocaleString("fr-FR", {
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
                      Résultat : {n.outcome}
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
                Enregistrer un Appel ou une Note
              </h3>
              <button
                onClick={() => setModal(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateNote} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Client *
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
                  Type d&apos;échange
                </label>
                <select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value as any)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="APPEL">Appel téléphonique</option>
                  <option value="WHATSAPP">Message WhatsApp</option>
                  <option value="VISITE">Visite à l&apos;agence</option>
                  <option value="NOTE">Note interne</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Résumé *
                </label>
                <textarea
                  required
                  rows={3}
                  value={noteSummary}
                  onChange={(e) => setNoteSummary(e.target.value)}
                  placeholder="Détails de l'appel ou de la demande du client..."
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Résultat / Suite à donner
                </label>
                <input
                  value={noteOutcome}
                  onChange={(e) => setNoteOutcome(e.target.value)}
                  placeholder="Ex: Passe à l'agence demain, demande devis Omra..."
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl"
              >
                {submitting
                  ? "Enregistrement..."
                  : "Enregistrer dans l'historique"}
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
                Planifier un Rappel Client
              </h3>
              <button
                onClick={() => setModal(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateReminder} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Client *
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
                  Objet du rappel *
                </label>
                <input
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="Ex: Rappeler pour confirmation billet / versement..."
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Date & Heure *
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
                    Priorité
                  </label>
                  <select
                    value={remPriority}
                    onChange={(e) => setRemPriority(e.target.value as any)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="BASSE">Basse</option>
                    <option value="NORMALE">Normale</option>
                    <option value="HAUTE">Haute</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl"
              >
                {submitting ? "Création..." : "Créer le rappel"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}