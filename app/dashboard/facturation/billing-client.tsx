"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  Receipt,
  Wallet,
  Plus,
  Trash2,
  Printer,
  ArrowRightLeft,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Search,
  ArrowUpDown,
  RotateCcw,
} from "lucide-react";
import {
  createQuoteAction,
  createInvoiceAction,
  convertQuoteToInvoiceAction,
  recordInvoicePaymentAction,
  addCashExpenseAction,
  type LineItem,
} from "@/app/actions/billing";
import { InventraPrintFooter } from "@/components/inventra-brand";

function getCleanAgencyAddress(raw?: string | null): string {
  if (!raw) return "";
  if (raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      return parsed.location || "";
    } catch {
      return "";
    }
  }
  return raw;
}

export function BillingClient({
  agency,
  clients,
  quotes,
  invoices,
  todayExpenses,
  cashSummary,
}: {
  agency: { name: string; phone: string | null; address: string | null };
  clients: { id: string; firstName: string; lastName: string; phone: string }[];
  quotes: any[];
  invoices: any[];
  todayExpenses: any[];
  cashSummary: {
    todayInflows: number;
    todayOutflows: number;
    todayNetCash: number;
  };
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"invoices" | "quotes" | "cash">("invoices");
  const [docModalType, setDocModalType] = useState<"QUOTE" | "INVOICE" | null>(
    null
  );
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [printableDoc, setPrintableDoc] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Recherche, Filtres & Tri
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "AMOUNT_DESC" | "REMAINING_DESC">(
    "NEWEST"
  );

  // Formulaire Document
  const [docKind, setDocKind] = useState<"FACTURE" | "RECU" | "CONTRAT">(
    "FACTURE"
  );
  const [selectedClientId, setSelectedClientId] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [paidAmount, setPaidAmount] = useState(0);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([
    { label: "", qty: 1, unitPrice: 0 },
  ]);

  // Formulaire Dépense Caisse
  const [expAmount, setExpAmount] = useState(0);
  const [expCategory, setExpCategory] = useState("CAISSE_JOUR");
  const [expDescription, setExpDescription] = useState("");

  const cleanAddress = getCleanAgencyAddress(agency.address);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = invoices.filter((inv) => {
      const reste = Math.max(0, (inv.totalAmount || 0) - (inv.paidAmount || 0));
      if (statusFilter === "UNPAID" && reste <= 0) return false;
      if (statusFilter === "PAID" && reste > 0) return false;
      if (
        (statusFilter === "FACTURE" ||
          statusFilter === "RECU" ||
          statusFilter === "CONTRAT") &&
        inv.docType !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (inv.number || "").toLowerCase().includes(q) ||
        (inv.clientName || "").toLowerCase().includes(q) ||
        (inv.clientPhone || "").toLowerCase().includes(q) ||
        (inv.subject || "").toLowerCase().includes(q) ||
        (inv.docType || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "AMOUNT_DESC") return (b.totalAmount || 0) - (a.totalAmount || 0);
      if (sortBy === "REMAINING_DESC") {
        const ra = Math.max(0, (a.totalAmount || 0) - (a.paidAmount || 0));
        const rb = Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0));
        return rb - ra;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [invoices, searchQuery, statusFilter, sortBy]);

  const filteredQuotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = quotes.filter((item) => {
      if (
        statusFilter !== "ALL" &&
        statusFilter !== "UNPAID" &&
        statusFilter !== "PAID" &&
        item.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (item.number || "").toLowerCase().includes(q) ||
        (item.clientName || "").toLowerCase().includes(q) ||
        (item.clientPhone || "").toLowerCase().includes(q) ||
        (item.subject || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "AMOUNT_DESC") return (b.totalAmount || 0) - (a.totalAmount || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [quotes, searchQuery, statusFilter, sortBy]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = todayExpenses.filter((ex) => {
      if (!q) return true;
      return (
        (ex.description || "").toLowerCase().includes(q) ||
        (ex.category || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "AMOUNT_DESC") return (b.amount || 0) - (a.amount || 0);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [todayExpenses, searchQuery, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || statusFilter !== "ALL" || sortBy !== "NEWEST";

  const handleSelectClient = (id: string) => {
    setSelectedClientId(id);
    const c = clients.find((item) => item.id === id);
    if (c) {
      setClientName(`${c.firstName} ${c.lastName}`.trim());
      setClientPhone(c.phone || "");
    }
  };

  const addLineItem = () => {
    setItems((prev) => [...prev, { label: "", qty: 1, unitPrice: 0 }]);
  };

  const updateLineItem = (
    index: number,
    field: keyof LineItem,
    value: string | number
  ) => {
    setItems((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              [field]: field === "label" ? String(value) : Number(value) || 0,
            }
          : row
      )
    );
  };

  const removeLineItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const draftTotal = items.reduce(
    (sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0),
    0
  );

  const resetDocForm = () => {
    setSelectedClientId("");
    setClientName("");
    setClientPhone("");
    setSubject("");
    setPaidAmount(0);
    setNotes("");
    setItems([{ label: "", qty: 1, unitPrice: 0 }]);
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !subject.trim()) return;
    setSubmitting(true);

    if (docModalType === "QUOTE") {
      const res = await createQuoteAction({
        clientName,
        clientPhone,
        clientId: selectedClientId || undefined,
        subject,
        items,
        notes,
      });
      setSubmitting(false);
      if (res.success) {
        setDocModalType(null);
        resetDocForm();
        router.refresh();
      }
    } else if (docModalType === "INVOICE") {
      const res = await createInvoiceAction({
        docType: docKind,
        clientName,
        clientPhone,
        clientId: selectedClientId || undefined,
        subject,
        items,
        paidAmount,
        notes,
      });
      setSubmitting(false);
      if (res.success) {
        setDocModalType(null);
        resetDocForm();
        router.refresh();
      }
    }
  };

  const handleConvertQuote = async (quoteId: string) => {
    setSubmitting(true);
    const res = await convertQuoteToInvoiceAction(quoteId);
    setSubmitting(false);
    if (res.success) {
      setTab("invoices");
      router.refresh();
    }
  };

  const handleRecordPayment = async (
    invoiceId: string,
    currentReste: number
  ) => {
    const input = prompt(
      `Montant à encaisser (Reste dû : ${currentReste} DA) :`,
      String(currentReste)
    );
    if (!input) return;
    const val = Number(input);
    if (!val || val <= 0) return;

    await recordInvoicePaymentAction(invoiceId, val);
    router.refresh();
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expAmount || !expDescription.trim()) return;
    setSubmitting(true);
    const res = await addCashExpenseAction({
      amount: expAmount,
      category: expCategory,
      description: expDescription,
    });
    setSubmitting(false);
    if (res.success) {
      setExpenseModalOpen(false);
      setExpAmount(0);
      setExpDescription("");
      router.refresh();
    }
  };

  const triggerPrint = (doc: any, kind: "DEVIS" | "FACTURE") => {
    let parsedItems: LineItem[] = [];
    try {
      parsedItems = JSON.parse(doc.itemsJson || "[]");
    } catch {
      parsedItems = [];
    }
    setPrintableDoc({ ...doc, kind, parsedItems });
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <>
      <div className="print:hidden max-w-7xl mx-auto space-y-8 pb-20">
        {/* HEADER */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <p className="text-emerald-400 text-xs font-black uppercase tracking-widest mb-1">
              Module 3 • Finance & Documents
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              Facturation, Devis PDF & Caisse du Jour
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              Génère des devis, factures, reçus et contrats imprimables, et suis la caisse quotidienne.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                resetDocForm();
                setDocModalType("QUOTE");
              }}
              className="px-5 py-3 bg-indigo-500 hover:bg-indigo-400 text-white font-black rounded-xl text-sm flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" /> Nouveau Devis
            </button>
            <button
              onClick={() => {
                resetDocForm();
                setDocKind("FACTURE");
                setDocModalType("INVOICE");
              }}
              className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-sm flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" /> Nouvelle Facture / Reçu
            </button>
          </div>
        </div>

        {/* CAISSE DU JOUR */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-slate-400">
                Encaissements du Jour
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white">
                {new Intl.NumberFormat("fr-DZ").format(cashSummary.todayInflows)}{" "}
                DA
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-slate-400">
                Sorties Caisse du Jour
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white">
                {new Intl.NumberFormat("fr-DZ").format(
                  cashSummary.todayOutflows
                )}{" "}
                DA
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 flex items-center justify-center">
              <Landmark className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-slate-400">
                Solde Net Caisse du Jour
              </p>
              <p
                className={`text-2xl font-black ${
                  cashSummary.todayNetCash >= 0
                    ? "text-emerald-600"
                    : "text-rose-600"
                }`}
              >
                {new Intl.NumberFormat("fr-DZ").format(cashSummary.todayNetCash)}{" "}
                DA
              </p>
            </div>
          </div>
        </div>

        {/* ONGLETS */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setTab("invoices");
              setStatusFilter("ALL");
            }}
            className={`px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all ${
              tab === "invoices"
                ? "bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            }`}
          >
            <Receipt className="w-4 h-4" /> Factures & Reçus (
            {filteredInvoices.length})
          </button>

          <button
            onClick={() => {
              setTab("quotes");
              setStatusFilter("ALL");
            }}
            className={`px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all ${
              tab === "quotes"
                ? "bg-slate-900 text-white dark:bg-indigo-500 dark:text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" /> Devis ({filteredQuotes.length})
          </button>

          <button
            onClick={() => {
              setTab("cash");
              setStatusFilter("ALL");
            }}
            className={`px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all ${
              tab === "cash"
                ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            }`}
          >
            <Wallet className="w-4 h-4" /> Caisse du Jour (
            {filteredExpenses.length})
          </button>
        </div>

        {/* BARRE DE RECHERCHE, FILTRE & TRI */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 md:p-5 rounded-3xl flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                tab === "cash"
                  ? "Rechercher une sortie de caisse par motif ou catégorie..."
                  : "Rechercher par numéro (FAC/DEV), client, téléphone ou objet..."
              }
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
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
            {tab === "invoices" && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
              >
                <option value="ALL">Tous les documents</option>
                <option value="UNPAID">Impayées / Reste à payer</option>
                <option value="PAID">Payées intégralement</option>
                <option value="FACTURE">Factures uniquement</option>
                <option value="RECU">Reçus uniquement</option>
                <option value="CONTRAT">Contrats uniquement</option>
              </select>
            )}

            {tab === "quotes" && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
              >
                <option value="ALL">Tous les statuts</option>
                <option value="BROUILLON">Brouillon</option>
                <option value="ENVOYE">Envoyé</option>
                <option value="ACCEPTE">Accepté</option>
                <option value="CONVERTI">Converti en facture</option>
              </select>
            )}

            <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
              >
                <option value="NEWEST">Plus récents</option>
                <option value="AMOUNT_DESC">Montant le plus élevé</option>
                {tab === "invoices" && (
                  <option value="REMAINING_DESC">Reste dû le plus élevé</option>
                )}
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
                <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser
              </button>
            )}
          </div>
        </div>

        {/* ONGLET FACTURES & REÇUS */}
        {tab === "invoices" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            {filteredInvoices.length === 0 ? (
              <p className="text-center py-10 text-slate-400 font-bold">
                {invoices.length === 0
                  ? "Aucune facture ou reçu enregistré pour le moment."
                  : "Aucune facture ne correspond à votre recherche."}
              </p>
            ) : (
              filteredInvoices.map((inv) => {
                const reste = Math.max(0, inv.totalAmount - inv.paidAmount);
                return (
                  <div
                    key={inv.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                          {inv.number}
                        </span>
                        <span className="text-xs font-black uppercase px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                          {inv.docType}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          {new Date(inv.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                      <h3 className="font-black text-slate-900 dark:text-white text-base mt-1.5">
                        {inv.clientName} — {inv.subject}
                      </h3>
                      <p className="text-xs font-bold text-slate-500 mt-0.5">
                        Total :{" "}
                        {new Intl.NumberFormat("fr-DZ").format(inv.totalAmount)}{" "}
                        DA • Payé :{" "}
                        <span className="text-emerald-600">
                          {new Intl.NumberFormat("fr-DZ").format(inv.paidAmount)}{" "}
                          DA
                        </span>{" "}
                        • Reste :{" "}
                        <span
                          className={
                            reste > 0 ? "text-rose-600" : "text-emerald-600"
                          }
                        >
                          {new Intl.NumberFormat("fr-DZ").format(reste)} DA
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {reste > 0 && (
                        <button
                          onClick={() => handleRecordPayment(inv.id, reste)}
                          className="px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-black"
                        >
                          Encaisser
                        </button>
                      )}
                      <button
                        onClick={() => triggerPrint(inv, "FACTURE")}
                        className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 hover:opacity-90"
                      >
                        <Printer className="w-4 h-4" /> PDF / Imprimer
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ONGLET DEVIS */}
        {tab === "quotes" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            {filteredQuotes.length === 0 ? (
              <p className="text-center py-10 text-slate-400 font-bold">
                {quotes.length === 0
                  ? "Aucun devis créé pour le moment."
                  : "Aucun devis ne correspond à votre recherche."}
              </p>
            ) : (
              filteredQuotes.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                        {q.number}
                      </span>
                      <span className="text-xs font-black uppercase px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                        {q.status}
                      </span>
                    </div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base mt-1.5">
                      {q.clientName} — {q.subject}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      Montant :{" "}
                      {new Intl.NumberFormat("fr-DZ").format(q.totalAmount)} DA
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {q.status !== "CONVERTI" && (
                      <button
                        disabled={submitting}
                        onClick={() => handleConvertQuote(q.id)}
                        className="px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-black flex items-center gap-1.5"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" /> Convertir en
                        Facture
                      </button>
                    )}
                    <button
                      onClick={() => triggerPrint(q, "DEVIS")}
                      className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5"
                    >
                      <Printer className="w-4 h-4" /> PDF / Imprimer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ONGLET CAISSE DU JOUR */}
        {tab === "cash" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Sorties de Caisse Enregistrées Aujourd&apos;hui
              </h3>
              <button
                onClick={() => setExpenseModalOpen(true)}
                className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded-xl text-xs font-black flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Nouvelle Sortie Caisse
              </button>
            </div>

            {filteredExpenses.length === 0 ? (
              <p className="text-center py-8 text-slate-400 font-bold">
                {todayExpenses.length === 0
                  ? "Aucune sortie de caisse enregistrée aujourd'hui."
                  : "Aucune sortie de caisse ne correspond à votre recherche."}
              </p>
            ) : (
              <div className="space-y-3">
                {filteredExpenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-black text-slate-900 dark:text-white text-sm">
                        {ex.description}
                      </p>
                      <p className="text-xs font-bold text-slate-400">
                        {ex.category}
                      </p>
                    </div>
                    <span className="font-black text-rose-600 text-base">
                      -{new Intl.NumberFormat("fr-DZ").format(ex.amount)} DA
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODAL CRÉATION DEVIS / FACTURE / REÇU / CONTRAT */}
        {docModalType && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  {docModalType === "QUOTE"
                    ? "Créer un Devis"
                    : "Créer un Document Financier"}
                </h3>
                <button
                  onClick={() => setDocModalType(null)}
                  className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateDocument} className="space-y-4">
                {docModalType === "INVOICE" && (
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Type de document
                    </label>
                    <select
                      value={docKind}
                      onChange={(e) => setDocKind(e.target.value as any)}
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                    >
                      <option value="FACTURE">Facture</option>
                      <option value="RECU">Reçu de paiement</option>
                      <option value="CONTRAT">Contrat de voyage</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Client existant (optionnel)
                  </label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="">Saisie manuelle...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName} {c.lastName} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Nom du Client *
                    </label>
                    <input
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Nom & Prénom"
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Téléphone
                    </label>
                    <input
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="0550..."
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Objet / Prestation *
                  </label>
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Ex: Omra Ramadan 15 Jours / Billet & Séjour Istanbul"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-black uppercase text-slate-500">
                      Détails des lignes
                    </label>
                    <button
                      type="button"
                      onClick={addLineItem}
                      className="text-xs font-black text-indigo-600 hover:underline"
                    >
                      + Ajouter une ligne
                    </button>
                  </div>

                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center"
                    >
                      <input
                        required
                        placeholder="Désignation"
                        value={item.label}
                        onChange={(e) =>
                          updateLineItem(idx, "label", e.target.value)
                        }
                        className="col-span-6 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                      />
                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) =>
                          updateLineItem(idx, "qty", e.target.value)
                        }
                        className="col-span-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-center"
                      />
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateLineItem(idx, "unitPrice", e.target.value)
                        }
                        className="col-span-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-right"
                      />
                      <button
                        type="button"
                        onClick={() => removeLineItem(idx)}
                        className="col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg flex justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex justify-between items-center">
                  <span className="font-black text-sm">Total Document :</span>
                  <span className="font-black text-xl text-emerald-600">
                    {new Intl.NumberFormat("fr-DZ").format(draftTotal)} DA
                  </span>
                </div>

                {docModalType === "INVOICE" && (
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Montant Versé / Encaissé (DA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(Number(e.target.value))}
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Notes / Conditions (Optionnel)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-slate-900 hover:bg-emerald-600 text-white font-black rounded-xl transition-colors"
                >
                  {submitting
                    ? "Enregistrement..."
                    : "Enregistrer le Document"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODAL SORTIE DE CAISSE */}
        {expenseModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Sortie de Caisse du Jour
                </h3>
                <button
                  onClick={() => setExpenseModalOpen(false)}
                  className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleAddExpense} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Montant (DA) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={expAmount}
                    onChange={(e) => setExpAmount(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Catégorie
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="CAISSE_JOUR">Frais Caisse du Jour</option>
                    <option value="FOURNISSEUR">Règlement Fournisseur</option>
                    <option value="BUREAU">Frais Bureau / Transport</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Motif *
                  </label>
                  <input
                    required
                    value={expDescription}
                    onChange={(e) => setExpDescription(e.target.value)}
                    placeholder="Ex: Achat fournitures, transport..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl"
                >
                  {submitting
                    ? "Enregistrement..."
                    : "Valider la Sortie de Caisse"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* DOCUMENT A4 IMPRIMABLE / PDF */}
      {printableDoc && (
        <div className="hidden print:block bg-white text-black p-10 font-sans text-sm min-h-screen">
          <div className="flex justify-between items-start border-b-2 border-black pb-5 mb-6">
            <div>
              <h1 className="text-2xl font-black uppercase">{agency.name}</h1>
              {cleanAddress && (
                <p className="text-gray-600 text-xs">{cleanAddress}</p>
              )}
              {agency.phone && (
                <p className="text-gray-600 text-xs">Tél : {agency.phone}</p>
              )}
            </div>
            <div className="text-right">
              <h2 className="text-xl font-black uppercase">
                {printableDoc.kind === "DEVIS"
                  ? "DEVIS COMMERCIAL"
                  : printableDoc.docType || "FACTURE"}
              </h2>
              <p className="font-mono font-bold text-sm">
                {printableDoc.number}
              </p>
              <p className="text-gray-600 text-xs">
                Date :{" "}
                {new Date(printableDoc.createdAt).toLocaleDateString("fr-FR")}
              </p>
            </div>
          </div>

          <div className="mb-6 p-4 bg-gray-50 border border-gray-300 rounded">
            <p className="text-xs font-black uppercase text-gray-500 mb-1">
              Client
            </p>
            <p className="font-black text-base">{printableDoc.clientName}</p>
            {printableDoc.clientPhone && (
              <p className="text-xs text-gray-600">
                {printableDoc.clientPhone}
              </p>
            )}
            <p className="text-xs font-bold mt-2">
              Objet : {printableDoc.subject}
            </p>
          </div>

          <table className="w-full border-collapse border border-gray-400 mb-6 text-xs">
            <thead>
              <tr className="bg-gray-200">
                <th className="border border-gray-400 p-2.5 text-left">
                  Désignation
                </th>
                <th className="border border-gray-400 p-2.5 text-center w-20">
                  Qté
                </th>
                <th className="border border-gray-400 p-2.5 text-right w-32">
                  Prix Unitaire
                </th>
                <th className="border border-gray-400 p-2.5 text-right w-36">
                  Total (DA)
                </th>
              </tr>
            </thead>
            <tbody>
              {(printableDoc.parsedItems || []).map(
                (row: LineItem, i: number) => (
                  <tr key={i}>
                    <td className="border border-gray-400 p-2.5 font-bold">
                      {row.label}
                    </td>
                    <td className="border border-gray-400 p-2.5 text-center">
                      {row.qty}
                    </td>
                    <td className="border border-gray-400 p-2.5 text-right">
                      {new Intl.NumberFormat("fr-DZ").format(row.unitPrice)} DA
                    </td>
                    <td className="border border-gray-400 p-2.5 text-right font-bold">
                      {new Intl.NumberFormat("fr-DZ").format(
                        row.qty * row.unitPrice
                      )}{" "}
                      DA
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>

          <div className="flex justify-end mb-8">
            <div className="w-72 space-y-2 text-xs border border-gray-300 p-4 rounded bg-gray-50">
              <div className="flex justify-between font-black text-sm">
                <span>TOTAL :</span>
                <span>
                  {new Intl.NumberFormat("fr-DZ").format(
                    printableDoc.totalAmount
                  )}{" "}
                  DA
                </span>
              </div>
              {typeof printableDoc.paidAmount === "number" && (
                <>
                  <div className="flex justify-between">
                    <span>Payé :</span>
                    <span>
                      {new Intl.NumberFormat("fr-DZ").format(
                        printableDoc.paidAmount
                      )}{" "}
                      DA
                    </span>
                  </div>
                  <div className="flex justify-between font-black border-t border-gray-300 pt-2">
                    <span>Reste à payer :</span>
                    <span>
                      {new Intl.NumberFormat("fr-DZ").format(
                        Math.max(
                          0,
                          printableDoc.totalAmount - printableDoc.paidAmount
                        )
                      )}{" "}
                      DA
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {printableDoc.notes && (
            <p className="text-xs text-gray-600 border-t border-gray-200 pt-3 mb-8">
              <strong>Notes :</strong> {printableDoc.notes}
            </p>
          )}

          <div className="flex justify-between pt-8 text-xs">
            <div>Cachet & Signature de l&apos;Agence</div>
            <div>Signature du Client</div>
          </div>

          <InventraPrintFooter />
        </div>
      )}
    </>
  );
}