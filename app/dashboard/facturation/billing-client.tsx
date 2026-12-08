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
import { INVENTRA_BRAND } from "@/lib/brand";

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

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printIsolatedHtml(html: string) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const docIframe = iframe.contentWindow?.document;
  if (!docIframe || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  docIframe.open();
  docIframe.write(html);
  docIframe.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 60000);
    }
  }, 150);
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
  const [submitting, setSubmitting] = useState(false);

  // Recherche, Filtres & Tri
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<
    "NEWEST" | "AMOUNT_DESC" | "REMAINING_DESC"
  >("NEWEST");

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
      if (sortBy === "AMOUNT_DESC")
        return (b.totalAmount || 0) - (a.totalAmount || 0);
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
      if (sortBy === "AMOUNT_DESC")
        return (b.totalAmount || 0) - (a.totalAmount || 0);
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
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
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

  // IMPRESSION A4 ISOLÉE FACTURE / DEVIS / REÇU / CONTRAT (TOUJOURS BLANC)
  const triggerPrint = (doc: any, kind: "DEVIS" | "FACTURE") => {
    let parsedItems: LineItem[] = [];
    try {
      parsedItems = JSON.parse(doc.itemsJson || "[]");
    } catch {
      parsedItems = [];
    }

    const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n || 0);
    const docTitle =
      kind === "DEVIS" ? "DEVIS COMMERCIAL" : doc.docType || "FACTURE";
    const dateStr = new Date(doc.createdAt).toLocaleDateString("fr-FR");

    const rowsHtml = parsedItems
      .map(
        (row) => `
        <tr>
          <td style="font-weight:700;">${escapeHtml(row.label)}</td>
          <td style="text-align:center;">${row.qty}</td>
          <td style="text-align:right;">${fmt(row.unitPrice)} DA</td>
          <td style="text-align:right; font-weight:700;">${fmt(
            row.qty * row.unitPrice
          )} DA</td>
        </tr>`
      )
      .join("");

    const paidSection =
      typeof doc.paidAmount === "number"
        ? `
          <div class="tot-row"><span>Payé :</span><span>${fmt(
            doc.paidAmount
          )} DA</span></div>
          <div class="tot-row bold border-top">
            <span>Reste à payer :</span>
            <span>${fmt(
              Math.max(0, (doc.totalAmount || 0) - doc.paidAmount)
            )} DA</span>
          </div>`
        : "";

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(doc.number)} — ${escapeHtml(agency.name)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root, html, body { color-scheme: light only !important; margin: 0; padding: 0; background: #ffffff !important; background-color: #ffffff !important; color: #0f172a !important; font-family: Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .header h2 { margin: 0; font-size: 16px; font-weight: 900; text-transform: uppercase; text-align: right; color: #0f172a; }
    .muted { color: #475569; margin: 2px 0 0 0; font-size: 11px; }
    .client-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 11.5px; }
    th, td { border: 1px solid #94a3b8; padding: 8px 10px; text-align: left; color: #0f172a; background: #ffffff; }
    th { background: #e2e8f0 !important; font-weight: 800; text-transform: uppercase; font-size: 10.5px; }
    .totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 22px; }
    .totals { width: 270px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; }
    .tot-row { display: flex; justify-content: space-between; margin: 4px 0; }
    .bold { font-weight: 900; font-size: 13px; }
    .border-top { border-top: 1px solid #cbd5e1; padding-top: 6px; margin-top: 6px; }
    .sigs { display: flex; justify-content: space-between; margin-top: 40px; font-weight: 700; }
    .footer { margin-top: 36px; padding-top: 8px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 9.5px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(agency.name)}</h1>
      ${cleanAddress ? `<p class="muted">${escapeHtml(cleanAddress)}</p>` : ""}
      ${agency.phone ? `<p class="muted">Tél : ${escapeHtml(agency.phone)}</p>` : ""}
    </div>
    <div style="text-align:right;">
      <h2>${escapeHtml(docTitle)}</h2>
      <p style="margin:3px 0 0 0; font-family:monospace; font-weight:700;">${escapeHtml(doc.number)}</p>
      <p class="muted">Date : ${escapeHtml(dateStr)}</p>
    </div>
  </div>

  <div class="client-box">
    <div style="font-size:10px; font-weight:800; text-transform:uppercase; color:#64748b;">Client</div>
    <div style="font-size:15px; font-weight:900; margin-top:2px;">${escapeHtml(doc.clientName)}</div>
    ${doc.clientPhone ? `<div class="muted">${escapeHtml(doc.clientPhone)}</div>` : ""}
    <div style="margin-top:6px; font-weight:700;">Objet : ${escapeHtml(doc.subject)}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Désignation</th>
        <th style="text-align:center; width:65px;">Qté</th>
        <th style="text-align:right; width:120px;">Prix Unitaire</th>
        <th style="text-align:right; width:130px;">Total (DA)</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="totals-wrap">
    <div class="totals">
      <div class="tot-row bold"><span>TOTAL :</span><span>${fmt(doc.totalAmount)} DA</span></div>
      ${paidSection}
    </div>
  </div>

  ${
    doc.notes
      ? `<p class="muted" style="border-top:1px solid #e2e8f0; padding-top:8px;"><strong>Notes :</strong> ${escapeHtml(
          doc.notes
        )}</p>`
      : ""
  }

  <div class="sigs">
    <div>Cachet &amp; Signature de l'Agence</div>
    <div>Signature du Client</div>
  </div>

  <div class="footer">
    Édité via <strong>${escapeHtml(INVENTRA_BRAND.fullName)}</strong> • ${escapeHtml(
      INVENTRA_BRAND.phoneDisplay
    )} • ${escapeHtml(INVENTRA_BRAND.email)}
  </div>
</body>
</html>`;

    printIsolatedHtml(html);
  };

  // IMPRESSION A4 ISOLÉE CAISSE DU JOUR (TOUJOURS BLANC)
  const triggerPrintCashReport = () => {
    const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n || 0);
    const todayStr = new Date().toLocaleDateString("fr-FR");
    const rowsHtml =
      todayExpenses.length > 0
        ? todayExpenses
            .map(
              (ex, i) => `
              <tr>
                <td style="text-align:center;">${i + 1}</td>
                <td>${escapeHtml(ex.category)}</td>
                <td style="font-weight:700;">${escapeHtml(ex.description)}</td>
                <td style="text-align:right; font-weight:700; color:#dc2626;">-${fmt(
                  ex.amount
                )} DA</td>
              </tr>`
            )
            .join("")
        : `<tr><td colspan="4" style="text-align:center; color:#64748b;">Aucune sortie de caisse enregistrée aujourd'hui</td></tr>`;

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Rapport Caisse du Jour — ${escapeHtml(todayStr)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root, html, body { color-scheme: light only !important; margin: 0; padding: 0; background: #ffffff !important; background-color: #ffffff !important; color: #0f172a !important; font-family: Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .header h2 { margin: 0; font-size: 16px; font-weight: 900; text-transform: uppercase; text-align: right; color: #0f172a; }
    .muted { color: #475569; margin: 2px 0 0 0; font-size: 11px; }
    .kpi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .kpi-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
    .kpi-lbl { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; }
    .kpi-val { font-size: 16px; font-weight: 900; margin-top: 4px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11.5px; }
    th, td { border: 1px solid #94a3b8; padding: 8px 10px; text-align: left; color: #0f172a; background: #ffffff; }
    th { background: #e2e8f0 !important; font-weight: 800; text-transform: uppercase; font-size: 10.5px; }
    .sigs { display: flex; justify-content: space-between; margin-top: 40px; font-weight: 700; }
    .footer { margin-top: 36px; padding-top: 8px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 9.5px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(agency.name)}</h1>
      ${cleanAddress ? `<p class="muted">${escapeHtml(cleanAddress)}</p>` : ""}
      ${agency.phone ? `<p class="muted">Tél : ${escapeHtml(agency.phone)}</p>` : ""}
    </div>
    <div style="text-align:right;">
      <h2>RAPPORT CAISSE DU JOUR</h2>
      <p class="muted">Date : ${escapeHtml(todayStr)}</p>
    </div>
  </div>

  <div class="kpi">
    <div class="kpi-card">
      <div class="kpi-lbl">Encaissements du Jour</div>
      <div class="kpi-val" style="color:#059669;">${fmt(cashSummary.todayInflows)} DA</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-lbl">Sorties Caisse du Jour</div>
      <div class="kpi-val" style="color:#dc2626;">${fmt(cashSummary.todayOutflows)} DA</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-lbl">Solde Net Caisse</div>
      <div class="kpi-val">${fmt(cashSummary.todayNetCash)} DA</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="text-align:center; width:45px;">N°</th>
        <th style="width:150px;">Catégorie</th>
        <th>Motif</th>
        <th style="text-align:right; width:130px;">Montant</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="sigs">
    <div>Responsable Caisse</div>
    <div>Visa Direction / Cachet Agence</div>
  </div>

  <div class="footer">
    Édité via <strong>${escapeHtml(INVENTRA_BRAND.fullName)}</strong> • ${escapeHtml(
      INVENTRA_BRAND.phoneDisplay
    )} • ${escapeHtml(INVENTRA_BRAND.email)}
  </div>
</body>
</html>`;

    printIsolatedHtml(html);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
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
            type="button"
            onClick={() => {
              resetDocForm();
              setDocModalType("QUOTE");
            }}
            className="px-5 py-3 bg-indigo-500 hover:bg-indigo-400 text-white font-black rounded-xl text-sm flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" /> Nouveau Devis
          </button>
          <button
            type="button"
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
              {new Intl.NumberFormat("fr-DZ").format(cashSummary.todayOutflows)}{" "}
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
          type="button"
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
          type="button"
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
          type="button"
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
                        type="button"
                        onClick={() => handleRecordPayment(inv.id, reste)}
                        className="px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-black"
                      >
                        Encaisser
                      </button>
                    )}
                    <button
                      type="button"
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
                      type="button"
                      disabled={submitting}
                      onClick={() => handleConvertQuote(q.id)}
                      className="px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-black flex items-center gap-1.5"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Convertir en
                      Facture
                    </button>
                  )}
                  <button
                    type="button"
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
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Sorties de Caisse Enregistrées Aujourd&apos;hui
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={triggerPrintCashReport}
                className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 hover:opacity-90"
              >
                <Printer className="w-4 h-4" /> Imprimer Caisse PDF
              </button>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(true)}
                className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded-xl text-xs font-black flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Nouvelle Sortie Caisse
              </button>
            </div>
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
                type="button"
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
                {submitting ? "Enregistrement..." : "Enregistrer le Document"}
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
                type="button"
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
  );
}