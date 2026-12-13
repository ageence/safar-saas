"use client";
import { PhoneInput } from "@/components/phone-input";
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
import { useLanguage } from "@/components/language-provider";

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
  const { lang, dir, tr } = useLanguage();
  const isAr = lang === "ar";
const uiLang: "fr" | "ar" | "en" = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const dateLocale = lang === "en" ? "en-US" : "fr-FR";
  const currency = isAr ? "دج" : "DA";

  const docTypeLabel = (code: string) => {
    if (code === "FACTURE") return tr("FACTURE", "فاتورة", "INVOICE");
    if (code === "RECU") return tr("REÇU", "وصل دفع", "RECEIPT");
    if (code === "CONTRAT") return tr("CONTRAT", "عقد سفر", "CONTRACT");
    return code;
  };

  const quoteStatusLabel = (code: string) => {
    if (code === "BROUILLON") return tr("Brouillon", "مسودة", "Draft");
    if (code === "ENVOYE") return tr("Envoyé", "مرسل", "Sent");
    if (code === "ACCEPTE") return tr("Accepté", "مقبول", "Accepted");
    if (code === "CONVERTI") return tr("Converti", "محوّل لفاتورة", "Converted");
    return code;
  };

  const categoryLabel = (code: string) => {
    if (code === "CAISSE_JOUR")
      return tr("Frais Caisse du Jour", "مصاريف الصندوق اليومي", "Daily Cash Expenses");
    if (code === "FOURNISSEUR")
      return tr("Règlement Fournisseur", "تسديد مورد", "Supplier Payment");
    if (code === "BUREAU")
      return tr("Frais Bureau / Transport", "مصاريف المكتب / النقل", "Office / Transport");
    return code;
  };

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
      tr(
        `Montant à encaisser (Reste dû : ${currentReste} DA) :`,
        `المبلغ المراد تحصيله (المتبقي : ${currentReste} دج) :`,
        `Amount to collect (Balance due: ${currentReste} DA):`
      ),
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

  // IMPRESSION A4 ISOLÉE FACTURE / DEVIS / REÇU / CONTRAT (TOUJOURS BLANC + TRILINGUE)
  const triggerPrint = (doc: any, kind: "DEVIS" | "FACTURE") => {
    let parsedItems: LineItem[] = [];
    try {
      parsedItems = JSON.parse(doc.itemsJson || "[]");
    } catch {
      parsedItems = [];
    }

    const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n || 0);
    const docTitle =
      kind === "DEVIS"
        ? tr("DEVIS COMMERCIAL", "عرض سعر تجاري", "COMMERCIAL QUOTE")
        : docTypeLabel(doc.docType || "FACTURE");
    const dateStr = new Date(doc.createdAt).toLocaleDateString(dateLocale);
    const alignStart = isAr ? "right" : "left";
    const alignEnd = isAr ? "left" : "right";

    const rowsHtml = parsedItems
      .map(
        (row) => `
        <tr>
          <td style="font-weight:700;">${escapeHtml(row.label)}</td>
          <td style="text-align:center;">${row.qty}</td>
          <td style="text-align:${alignEnd};">${fmt(row.unitPrice)} ${currency}</td>
          <td style="text-align:${alignEnd}; font-weight:700;">${fmt(
            row.qty * row.unitPrice
          )} ${currency}</td>
        </tr>`
      )
      .join("");

    const paidSection =
      typeof doc.paidAmount === "number"
        ? `
          <div class="tot-row"><span>${tr("Payé", "المدفوع", "Paid")} :</span><span>${fmt(
            doc.paidAmount
          )} ${currency}</span></div>
          <div class="tot-row bold border-top">
            <span>${tr("Reste à payer", "المتبقي للدفع", "Balance Due")} :</span>
            <span>${fmt(
              Math.max(0, (doc.totalAmount || 0) - doc.paidAmount)
            )} ${currency}</span>
          </div>`
        : "";

    const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(doc.number)} — ${escapeHtml(agency.name)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root, html, body { color-scheme: light only !important; margin: 0; padding: 0; background: #ffffff !important; background-color: #ffffff !important; color: #0f172a !important; font-family: Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .header h2 { margin: 0; font-size: 16px; font-weight: 900; text-transform: uppercase; text-align: ${alignEnd}; color: #0f172a; }
    .muted { color: #475569; margin: 2px 0 0 0; font-size: 11px; }
    .client-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 11.5px; }
    th, td { border: 1px solid #94a3b8; padding: 8px 10px; text-align: ${alignStart}; color: #0f172a; background: #ffffff; }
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
      ${agency.phone ? `<p class="muted" dir="ltr">${tr("Tél", "الهاتف", "Tel")} : ${escapeHtml(agency.phone)}</p>` : ""}
    </div>
    <div style="text-align:${alignEnd};">
      <h2>${escapeHtml(docTitle)}</h2>
      <p style="margin:3px 0 0 0; font-family:monospace; font-weight:700;">${escapeHtml(doc.number)}</p>
      <p class="muted">${tr("Date", "التاريخ", "Date")} : ${escapeHtml(dateStr)}</p>
    </div>
  </div>

  <div class="client-box">
    <div style="font-size:10px; font-weight:800; text-transform:uppercase; color:#64748b;">${tr("Client", "العميل", "Client")}</div>
    <div style="font-size:15px; font-weight:900; margin-top:2px;">${escapeHtml(doc.clientName)}</div>
    ${doc.clientPhone ? `<div class="muted" dir="ltr">${escapeHtml(doc.clientPhone)}</div>` : ""}
    <div style="margin-top:6px; font-weight:700;">${tr("Objet", "الموضوع", "Subject")} : ${escapeHtml(doc.subject)}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th>${tr("Désignation", "البيان", "Description")}</th>
        <th style="text-align:center; width:65px;">${tr("Qté", "الكمية", "Qty")}</th>
        <th style="text-align:${alignEnd}; width:120px;">${tr("Prix Unitaire", "سعر الوحدة", "Unit Price")}</th>
        <th style="text-align:${alignEnd}; width:130px;">${tr("Total", "المجموع", "Total")} (${currency})</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="totals-wrap">
    <div class="totals">
      <div class="tot-row bold"><span>${tr("TOTAL", "الإجمالي", "TOTAL")} :</span><span>${fmt(doc.totalAmount)} ${currency}</span></div>
      ${paidSection}
    </div>
  </div>

  ${
    doc.notes
      ? `<p class="muted" style="border-top:1px solid #e2e8f0; padding-top:8px;"><strong>${tr("Notes", "ملاحظات", "Notes")} :</strong> ${escapeHtml(
          doc.notes
        )}</p>`
      : ""
  }

  <div class="sigs">
    <div>${tr("Cachet & Signature de l'Agence", "ختم وتوقيع الوكالة", "Agency Stamp & Signature")}</div>
    <div>${tr("Signature du Client", "توقيع العميل", "Client Signature")}</div>
  </div>

  <div class="footer">
    ${escapeHtml(INVENTRA_BRAND.fullName)} • ${escapeHtml(
      INVENTRA_BRAND.phoneDisplay
    )} • ${escapeHtml(INVENTRA_BRAND.email)}
  </div>
</body>
</html>`;

    printIsolatedHtml(html);
  };

  // IMPRESSION A4 ISOLÉE CAISSE DU JOUR (TOUJOURS BLANC + TRILINGUE)
  const triggerPrintCashReport = () => {
    const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n || 0);
    const todayStr = new Date().toLocaleDateString(dateLocale);
    const alignStart = isAr ? "right" : "left";
    const alignEnd = isAr ? "left" : "right";

    const rowsHtml =
      todayExpenses.length > 0
        ? todayExpenses
            .map(
              (ex, i) => `
              <tr>
                <td style="text-align:center;">${i + 1}</td>
                <td>${escapeHtml(categoryLabel(ex.category))}</td>
                <td style="font-weight:700;">${escapeHtml(ex.description)}</td>
                <td style="text-align:${alignEnd}; font-weight:700; color:#dc2626;">-${fmt(
                  ex.amount
                )} ${currency}</td>
              </tr>`
            )
            .join("")
        : `<tr><td colspan="4" style="text-align:center; color:#64748b;">${tr(
            "Aucune sortie de caisse enregistrée aujourd'hui",
            "لا توجد مصاريف مسجلة اليوم",
            "No cash expenses recorded today"
          )}</td></tr>`;

    const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${tr("Rapport Caisse du Jour", "تقرير الصندوق اليومي", "Daily Cash Report")} — ${escapeHtml(todayStr)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root, html, body { color-scheme: light only !important; margin: 0; padding: 0; background: #ffffff !important; background-color: #ffffff !important; color: #0f172a !important; font-family: Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .header h2 { margin: 0; font-size: 16px; font-weight: 900; text-transform: uppercase; text-align: ${alignEnd}; color: #0f172a; }
    .muted { color: #475569; margin: 2px 0 0 0; font-size: 11px; }
    .kpi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .kpi-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
    .kpi-lbl { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; }
    .kpi-val { font-size: 16px; font-weight: 900; margin-top: 4px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11.5px; }
    th, td { border: 1px solid #94a3b8; padding: 8px 10px; text-align: ${alignStart}; color: #0f172a; background: #ffffff; }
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
      ${agency.phone ? `<p class="muted" dir="ltr">${tr("Tél", "الهاتف", "Tel")} : ${escapeHtml(agency.phone)}</p>` : ""}
    </div>
    <div style="text-align:${alignEnd};">
      <h2>${tr("RAPPORT CAISSE DU JOUR", "تقرير الصندوق اليومي", "DAILY CASH REPORT")}</h2>
      <p class="muted">${tr("Date", "التاريخ", "Date")} : ${escapeHtml(todayStr)}</p>
    </div>
  </div>

  <div class="kpi">
    <div class="kpi-card">
      <div class="kpi-lbl">${tr("Encaissements du Jour", "مداخيل اليوم", "Today's Inflows")}</div>
      <div class="kpi-val" style="color:#059669;">${fmt(cashSummary.todayInflows)} ${currency}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-lbl">${tr("Sorties Caisse du Jour", "مصاريف اليوم", "Today's Outflows")}</div>
      <div class="kpi-val" style="color:#dc2626;">${fmt(cashSummary.todayOutflows)} ${currency}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-lbl">${tr("Solde Net Caisse", "الرصيد الصافي للصندوق", "Net Cash Balance")}</div>
      <div class="kpi-val">${fmt(cashSummary.todayNetCash)} ${currency}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="text-align:center; width:45px;">N°</th>
        <th style="width:150px;">${tr("Catégorie", "الفئة", "Category")}</th>
        <th>${tr("Motif", "السبب / البيان", "Reason")}</th>
        <th style="text-align:${alignEnd}; width:130px;">${tr("Montant", "المبلغ", "Amount")}</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="sigs">
    <div>${tr("Responsable Caisse", "مسؤول الصندوق", "Cashier")}</div>
    <div>${tr("Visa Direction / Cachet Agence", "تأشيرة الإدارة / ختم الوكالة", "Management / Agency Stamp")}</div>
  </div>

  <div class="footer">
    ${escapeHtml(INVENTRA_BRAND.fullName)} • ${escapeHtml(
      INVENTRA_BRAND.phoneDisplay
    )} • ${escapeHtml(INVENTRA_BRAND.email)}
  </div>
</body>
</html>`;

    printIsolatedHtml(html);
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-emerald-400 text-xs font-black uppercase tracking-widest mb-1">
            {tr("Finance & Documents", "المالية والوثائق", "Finance & Documents")}
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            {tr(
              "Facturation, Devis PDF & Caisse du Jour",
              "الفوترة، عروض الأسعار PDF والصندوق اليومي",
              "Invoices, PDF Quotes & Daily Cash"
            )}
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            {tr(
              "Génère des devis, factures, reçus et contrats imprimables, et suis la caisse quotidienne.",
              "أنشئ عروض الأسعار، الفواتير، الإيصالات وعقود السفر القابلة للطباعة، وتابع الصندوق اليومي.",
              "Generate printable quotes, invoices, receipts and contracts, and monitor daily cash."
            )}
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
            <Plus className="w-4 h-4" />{" "}
            {tr("Nouveau Devis", "عرض سعر جديد", "New Quote")}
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
            <Plus className="w-4 h-4" />{" "}
            {tr("Nouvelle Facture / Reçu", "فاتورة / وصل جديد", "New Invoice / Receipt")}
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
              {tr("Encaissements du Jour", "مداخيل اليوم", "Today's Inflows")}
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white">
              {new Intl.NumberFormat("fr-DZ").format(cashSummary.todayInflows)}{" "}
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
              {tr("Sorties Caisse du Jour", "مصاريف اليوم", "Today's Outflows")}
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white">
              {new Intl.NumberFormat("fr-DZ").format(cashSummary.todayOutflows)}{" "}
              {currency}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 flex items-center justify-center">
            <Landmark className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              {tr("Solde Net Caisse du Jour", "الرصيد الصافي اليوم", "Net Daily Cash")}
            </p>
            <p
              className={`text-2xl font-black ${
                cashSummary.todayNetCash >= 0
                  ? "text-emerald-600"
                  : "text-rose-600"
              }`}
            >
              {new Intl.NumberFormat("fr-DZ").format(cashSummary.todayNetCash)}{" "}
              {currency}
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
          <Receipt className="w-4 h-4" />{" "}
          {tr("Factures & Reçus", "الفواتير والإيصالات", "Invoices & Receipts")} (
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
          <FileSpreadsheet className="w-4 h-4" />{" "}
          {tr("Devis", "عروض الأسعار", "Quotes")} ({filteredQuotes.length})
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
          <Wallet className="w-4 h-4" />{" "}
          {tr("Caisse du Jour", "الصندوق اليومي", "Daily Cash")} (
          {filteredExpenses.length})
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
            placeholder={
              tab === "cash"
                ? tr(
                    "Rechercher une sortie de caisse par motif ou catégorie...",
                    "ابحث في مصاريف الصندوق بالسبب أو الفئة...",
                    "Search cash expense by reason or category..."
                  )
                : tr(
                    "Rechercher par numéro (FAC/DEV), client, téléphone ou objet...",
                    "ابحث بالرقم، اسم العميل، الهاتف أو الموضوع...",
                    "Search by number, client, phone, or subject..."
                  )
            }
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
          {tab === "invoices" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="ALL">
                {tr("Tous les documents", "كل الوثائق", "All documents")}
              </option>
              <option value="UNPAID">
                {tr("Impayées / Reste à payer", "غير خالصة / متبقي", "Unpaid / Balance due")}
              </option>
              <option value="PAID">
                {tr("Payées intégralement", "مدفوعة بالكامل", "Paid in full")}
              </option>
              <option value="FACTURE">
                {tr("Factures uniquement", "الفواتير فقط", "Invoices only")}
              </option>
              <option value="RECU">
                {tr("Reçus uniquement", "الإيصالات فقط", "Receipts only")}
              </option>
              <option value="CONTRAT">
                {tr("Contrats uniquement", "العقود فقط", "Contracts only")}
              </option>
            </select>
          )}

          {tab === "quotes" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="ALL">
                {tr("Tous les statuts", "كل الحالات", "All statuses")}
              </option>
              <option value="BROUILLON">{quoteStatusLabel("BROUILLON")}</option>
              <option value="ENVOYE">{quoteStatusLabel("ENVOYE")}</option>
              <option value="ACCEPTE">{quoteStatusLabel("ACCEPTE")}</option>
              <option value="CONVERTI">{quoteStatusLabel("CONVERTI")}</option>
            </select>
          )}

          <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="NEWEST">
                {tr("Plus récents", "الأحدث أولاً", "Newest first")}
              </option>
              <option value="AMOUNT_DESC">
                {tr("Montant le plus élevé", "الأعلى مبلغاً", "Highest amount")}
              </option>
              {tab === "invoices" && (
                <option value="REMAINING_DESC">
                  {tr("Reste dû le plus élevé", "الأعلى ديناً متبقياً", "Highest balance due")}
                </option>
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
              <RotateCcw className="w-3.5 h-3.5" />{" "}
              {tr("Réinitialiser", "إعادة ضبط", "Reset")}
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
                ? tr(
                    "Aucune facture ou reçu enregistré pour le moment.",
                    "لا توجد فواتير أو إيصالات مسجلة حالياً.",
                    "No invoices or receipts recorded yet."
                  )
                : tr(
                    "Aucune facture ne correspond à votre recherche.",
                    "لا توجد فاتورة مطابقة لبحثك.",
                    "No invoices match your search."
                  )}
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
                        {docTypeLabel(inv.docType)}
                      </span>
                      <span className="text-xs font-bold text-slate-400" dir="ltr">
                        {new Date(inv.createdAt).toLocaleDateString(dateLocale)}
                      </span>
                    </div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base mt-1.5">
                      {inv.clientName} — {inv.subject}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      {tr("Total", "الإجمالي", "Total")} :{" "}
                      {new Intl.NumberFormat("fr-DZ").format(inv.totalAmount)}{" "}
                      {currency} • {tr("Payé", "المدفوع", "Paid")} :{" "}
                      <span className="text-emerald-600">
                        {new Intl.NumberFormat("fr-DZ").format(inv.paidAmount)}{" "}
                        {currency}
                      </span>{" "}
                      • {tr("Reste", "المتبقي", "Due")} :{" "}
                      <span
                        className={
                          reste > 0 ? "text-rose-600" : "text-emerald-600"
                        }
                      >
                        {new Intl.NumberFormat("fr-DZ").format(reste)} {currency}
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
                        {tr("Encaisser", "تحصيل", "Collect")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => triggerPrint(inv, "FACTURE")}
                      className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 hover:opacity-90"
                    >
                      <Printer className="w-4 h-4" />{" "}
                      {tr("PDF / Imprimer", "طباعة / PDF", "PDF / Print")}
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
                ? tr(
                    "Aucun devis créé pour le moment.",
                    "لا توجد عروض أسعار حالياً.",
                    "No quotes created yet."
                  )
                : tr(
                    "Aucun devis ne correspond à votre recherche.",
                    "لا يوجد عرض سعر مطابق لبحثك.",
                    "No quotes match your search."
                  )}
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
                      {quoteStatusLabel(q.status)}
                    </span>
                  </div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base mt-1.5">
                    {q.clientName} — {q.subject}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    {tr("Montant", "المبلغ", "Amount")} :{" "}
                    {new Intl.NumberFormat("fr-DZ").format(q.totalAmount)}{" "}
                    {currency}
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
                      <ArrowRightLeft className="w-3.5 h-3.5" />{" "}
                      {tr("Convertir en Facture", "تحويل إلى فاتورة", "Convert to Invoice")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => triggerPrint(q, "DEVIS")}
                    className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />{" "}
                    {tr("PDF / Imprimer", "طباعة / PDF", "PDF / Print")}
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
              {tr(
                "Sorties de Caisse Enregistrées Aujourd'hui",
                "مصاريف الصندوق المسجلة اليوم",
                "Cash Outflows Recorded Today"
              )}
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={triggerPrintCashReport}
                className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 hover:opacity-90"
              >
                <Printer className="w-4 h-4" />{" "}
                {tr("Imprimer Caisse PDF", "طباعة الصندوق PDF", "Print Cash PDF")}
              </button>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(true)}
                className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded-xl text-xs font-black flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />{" "}
                {tr("Nouvelle Sortie Caisse", "مصروف جديد", "New Cash Outflow")}
              </button>
            </div>
          </div>

          {filteredExpenses.length === 0 ? (
            <p className="text-center py-8 text-slate-400 font-bold">
              {todayExpenses.length === 0
                ? tr(
                    "Aucune sortie de caisse enregistrée aujourd'hui.",
                    "لا توجد مصاريف مسجلة اليوم.",
                    "No cash outflows recorded today."
                  )
                : tr(
                    "Aucune sortie de caisse ne correspond à votre recherche.",
                    "لا توجد مصاريف مطابقة لبحثك.",
                    "No cash outflows match your search."
                  )}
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
                      {categoryLabel(ex.category)}
                    </p>
                  </div>
                  <span className="font-black text-rose-600 text-base">
                    -{new Intl.NumberFormat("fr-DZ").format(ex.amount)} {currency}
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
                  ? tr("Créer un Devis", "إنشاء عرض سعر", "Create a Quote")
                  : tr("Créer un Document Financier", "إنشاء وثيقة مالية", "Create Financial Document")}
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
                    {tr("Type de document", "نوع الوثيقة", "Document type")}
                  </label>
                  <select
                    value={docKind}
                    onChange={(e) => setDocKind(e.target.value as any)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="FACTURE">{docTypeLabel("FACTURE")}</option>
                    <option value="RECU">{docTypeLabel("RECU")}</option>
                    <option value="CONTRAT">{docTypeLabel("CONTRAT")}</option>
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Client existant (optionnel)", "عميل مسجل (اختياري)", "Existing client (optional)")}
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="">
                    {tr("Saisie manuelle...", "إدخال يدوي...", "Manual entry...")}
                  </option>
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
                    {tr("Nom du Client *", "اسم العميل *", "Client Name *")}
                  </label>
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder={tr("Nom & Prénom", "الاسم واللقب", "Full Name")}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Téléphone", "الهاتف", "Phone")}
                  </label>
                  <PhoneInput
                    value={clientPhone}
                    onChange={setClientPhone}
                    lang={uiLang}
                    variant="default"
                    placeholder="550 12 34 56"
                    className="mt-1 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Objet / Prestation *", "الموضوع / الخدمة *", "Subject / Service *")}
                </label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={tr(
                    "Ex: Omra Ramadan 15 Jours / Billet & Séjour Istanbul",
                    "مثال: عمرة رمضان 15 يوماً / تذكرة وإقامة إسطنبول",
                    "e.g. Ramadan Umrah 15 Days / Istanbul Flight & Hotel"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Détails des lignes", "تفاصيل البنود", "Line items")}
                  </label>
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="text-xs font-black text-indigo-600 hover:underline"
                  >
                    {tr("+ Ajouter une ligne", "+ إضافة سطر", "+ Add line")}
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center"
                  >
                    <input
                      required
                      placeholder={tr("Désignation", "البيان", "Description")}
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
                <span className="font-black text-sm">
                  {tr("Total Document :", "إجمالي الوثيقة :", "Document Total:")}
                </span>
                <span className="font-black text-xl text-emerald-600">
                  {new Intl.NumberFormat("fr-DZ").format(draftTotal)} {currency}
                </span>
              </div>

              {docModalType === "INVOICE" && (
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Montant Versé / Encaissé (DA)", "المبلغ المدفوع (دج)", "Paid Amount (DA)")}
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
                  {tr("Notes / Conditions (Optionnel)", "ملاحظات / شروط (اختياري)", "Notes / Terms (Optional)")}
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
                  ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                  : tr("Enregistrer le Document", "حفظ الوثيقة", "Save Document")}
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
                {tr("Sortie de Caisse du Jour", "مصروف جديد من الصندوق", "Daily Cash Outflow")}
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
                  {tr("Montant (DA) *", "المبلغ (دج) *", "Amount (DA) *")}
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
                  {tr("Catégorie", "الفئة", "Category")}
                </label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="CAISSE_JOUR">{categoryLabel("CAISSE_JOUR")}</option>
                  <option value="FOURNISSEUR">{categoryLabel("FOURNISSEUR")}</option>
                  <option value="BUREAU">{categoryLabel("BUREAU")}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Motif *", "السبب *", "Reason *")}
                </label>
                <input
                  required
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder={tr(
                    "Ex: Achat fournitures, transport...",
                    "مثال: شراء مستلزمات، نقل...",
                    "e.g. Supplies, transport..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl"
              >
                {submitting
                  ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                  : tr("Valider la Sortie de Caisse", "تأكيد المصروف", "Save Cash Outflow")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}