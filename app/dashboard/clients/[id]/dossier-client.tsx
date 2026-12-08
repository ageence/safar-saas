"use client";

import {
  ArrowLeft,
  User,
  PlaneTakeoff,
  Wallet,
  CheckCircle2,
  Printer,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { DocumentManager } from "./document-manager";
import { useLanguage } from "@/components/language-provider";
import { INVENTRA_BRAND } from "@/lib/brand";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function DossierClient({
  agency,
  booking,
  payments,
  documents,
  totalPrice,
  totalPaid,
  remaining,
  isPaid,
  addPaymentAction,
  addDocumentAction,
}: any) {
  const { t, lang } = useLanguage();
  const isAr = lang === "ar";

  // IMPRESSION REÇU A4 ISOLÉE (FOND BLANC PUR, INSENSIBLE AU MODE SOMBRE)
  const handlePrintReceipt = () => {
    const fmt = (n: number) =>
      new Intl.NumberFormat("fr-DZ").format(Math.round(n || 0));
    const ref = `#${String(booking.id || "").slice(-6).toUpperCase()}`;
    const todayStr = new Date().toLocaleDateString(
      lang === "en" ? "en-US" : "fr-FR"
    );
    const agencyName = agency?.name || "Agence de Voyage";
    const agencyPhone = agency?.phone || "";
    const agencyAddress = agency?.address || "";
    const clientFullName =
      `${booking.client?.lastName || ""} ${booking.client?.firstName || ""}`.trim() ||
      "—";
    const safeRemaining = remaining > 0 ? remaining : 0;

    const paymentRowsHtml =
      payments && payments.length > 0
        ? payments
            .map(
              (p: any, idx: number) => `
              <tr>
                <td style="text-align:center;">${idx + 1}</td>
                <td>${escapeHtml(
                  new Date(p.createdAt).toLocaleDateString(
                    lang === "en" ? "en-US" : "fr-FR"
                  )
                )}</td>
                <td>${escapeHtml(p.method || "ESPÈCES")}</td>
                <td style="text-align:right; font-weight:700;">${fmt(p.amount)} DA</td>
              </tr>`
            )
            .join("")
        : `<tr><td colspan="4" style="text-align:center; color:#64748b;">Aucun versement enregistré</td></tr>`;

    const html = `<!DOCTYPE html>
<html lang="${isAr ? "ar" : lang === "en" ? "en" : "fr"}" dir="${isAr ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8" />
  <title>Reçu ${escapeHtml(ref)} — ${escapeHtml(agencyName)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: #0f172a !important;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 12px;
      line-height: 1.5;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .header h1 { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .header h2 { margin: 0; font-size: 16px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .muted { color: #475569; margin: 2px 0 0 0; font-size: 11px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
    .box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 12px 14px;
    }
    .box-label { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 4px; }
    .box-title { font-size: 14px; font-weight: 900; color: #0f172a; margin-bottom: 4px; }
    .badge-paid {
      display: inline-block;
      margin-top: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: #dcfce7;
      color: #166534;
      font-size: 10px;
      font-weight: 900;
      text-transform: uppercase;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 11.5px; }
    th, td { border: 1px solid #94a3b8; padding: 8px 10px; text-align: ${isAr ? "right" : "left"}; color: #0f172a; }
    th { background: #e2e8f0; font-weight: 800; text-transform: uppercase; font-size: 10.5px; }
    .totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 24px; }
    .totals {
      width: 280px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 12px 14px;
    }
    .tot-row { display: flex; justify-content: space-between; margin: 5px 0; }
    .bold { font-weight: 900; font-size: 13px; }
    .border-top { border-top: 1px solid #cbd5e1; padding-top: 6px; margin-top: 6px; }
    .sigs { display: flex; justify-content: space-between; margin-top: 44px; font-weight: 700; }
    .footer {
      margin-top: 40px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1;
      text-align: center;
      font-size: 9.5px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(agencyName)}</h1>
      ${agencyAddress ? `<p class="muted">${escapeHtml(agencyAddress)}</p>` : ""}
      ${agencyPhone ? `<p class="muted">Tél : ${escapeHtml(agencyPhone)}</p>` : ""}
    </div>
    <div style="text-align:${isAr ? "left" : "right"};">
      <h2>${isAr ? "وصل دفع" : lang === "en" ? "PAYMENT RECEIPT" : "REÇU DE PAIEMENT"}</h2>
      <p style="margin:3px 0 0 0; font-family:monospace; font-weight:700;">${escapeHtml(ref)}</p>
      <p class="muted">${isAr ? "التاريخ" : lang === "en" ? "Date" : "Date"} : ${escapeHtml(todayStr)}</p>
      ${isPaid ? `<span class="badge-paid">${isAr ? "مدفوع بالكامل" : lang === "en" ? "PAID IN FULL" : "SOLDÉ"}</span>` : ""}
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <div class="box-label">${isAr ? "معلومات الزبون" : lang === "en" ? "Client" : "Client"}</div>
      <div class="box-title">${escapeHtml(clientFullName)}</div>
      <div class="muted" dir="ltr">${escapeHtml(booking.client?.phone || "—")}</div>
      <div class="muted">${isAr ? "جواز السفر" : "Passeport"} : ${escapeHtml(booking.client?.passport || "—")}</div>
    </div>
    <div class="box">
      <div class="box-label">${isAr ? "تفاصيل الرحلة" : lang === "en" ? "Trip Details" : "Prestation / Séjour"}</div>
      <div class="box-title">${escapeHtml(booking.offer?.title || "Voyage Organisé")}</div>
      ${booking.offer?.destination ? `<div class="muted">${escapeHtml(booking.offer.destination)}</div>` : ""}
      <div class="muted">${isAr ? "السعر الإجمالي" : "Tarif"} : <strong>${fmt(totalPrice)} DA</strong></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="text-align:center; width:45px;">N°</th>
        <th>${isAr ? "تاريخ الدفع" : lang === "en" ? "Payment Date" : "Date du versement"}</th>
        <th>${isAr ? "طريقة الدفع" : lang === "en" ? "Method" : "Mode"}</th>
        <th style="text-align:right; width:140px;">${isAr ? "المبلغ (د.ج)" : lang === "en" ? "Amount (DA)" : "Montant (DA)"}</th>
      </tr>
    </thead>
    <tbody>${paymentRowsHtml}</tbody>
  </table>

  <div class="totals-wrap">
    <div class="totals">
      <div class="tot-row"><span>${isAr ? "المجموع" : "Total"} :</span><strong>${fmt(totalPrice)} DA</strong></div>
      <div class="tot-row"><span>${isAr ? "المدفوع" : "Déjà versé"} :</span><strong>${fmt(totalPaid)} DA</strong></div>
      <div class="tot-row bold border-top">
        <span>${isAr ? "المتبقي" : "Reste à payer"} :</span>
        <span>${safeRemaining > 0 ? `${fmt(safeRemaining)} DA` : isAr ? "خالص" : "Soldé"}</span>
      </div>
    </div>
  </div>

  <div class="sigs">
    <div>${isAr ? "ختم وتوقيع الوكالة" : lang === "en" ? "Agency Stamp & Signature" : "Cachet & Signature de l'Agence"}</div>
    <div>${isAr ? "توقيع الزبون" : lang === "en" ? "Client Signature" : "Signature du Client"}</div>
  </div>

  <div class="footer">
    Édité via <strong>${escapeHtml(INVENTRA_BRAND.fullName)}</strong> • ${escapeHtml(
      INVENTRA_BRAND.phoneDisplay
    )} • ${escapeHtml(INVENTRA_BRAND.email)}
  </div>
</body>
</html>`;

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
  };

  return (
    <div className="animate-in fade-in zoom-in-95 duration-700 w-full max-w-6xl mx-auto pb-12">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white flex items-center gap-4">
            {t("travelerFile")}
            {isPaid && (
              <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm rounded-xl uppercase tracking-widest flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> {t("paid")}
              </span>
            )}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-2">
            {t("reference")} : #{booking.id.slice(-6).toUpperCase()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrintReceipt}
            className="px-6 py-3 bg-slate-900 dark:bg-cyan-600 hover:bg-cyan-600 dark:hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-colors"
          >
            <Printer className="w-5 h-5" /> {t("generateReceipt")}
          </button>
          <Link href="/dashboard/clients">
            <button
              type="button"
              className="px-5 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-200 font-bold rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
            >
              <ArrowLeft
                className={`w-5 h-5 ${lang === "ar" ? "rotate-180" : ""}`}
              />{" "}
              {t("back")}
            </button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* COLONNE GAUCHE */}
        <div className="lg:col-span-2 space-y-8">
          <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 p-8 rounded-[2rem]">
            <div className="flex items-center gap-4 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-500/15 text-blue-500 rounded-xl">
                <User className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 dark:text-white">
                {t("clientInfo")}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">
                  {t("fullName")}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {booking.client?.lastName} {booking.client?.firstName}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">
                  {t("phone")}
                </p>
                <p
                  className="text-lg font-black text-slate-900 dark:text-white"
                  dir="ltr"
                >
                  {booking.client?.phone}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">
                  {t("passport")}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {booking.client?.passport || t("notProvided")}
                </p>
              </div>
            </div>
          </div>

          <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 p-8 rounded-[2rem]">
            <div className="flex items-center gap-4 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="p-3 bg-orange-50 dark:bg-orange-500/15 text-orange-500 rounded-xl">
                <PlaneTakeoff className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 dark:text-white">
                {t("stayDetails")}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">
                  {t("offer")}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {booking.offer?.title}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">
                  {t("pricePerPerson")}
                </p>
                <p className="text-lg font-black text-cyan-600 dark:text-cyan-400">
                  {new Intl.NumberFormat("fr-DZ").format(totalPrice)} DA
                </p>
              </div>
            </div>
          </div>

          {/* GESTIONNAIRE DE DOCUMENTS (INTACT) */}
          <DocumentManager
            bookingId={booking.id}
            documents={documents}
            onUpload={addDocumentAction}
          />
        </div>

        {/* COLONNE DROITE : FINANCES & PAIEMENT */}
        <div className="space-y-8">
          <div className="glass-promax dark:bg-slate-900 dark:border-slate-800 p-8 rounded-[2rem] bg-gradient-to-b from-white to-slate-50/50 dark:from-slate-900 dark:to-slate-950">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-500 rounded-xl">
                <Wallet className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 dark:text-white">
                {t("finances")}
              </h2>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-800/70 rounded-xl">
                <span className="font-bold text-slate-500 dark:text-slate-300">
                  {t("total")}
                </span>
                <span className="font-black text-slate-900 dark:text-white text-lg">
                  {new Intl.NumberFormat("fr-DZ").format(totalPrice)} DA
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-emerald-50 dark:bg-emerald-500/15 rounded-xl text-emerald-700 dark:text-emerald-400">
                <span className="font-bold">{t("alreadyPaid")}</span>
                <span className="font-black text-lg">
                  {new Intl.NumberFormat("fr-DZ").format(totalPaid)} DA
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-rose-50 dark:bg-rose-500/15 rounded-xl text-rose-700 dark:text-rose-400">
                <span className="font-bold">{t("remaining")}</span>
                <span className="font-black text-xl">
                  {new Intl.NumberFormat("fr-DZ").format(
                    remaining > 0 ? remaining : 0
                  )}{" "}
                  DA
                </span>
              </div>
            </div>

            {/* HISTORIQUE */}
            {payments.length > 0 && (
              <div className="mb-6 space-y-2">
                <p className="text-xs font-bold text-slate-400 uppercase mb-2 block">
                  {t("paymentHistory")}
                </p>
                {payments.map((p: any) => (
                  <div
                    key={p.id}
                    className="flex justify-between text-sm font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-950 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800"
                  >
                    <span>
                      {new Date(p.createdAt).toLocaleDateString(
                        lang === "en" ? "en-US" : "fr-FR"
                      )}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      +{new Intl.NumberFormat("fr-DZ").format(p.amount)} DA
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* FORMULAIRE PAIEMENT (INTACT) */}
            {!isPaid && (
              <form
                action={addPaymentAction}
                className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-6"
              >
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="clientId" value={booking.clientId} />
                <input type="hidden" name="agencyId" value={booking.agencyId} />

                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 block">
                  {t("newPayment")} (DA)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    name="amount"
                    required
                    max={remaining > 0 ? remaining : undefined}
                    placeholder="Ex: 50000"
                    className="flex-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-600 text-white p-3 rounded-xl shadow-md transition-all"
                  >
                    <Plus className="w-6 h-6" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}