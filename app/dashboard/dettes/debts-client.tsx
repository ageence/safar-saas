"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Plus,
  UserPlus,
  Wallet,
  AlertCircle,
  CheckCircle2,
  X,
  ArrowUpRight,
  Pencil,
  Trash2,
  Loader2,
  AlertTriangle,
  Search,
  ArrowUpDown,
  RotateCcw,
} from "lucide-react";
import {
  createDebtAction,
  addDebtPaymentAction,
  payLinkedItemAction,
} from "@/app/actions/debts";
import { updateDebtAction, deleteDebtAction } from "./actions";

function toDateInput(val: any) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export function DebtsClient({
  clients,
  debts,
  partialItems,
}: {
  clients: { id: string; firstName: string; lastName: string; phone: string }[];
  debts: any[];
  partialItems: any[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [payingKey, setPayingKey] = useState<string | null>(null);

  // Recherche, filtre & tri
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "CLIENT_OWES" | "AGENCY_OWES" | "UNPAID" | "PAID"
  >("ALL");
  const [sortBy, setSortBy] = useState<"REMAINING_DESC" | "NEWEST" | "NAME_ASC">(
    "REMAINING_DESC"
  );

  const filteredDebts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = debts.filter((d) => {
      if (typeFilter === "CLIENT_OWES" && d.direction !== "CLIENT_OWES") return false;
      if (typeFilter === "AGENCY_OWES" && d.direction !== "AGENCY_OWES") return false;
      if (typeFilter === "UNPAID" && d.remaining <= 0) return false;
      if (typeFilter === "PAID" && d.remaining > 0) return false;
      if (!q) return true;
      return (
        (d.partyName || "").toLowerCase().includes(q) ||
        (d.partyPhone || "").toLowerCase().includes(q) ||
        (d.label || "").toLowerCase().includes(q) ||
        (d.status || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "NAME_ASC") {
        return (a.partyName || "").localeCompare(b.partyName || "");
      }
      if (sortBy === "NEWEST") {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      return (b.remaining || 0) - (a.remaining || 0);
    });
  }, [debts, searchQuery, typeFilter, sortBy]);

  const filteredPartialItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (typeFilter === "AGENCY_OWES" || typeFilter === "PAID") return [];

    const list = partialItems.filter((item) => {
      if (!q) return true;
      return (
        (item.partyName || "").toLowerCase().includes(q) ||
        (item.partyPhone || "").toLowerCase().includes(q) ||
        (item.title || "").toLowerCase().includes(q) ||
        (item.sourceLabel || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "NAME_ASC") {
        return (a.partyName || "").localeCompare(b.partyName || "");
      }
      return (b.remaining || 0) - (a.remaining || 0);
    });
  }, [partialItems, searchQuery, typeFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || typeFilter !== "ALL" || sortBy !== "REMAINING_DESC";

  // Création
  const [direction, setDirection] = useState<"CLIENT_OWES" | "AGENCY_OWES">("CLIENT_OWES");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [createNewClient, setCreateNewClient] = useState(true);
  const [partyName, setPartyName] = useState("");
  const [partyPhone, setPartyPhone] = useState("");
  const [label, setLabel] = useState("");
  const [totalAmount, setTotalAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);

  // Modification & Suppression
  const [editTarget, setEditTarget] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    direction: "CLIENT_OWES" as "CLIENT_OWES" | "AGENCY_OWES",
    partyName: "",
    partyPhone: "",
    label: "",
    totalAmount: 0,
    paidAmount: 0,
    dueDate: "",
  });

  const clientDebtsRemaining = debts
    .filter((d) => d.direction === "CLIENT_OWES")
    .reduce((s, d) => s + d.remaining, 0);

  const partialRemaining = partialItems.reduce((s, p) => s + p.remaining, 0);
  const totalClientReceivables = clientDebtsRemaining + partialRemaining;

  const agencyDebtsRemaining = debts
    .filter((d) => d.direction === "AGENCY_OWES")
    .reduce((s, d) => s + d.remaining, 0);

  const totalPaidOnDebts = debts.reduce((s, d) => s + (d.paidAmount || 0), 0);

  const handleSelectClient = (id: string) => {
    setSelectedClientId(id);
    const c = clients.find((item) => item.id === id);
    if (c) {
      setPartyName(`${c.firstName} ${c.lastName}`.trim());
      setPartyPhone(c.phone || "");
      setCreateNewClient(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName.trim() || !label.trim() || totalAmount <= 0) return;
    setSubmitting(true);

    const res = await createDebtAction({
      direction,
      partyName,
      partyPhone,
      clientId: selectedClientId || undefined,
      createNewClientIfMissing: createNewClient,
      label,
      totalAmount,
      paidAmount,
    });

    setSubmitting(false);
    if (res.success) {
      setModalOpen(false);
      setSelectedClientId("");
      setPartyName("");
      setPartyPhone("");
      setLabel("");
      setTotalAmount(0);
      setPaidAmount(0);
      router.refresh();
    } else {
      alert(res.error || "Erreur lors de l'enregistrement.");
    }
  };

  const openEditModal = (d: any) => {
    setEditTarget(d);
    setEditForm({
      direction: d.direction === "AGENCY_OWES" ? "AGENCY_OWES" : "CLIENT_OWES",
      partyName: d.partyName || "",
      partyPhone: d.partyPhone || "",
      label: d.label || "",
      totalAmount: Number(d.totalAmount) || 0,
      paidAmount: Number(d.paidAmount) || 0,
      dueDate: toDateInput(d.dueDate),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);

    const res = await updateDebtAction({
      debtId: editTarget.id,
      ...editForm,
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

    const res = await deleteDebtAction(deleteTarget.id);

    setSubmitting(false);
    if (res.success) {
      setDeleteTarget(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleAddPayment = async (debtId: string, remaining: number) => {
    const valStr = prompt(
      `Montant versé (Reste : ${remaining} DA) :`,
      String(remaining)
    );
    if (!valStr) return;
    const val = Number(valStr.replace(/\s+/g, "").replace(",", "."));
    if (!Number.isFinite(val) || val <= 0) {
      alert("Montant invalide.");
      return;
    }

    const key = `debt-${debtId}`;
    setPayingKey(key);
    try {
      const res = await addDebtPaymentAction(debtId, val);
      if (!res?.success) {
        alert(res?.error || "Erreur lors de l'ajout du versement.");
        return;
      }
      router.refresh();
    } finally {
      setPayingKey(null);
    }
  };

  const handlePayLinked = async (item: any) => {
    const valStr = prompt(
      `Montant à encaisser pour ${item.partyName} (Reste : ${item.remaining} DA) :`,
      String(item.remaining)
    );
    if (!valStr) return;
    const val = Number(valStr.replace(/\s+/g, "").replace(",", "."));
    if (!Number.isFinite(val) || val <= 0) {
      alert("Montant invalide.");
      return;
    }

    const key = `linked-${item.id}`;
    setPayingKey(key);
    try {
      const res = await payLinkedItemAction(
        item.source,
        item.rawId || item.id,
        val
      );
      if (!res?.success) {
        alert(res?.error || "Erreur lors de l'encaissement.");
        return;
      }
      router.refresh();
    } finally {
      setPayingKey(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
            Données Synchronisées • Tout le Logiciel
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            Dettes, Avances & Clients à Crédit
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Relie automatiquement les paiements partiels (Voyages, Visas, Omra, Factures) aux dettes et à la caisse.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" /> Ajouter une Dette / Client Endetté
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              Total Reste à Encaisser (Clients)
            </p>
            <p className="text-2xl font-black text-amber-600">
              {new Intl.NumberFormat("fr-DZ").format(totalClientReceivables)} DA
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              Dettes Agence (Fournisseurs)
            </p>
            <p className="text-2xl font-black text-rose-600">
              {new Intl.NumberFormat("fr-DZ").format(agencyDebtsRemaining)} DA
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Wallet className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              Déjà Versé sur Dettes
            </p>
            <p className="text-2xl font-black text-emerald-600">
              {new Intl.NumberFormat("fr-DZ").format(totalPaidOnDebts)} DA
            </p>
          </div>
        </div>
      </div>

      {/* BARRE DE RECHERCHE, FILTRE & TRI */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un client, fournisseur, téléphone ou motif..."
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-amber-500"
          >
            <option value="ALL">Toutes les dettes</option>
            <option value="CLIENT_OWES">Client doit</option>
            <option value="AGENCY_OWES">Agence doit (Fournisseurs)</option>
            <option value="UNPAID">Non soldées uniquement</option>
            <option value="PAID">Soldées uniquement</option>
          </select>

          <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="REMAINING_DESC">Reste le plus élevé</option>
              <option value="NEWEST">Plus récents</option>
              <option value="NAME_ASC">Nom (A → Z)</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setTypeFilter("ALL");
                setSortBy("REMAINING_DESC");
              }}
              className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1 : DETTES ENREGISTRÉES */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-amber-500" /> Dossiers de Dettes (
          {filteredDebts.length} / {debts.length})
        </h2>

        {filteredDebts.length === 0 ? (
          <p className="text-center py-8 text-slate-400 font-bold">
            {debts.length === 0
              ? "Aucune dette enregistrée pour le moment."
              : "Aucune dette ne correspond à votre recherche."}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredDebts.map((d) => {
              const isBusy = payingKey === `debt-${d.id}`;
              return (
                <div
                  key={d.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                          d.direction === "CLIENT_OWES"
                            ? "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            : "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {d.direction === "CLIENT_OWES" ? "Client doit" : "Agence doit"}
                      </span>
                      <span className="text-xs font-bold text-slate-400">{d.status}</span>
                    </div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base mt-1">
                      {d.partyName} {d.partyPhone ? `(${d.partyPhone})` : ""} — {d.label}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      Total : {new Intl.NumberFormat("fr-DZ").format(d.totalAmount)} DA • Payé :{" "}
                      <span className="text-emerald-600">
                        {new Intl.NumberFormat("fr-DZ").format(d.paidAmount)} DA
                      </span>{" "}
                      - Reste :{" "}
                      <span className="text-rose-600 font-black">
                        {new Intl.NumberFormat("fr-DZ").format(d.remaining)} DA
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {d.remaining > 0 ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAddPayment(d.id, d.remaining)}
                        className="px-4 py-2 bg-emerald-600 disabled:opacity-60 hover:bg-emerald-500 text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5"
                      >
                        {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {isBusy ? "Enregistrement..." : "+ Ajouter Versement"}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4" /> Soldée
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(d)}
                      title="Modifier la dette"
                      className="p-2 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(d)}
                      title="Supprimer la dette"
                      className="p-2 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2 : CLIENTS AVEC PAIEMENT PARTIEL (TOUTES SECTIONS) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          Clients avec Paiement Partiel / Reste à Payer ({filteredPartialItems.length} /{" "}
          {partialItems.length})
        </h2>

        {filteredPartialItems.length === 0 ? (
          <p className="text-center py-6 text-slate-400 font-bold">
            {partialItems.length === 0
              ? "Aucun dossier en paiement partiel ou reste à payer."
              : "Aucun dossier partiel ne correspond à votre recherche."}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredPartialItems.map((item) => {
              const isBusy = payingKey === `linked-${item.id}`;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4"
                >
                  <div>
                    <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {item.sourceLabel} • Reste à payer
                    </span>
                    <h3 className="font-black text-slate-900 dark:text-white text-base mt-1">
                      {item.partyName} {item.partyPhone ? `(${item.partyPhone})` : ""} — {item.title}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      Total : {new Intl.NumberFormat("fr-DZ").format(item.totalAmount)} DA • Payé :{" "}
                      <span className="text-emerald-600">
                        {new Intl.NumberFormat("fr-DZ").format(item.paidAmount)} DA
                      </span>{" "}
                      - Reste :{" "}
                      <span className="text-rose-600 font-black">
                        {new Intl.NumberFormat("fr-DZ").format(item.remaining)} DA
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handlePayLinked(item)}
                    className="px-4 py-2 bg-emerald-600 disabled:opacity-60 hover:bg-emerald-500 text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5"
                  >
                    {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isBusy ? "Encaissement..." : "+ Encaisser"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL AJOUT DETTE / CLIENT ENDETTÉ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-500" /> Nouvelle Dette / Client Endetté
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">Type de dette</label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as any)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="CLIENT_OWES">Client endetté / Reste à payer client</option>
                  <option value="AGENCY_OWES">Dette de l&apos;agence (Fournisseur / Créancier)</option>
                </select>
              </div>

              {direction === "CLIENT_OWES" && (
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Client existant (optionnel)
                  </label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="">Nouveau client ou saisie manuelle...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName} {c.lastName} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {direction === "CLIENT_OWES" ? "Nom & Prénom Client *" : "Fournisseur / Créancier *"}
                  </label>
                  <input
                    required
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    placeholder="Ex: Benali Karim"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Téléphone</label>
                  <input
                    value={partyPhone}
                    onChange={(e) => setPartyPhone(e.target.value)}
                    placeholder="0550..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              {direction === "CLIENT_OWES" && !selectedClientId && (
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createNewClient}
                    onChange={(e) => setCreateNewClient(e.target.checked)}
                    className="w-4 h-4"
                  />
                  Ajouter aussi automatiquement ce client dans ma liste Clients
                </label>
              )}

              <div>
                <label className="text-xs font-black uppercase text-slate-500">Motif / Détail *</label>
                <input
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Ex: Billet avion / Omra / Fournisseur hôtel"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Montant Total (DA) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Déjà Payé / Avance (DA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex justify-between items-center text-sm font-black">
                <span>Reste à payer / Dette nette :</span>
                <span className="text-rose-600">
                  {new Intl.NumberFormat("fr-DZ").format(Math.max(0, totalAmount - paidAmount))} DA
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-slate-900 hover:bg-amber-400 hover:text-slate-950 text-white font-black rounded-xl transition-colors"
              >
                {submitting ? "Enregistrement..." : "Enregistrer"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFIER DETTE */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg max-h-[92vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Modifier la Dette
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">Type de dette</label>
                <select
                  value={editForm.direction}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      direction: e.target.value as "CLIENT_OWES" | "AGENCY_OWES",
                    })
                  }
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="CLIENT_OWES">Client doit à l&apos;agence</option>
                  <option value="AGENCY_OWES">Agence doit (Fournisseur / Créancier)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Nom *</label>
                  <input
                    required
                    value={editForm.partyName}
                    onChange={(e) => setEditForm({ ...editForm, partyName: e.target.value })}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Téléphone</label>
                  <input
                    value={editForm.partyPhone}
                    onChange={(e) => setEditForm({ ...editForm, partyPhone: e.target.value })}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">Motif / Détail *</label>
                <input
                  required
                  value={editForm.label}
                  onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Montant Total (DA) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editForm.totalAmount}
                    onChange={(e) =>
                      setEditForm({ ...editForm, totalAmount: Number(e.target.value) })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Déjà Payé (DA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.paidAmount}
                    onChange={(e) =>
                      setEditForm({ ...editForm, paidAmount: Number(e.target.value) })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Date d&apos;échéance (optionnel)
                </label>
                <input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex justify-between items-center text-sm font-black">
                <span>Nouveau reste à payer :</span>
                <span className="text-rose-600">
                  {new Intl.NumberFormat("fr-DZ").format(
                    Math.max(0, editForm.totalAmount - editForm.paidAmount)
                  )}{" "}
                  DA
                </span>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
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
                  {submitting ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SUPPRIMER DETTE */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-500/30 rounded-[2rem] p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/15 text-rose-500">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Supprimer cette dette ?
                </h3>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {deleteTarget.partyName} — {deleteTarget.label}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
              Cette dette sera supprimée définitivement et les totaux de la page seront recalculés automatiquement.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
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
                {submitting ? "Suppression..." : "Supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}