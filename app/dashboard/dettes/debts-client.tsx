"use client";
import { PhoneInput } from "@/components/phone-input";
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
import { useLanguage } from "@/components/language-provider";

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
  const { lang, dir, tr } = useLanguage();
  const isAr = lang === "ar";
const uiLang: "fr" | "ar" | "en" = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const currency = isAr ? "دج" : "DA";

  const statusLabel = (s: string) => {
    if (s === "EN_COURS") return tr("EN COURS", "جاري", "OPEN");
    if (s === "PARTIEL") return tr("PARTIEL", "مدفوع جزئياً", "PARTIAL");
    if (s === "SOLDE") return tr("SOLDÉ", "خالص", "PAID");
    return s;
  };

  const translateSourceLabel = (source: string, fallback: string) => {
    const key = String(source || "").toUpperCase();
    if (key.includes("OMRA")) return tr("Omra", "العمرة", "Umrah");
    if (key.includes("VISA")) return tr("Visa", "التأشيرة", "Visa");
    if (key.includes("INVOICE") || key.includes("FACTURE"))
      return tr("Facture", "فاتورة", "Invoice");
    if (key.includes("BOOKING") || key.includes("VOYAGE"))
      return tr("Voyage", "رحلة", "Trip");
    return fallback;
  };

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
      if (typeFilter === "CLIENT_OWES" && d.direction !== "CLIENT_OWES")
        return false;
      if (typeFilter === "AGENCY_OWES" && d.direction !== "AGENCY_OWES")
        return false;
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
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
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
    searchQuery.trim() !== "" ||
    typeFilter !== "ALL" ||
    sortBy !== "REMAINING_DESC";

  // Création
  const [direction, setDirection] = useState<"CLIENT_OWES" | "AGENCY_OWES">(
    "CLIENT_OWES"
  );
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
      alert(
        res.error ||
          tr(
            "Erreur lors de l'enregistrement.",
            "حدث خطأ أثناء الحفظ.",
            "Error while saving."
          )
      );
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
      tr(
        `Montant versé (Reste : ${remaining} DA) :`,
        `المبلغ المدفوع (المتبقي : ${remaining} دج) :`,
        `Amount paid (Remaining: ${remaining} DA):`
      ),
      String(remaining)
    );
    if (!valStr) return;
    const val = Number(valStr.replace(/\s+/g, "").replace(",", "."));
    if (!Number.isFinite(val) || val <= 0) {
      alert(tr("Montant invalide.", "مبلغ غير صالح.", "Invalid amount."));
      return;
    }

    const key = `debt-${debtId}`;
    setPayingKey(key);
    try {
      const res = await addDebtPaymentAction(debtId, val);
      if (!res?.success) {
        alert(
          res?.error ||
            tr(
              "Erreur lors de l'ajout du versement.",
              "حدث خطأ أثناء تسجيل الدفعة.",
              "Error recording payment."
            )
        );
        return;
      }
      router.refresh();
    } finally {
      setPayingKey(null);
    }
  };

  const handlePayLinked = async (item: any) => {
    const valStr = prompt(
      tr(
        `Montant à encaisser pour ${item.partyName} (Reste : ${item.remaining} DA) :`,
        `المبلغ المراد تحصيله من ${item.partyName} (المتبقي : ${item.remaining} دج) :`,
        `Amount to collect for ${item.partyName} (Remaining: ${item.remaining} DA):`
      ),
      String(item.remaining)
    );
    if (!valStr) return;
    const val = Number(valStr.replace(/\s+/g, "").replace(",", "."));
    if (!Number.isFinite(val) || val <= 0) {
      alert(tr("Montant invalide.", "مبلغ غير صالح.", "Invalid amount."));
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
        alert(
          res?.error ||
            tr(
              "Erreur lors de l'encaissement.",
              "حدث خطأ أثناء التحصيل.",
              "Error collecting payment."
            )
        );
        return;
      }
      router.refresh();
    } finally {
      setPayingKey(null);
    }
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
            {tr(
              "Données Synchronisées • Tout le Logiciel",
              "بيانات متزامنة • كامل النظام",
              "Synced Data • Across Workspace"
            )}
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            {tr(
              "Dettes, Avances & Clients à Crédit",
              "الديون، التسبيقات والزبائن بالدين",
              "Debts, Advances & Client Balances"
            )}
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            {tr(
              "Relie automatiquement les paiements partiels (Voyages, Visas, Omra, Factures) aux dettes et à la caisse.",
              "ربط تلقائي للدفعات الجزئية (الرحلات، التأشيرات، العمرة، الفواتير) بالديون والصندوق.",
              "Automatically links partial payments (Trips, Visas, Umrah, Invoices) with debts and daily cash."
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" />{" "}
          {tr(
            "Ajouter une Dette / Client Endetté",
            "إضافة دين / زبون مدين",
            "Add Debt / Client Balance"
          )}
        </button>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              {tr(
                "Total Reste à Encaisser (Clients)",
                "إجمالي المستحقات لدى الزبائن",
                "Total Client Receivables"
              )}
            </p>
            <p className="text-2xl font-black text-amber-600">
              {new Intl.NumberFormat("fr-DZ").format(totalClientReceivables)}{" "}
              {currency}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              {tr(
                "Dettes Agence (Fournisseurs)",
                "ديون الوكالة (الموردون)",
                "Agency Payables (Suppliers)"
              )}
            </p>
            <p className="text-2xl font-black text-rose-600">
              {new Intl.NumberFormat("fr-DZ").format(agencyDebtsRemaining)}{" "}
              {currency}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Wallet className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              {tr(
                "Déjà Versé sur Dettes",
                "المبالغ المسددة من الديون",
                "Already Paid on Debts"
              )}
            </p>
            <p className="text-2xl font-black text-emerald-600">
              {new Intl.NumberFormat("fr-DZ").format(totalPaidOnDebts)}{" "}
              {currency}
            </p>
          </div>
        </div>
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
              "Rechercher un client, fournisseur, téléphone ou motif...",
              "ابحث عن زبون، مورد، رقم هاتف أو سبب...",
              "Search a client, supplier, phone, or reason..."
            )}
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
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none focus:border-amber-500"
          >
            <option value="ALL">
              {tr("Toutes les dettes", "كل الديون", "All debts")}
            </option>
            <option value="CLIENT_OWES">
              {tr("Client doit", "دين على الزبون", "Client owes")}
            </option>
            <option value="AGENCY_OWES">
              {tr("Agence doit (Fournisseurs)", "دين على الوكالة (الموردون)", "Agency owes (Suppliers)")}
            </option>
            <option value="UNPAID">
              {tr("Non soldées uniquement", "غير خالصة فقط", "Unpaid only")}
            </option>
            <option value="PAID">
              {tr("Soldées uniquement", "الخالصة فقط", "Paid only")}
            </option>
          </select>

          <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="REMAINING_DESC">
                {tr("Reste le plus élevé", "الأعلى ديناً متبقياً", "Highest remaining")}
              </option>
              <option value="NEWEST">
                {tr("Plus récents", "الأحدث أولاً", "Newest first")}
              </option>
              <option value="NAME_ASC">
                {tr("Nom (A → Z)", "الاسم (أ - ي)", "Name (A → Z)")}
              </option>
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
              <RotateCcw className="w-3.5 h-3.5" />{" "}
              {tr("Réinitialiser", "إعادة ضبط", "Reset")}
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1 : DETTES ENREGISTRÉES */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-amber-500" />{" "}
          {tr("Dossiers de Dettes", "ملفات الديون", "Debt Records")} (
          {filteredDebts.length} / {debts.length})
        </h2>

        {filteredDebts.length === 0 ? (
          <p className="text-center py-8 text-slate-400 font-bold">
            {debts.length === 0
              ? tr(
                  "Aucune dette enregistrée pour le moment.",
                  "لا توجد ديون مسجلة حالياً.",
                  "No debts recorded yet."
                )
              : tr(
                  "Aucune dette ne correspond à votre recherche.",
                  "لا توجد ديون مطابقة لبحثك.",
                  "No debts match your search."
                )}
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
                        {d.direction === "CLIENT_OWES"
                          ? tr("Client doit", "دين على الزبون", "Client owes")
                          : tr("Agence doit", "دين على الوكالة", "Agency owes")}
                      </span>
                      <span className="text-xs font-bold text-slate-400">
                        {statusLabel(d.status)}
                      </span>
                    </div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base mt-1">
                      {d.partyName}{" "}
                      {d.partyPhone ? (
                        <span dir="ltr">({d.partyPhone})</span>
                      ) : (
                        ""
                      )}{" "}
                      — {d.label}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      {tr("Total", "الإجمالي", "Total")} :{" "}
                      {new Intl.NumberFormat("fr-DZ").format(d.totalAmount)}{" "}
                      {currency} • {tr("Payé", "المدفوع", "Paid")} :{" "}
                      <span className="text-emerald-600">
                        {new Intl.NumberFormat("fr-DZ").format(d.paidAmount)}{" "}
                        {currency}
                      </span>{" "}
                      • {tr("Reste", "المتبقي", "Due")} :{" "}
                      <span className="text-rose-600 font-black">
                        {new Intl.NumberFormat("fr-DZ").format(d.remaining)}{" "}
                        {currency}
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
                        {isBusy
                          ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                          : tr("+ Ajouter Versement", "+ تسجيل دفعة", "+ Add Payment")}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4" />{" "}
                        {tr("Soldée", "خالص", "Paid")}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(d)}
                      title={tr("Modifier la dette", "تعديل الدين", "Edit debt")}
                      className="p-2 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-all"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(d)}
                      title={tr("Supprimer la dette", "حذف الدين", "Delete debt")}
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
          {tr(
            "Clients avec Paiement Partiel / Reste à Payer",
            "الزبائن ذوو الدفع الجزئي / المتبقي",
            "Clients with Partial Payments / Balance Due"
          )}{" "}
          ({filteredPartialItems.length} / {partialItems.length})
        </h2>

        {filteredPartialItems.length === 0 ? (
          <p className="text-center py-6 text-slate-400 font-bold">
            {partialItems.length === 0
              ? tr(
                  "Aucun dossier en paiement partiel ou reste à payer.",
                  "لا توجد ملفات بدفع جزئي أو متبقي حالياً.",
                  "No files with partial payments or remaining balances."
                )
              : tr(
                  "Aucun dossier partiel ne correspond à votre recherche.",
                  "لا توجد ملفات مطابقة لبحثك.",
                  "No partial records match your search."
                )}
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
                      {translateSourceLabel(item.source, item.sourceLabel)} •{" "}
                      {tr("Reste à payer", "متبقي للدفع", "Balance due")}
                    </span>
                    <h3 className="font-black text-slate-900 dark:text-white text-base mt-1">
                      {item.partyName}{" "}
                      {item.partyPhone ? (
                        <span dir="ltr">({item.partyPhone})</span>
                      ) : (
                        ""
                      )}{" "}
                      — {item.title}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      {tr("Total", "الإجمالي", "Total")} :{" "}
                      {new Intl.NumberFormat("fr-DZ").format(item.totalAmount)}{" "}
                      {currency} • {tr("Payé", "المدفوع", "Paid")} :{" "}
                      <span className="text-emerald-600">
                        {new Intl.NumberFormat("fr-DZ").format(item.paidAmount)}{" "}
                        {currency}
                      </span>{" "}
                      • {tr("Reste", "المتبقي", "Due")} :{" "}
                      <span className="text-rose-600 font-black">
                        {new Intl.NumberFormat("fr-DZ").format(item.remaining)}{" "}
                        {currency}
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
                    {isBusy
                      ? tr("Encaissement...", "جاري التحصيل...", "Collecting...")
                      : tr("+ Encaisser", "+ تحصيل", "+ Collect")}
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
                <UserPlus className="w-5 h-5 text-amber-500" />{" "}
                {tr(
                  "Nouvelle Dette / Client Endetté",
                  "دين جديد / زبون مدين",
                  "New Debt / Client Balance"
                )}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Type de dette", "نوع الدين", "Debt type")}
                </label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as any)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="CLIENT_OWES">
                    {tr(
                      "Client endetté / Reste à payer client",
                      "دين على الزبون / متبقي للدفع",
                      "Client owes / Receivable"
                    )}
                  </option>
                  <option value="AGENCY_OWES">
                    {tr(
                      "Dette de l'agence (Fournisseur / Créancier)",
                      "دين على الوكالة (مورد / دائن)",
                      "Agency debt (Supplier / Creditor)"
                    )}
                  </option>
                </select>
              </div>

              {direction === "CLIENT_OWES" && (
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr(
                      "Client existant (optionnel)",
                      "زبون مسجل (اختياري)",
                      "Existing client (optional)"
                    )}
                  </label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="">
                      {tr(
                        "Nouveau client ou saisie manuelle...",
                        "زبون جديد أو إدخال يدوي...",
                        "New client or manual entry..."
                      )}
                    </option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName} {c.lastName} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {direction === "CLIENT_OWES"
                      ? tr("Nom & Prénom Client *", "الاسم واللقب *", "Client Full Name *")
                      : tr("Fournisseur / Créancier *", "المورد / الدائن *", "Supplier / Creditor *")}
                  </label>
                  <input
                    required
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    placeholder={tr("Ex: Benali Karim", "مثال: بن علي كريم", "e.g. Karim Benali")}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Téléphone", "رقم الهاتف", "Phone")}
                  </label>
                  <PhoneInput
                    value={partyPhone}
                    onChange={setPartyPhone}
                    lang={uiLang}
                    variant="default"
                    placeholder="550 12 34 56"
                    className="mt-1 rounded-xl"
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
                  {tr(
                    "Ajouter aussi automatiquement ce client dans ma liste Clients",
                    "إضافة هذا الزبون تلقائياً في قائمة الزبائن",
                    "Also automatically add this client to my Clients list"
                  )}
                </label>
              )}

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Motif / Détail *", "السبب / التفاصيل *", "Reason / Details *")}
                </label>
                <input
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={tr(
                    "Ex: Billet avion / Omra / Fournisseur hôtel",
                    "مثال: تذكرة طيران / عمرة / فندق مورد",
                    "e.g. Flight ticket / Umrah / Hotel supplier"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Montant Total (DA) *", "المبلغ الإجمالي (دج) *", "Total Amount (DA) *")}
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
                    {tr("Déjà Payé / Avance (DA)", "المدفوع / التسبيق (دج)", "Already Paid / Advance (DA)")}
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
                <span>
                  {tr(
                    "Reste à payer / Dette nette :",
                    "المتبقي / الدين الصافي :",
                    "Remaining / Net debt:"
                  )}
                </span>
                <span className="text-rose-600">
                  {new Intl.NumberFormat("fr-DZ").format(
                    Math.max(0, totalAmount - paidAmount)
                  )}{" "}
                  {currency}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-slate-900 hover:bg-amber-400 hover:text-slate-950 text-white font-black rounded-xl transition-colors"
              >
                {submitting
                  ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                  : tr("Enregistrer", "حفظ", "Save")}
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
                {tr("Modifier la Dette", "تعديل الدين", "Edit Debt")}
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
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Type de dette", "نوع الدين", "Debt type")}
                </label>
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
                  <option value="CLIENT_OWES">
                    {tr("Client doit à l'agence", "دين على الزبون للوكالة", "Client owes agency")}
                  </option>
                  <option value="AGENCY_OWES">
                    {tr(
                      "Agence doit (Fournisseur / Créancier)",
                      "دين على الوكالة (مورد / دائن)",
                      "Agency owes (Supplier / Creditor)"
                    )}
                  </option>
                </select>
              </div>

           <div className="space-y-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Nom *", "الاسم *", "Name *")}
                  </label>
                  <input
                    required
                    value={editForm.partyName}
                    onChange={(e) =>
                      setEditForm({ ...editForm, partyName: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Téléphone", "الهاتف", "Phone")}
                  </label>
                  <PhoneInput
                    value={editForm.partyPhone}
                    onChange={(val) =>
                      setEditForm({ ...editForm, partyPhone: val })
                    }
                    lang={uiLang}
                    variant="default"
                    placeholder="550 12 34 56"
                    className="mt-1 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Motif / Détail *", "السبب / التفاصيل *", "Reason / Details *")}
                </label>
                <input
                  required
                  value={editForm.label}
                  onChange={(e) =>
                    setEditForm({ ...editForm, label: e.target.value })
                  }
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Montant Total (DA) *", "المبلغ الإجمالي (دج) *", "Total Amount (DA) *")}
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editForm.totalAmount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        totalAmount: Number(e.target.value),
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Déjà Payé (DA)", "المدفوع (دج)", "Already Paid (DA)")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.paidAmount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        paidAmount: Number(e.target.value),
                      })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Date d'échéance (optionnel)",
                    "تاريخ الاستحقاق (اختياري)",
                    "Due date (optional)"
                  )}
                </label>
                <input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(e) =>
                    setEditForm({ ...editForm, dueDate: e.target.value })
                  }
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex justify-between items-center text-sm font-black">
                <span>
                  {tr(
                    "Nouveau reste à payer :",
                    "المتبقي الجديد :",
                    "New balance due:"
                  )}
                </span>
                <span className="text-rose-600">
                  {new Intl.NumberFormat("fr-DZ").format(
                    Math.max(0, editForm.totalAmount - editForm.paidAmount)
                  )}{" "}
                  {currency}
                </span>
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
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting
                    ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                    : tr("Enregistrer", "حفظ", "Save")}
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
                  {tr("Supprimer cette dette ?", "حذف هذا الدين؟", "Delete this debt?")}
                </h3>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {deleteTarget.partyName} — {deleteTarget.label}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
              {tr(
                "Cette dette sera supprimée définitivement et les totaux de la page seront recalculés automatiquement.",
                "سيتم حذف هذا الدين نهائياً وإعادة حساب المجاميع تلقائياً.",
                "This debt will be permanently deleted and totals will be recalculated automatically."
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
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting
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