"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  BellRing,
  ChevronLeft,
  ChevronRight,
  FileText,
  Moon,
  PlaneTakeoff,
  CreditCard,
  PhoneCall,
  AlertTriangle,
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  Printer,
  Search,
  ListChecks,
  X,
  Clock,
} from "lucide-react";
import { INVENTRA_BRAND } from "@/lib/brand";
import { completeReminderFromCalendarAction } from "./actions";
import { useLanguage, type Lang } from "@/components/language-provider";

export type CalendarEventType =
  | "VISA_RDV"
  | "OMRA_DEPART"
  | "VOYAGE_DEPART"
  | "DETTE_ECHEANCE"
  | "CRM_RAPPEL"
  | "PASSEPORT_ALERTE";

export type CalendarEventItem = {
  id: string;
  rawId: string;
  type: CalendarEventType;
  dateIso: string;
  title: string;
  subtitle: string;
  clientName?: string;
  phone?: string;
  amount?: number;
  priority?: string;
  href: string;
};

const TYPE_META: Record<
  CalendarEventType,
  {
    label: [string, string, string];
    short: [string, string, string];
    pillCls: string;
    dotCls: string;
    borderCls: string;
    icon: any;
  }
> = {
  VISA_RDV: {
    label: ["RDV Visa", "موعد تأشيرة", "Visa Appointment"],
    short: ["Visa", "تأشيرة", "Visa"],
    pillCls:
      "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
    dotCls: "bg-purple-500",
    borderCls: "border-s-purple-500",
    icon: FileText,
  },
  OMRA_DEPART: {
    label: ["Départ Omra", "انطلاق عمرة", "Umrah Departure"],
    short: ["Omra", "عمرة", "Umrah"],
    pillCls:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    dotCls: "bg-emerald-500",
    borderCls: "border-s-emerald-500",
    icon: Moon,
  },
  VOYAGE_DEPART: {
    label: ["Départ Voyage", "انطلاق رحلة", "Trip Departure"],
    short: ["Voyage", "رحلة", "Trip"],
    pillCls: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    dotCls: "bg-sky-500",
    borderCls: "border-s-sky-500",
    icon: PlaneTakeoff,
  },
  DETTE_ECHEANCE: {
    label: ["Échéance Dette", "استحقاق دين", "Debt Due Date"],
    short: ["Dette", "دين", "Debt"],
    pillCls: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    dotCls: "bg-rose-500",
    borderCls: "border-s-rose-500",
    icon: CreditCard,
  },
  CRM_RAPPEL: {
    label: ["Rappel CRM", "تذكير متابعة", "CRM Reminder"],
    short: ["Rappel", "تذكير", "Reminder"],
    pillCls: "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
    dotCls: "bg-cyan-500",
    borderCls: "border-s-cyan-500",
    icon: PhoneCall,
  },
  PASSEPORT_ALERTE: {
    label: ["Alerte Passeport", "تنبيه جواز سفر", "Passport Alert"],
    short: ["Passeport", "جواز", "Passport"],
    pillCls:
      "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
    dotCls: "bg-amber-500",
    borderCls: "border-s-amber-500",
    icon: AlertTriangle,
  },
};

const WEEKDAYS_BY_LANG: Record<Lang, string[]> = {
  fr: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  ar: ["إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت", "أحد"],
};

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getDaysDiffFromToday(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(iso);
  target.setHours(0, 0, 0, 0);
  return Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
}

function toWhatsAppPhone(phone?: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) {
    digits = `213${digits.slice(1)}`;
  }
  return digits;
}

function buildWhatsAppAlertUrl(
  ev: CalendarEventItem,
  agencyName: string,
  lang: Lang
): string | null {
  const waPhone = toWhatsAppPhone(ev.phone);
  if (!waPhone) return null;

  const dateLocale = lang === "en" ? "en-GB" : "fr-FR";
  const dateTxt = new Date(ev.dateIso).toLocaleDateString(dateLocale);
  const amt = ev.amount
    ? `${new Intl.NumberFormat("fr-DZ").format(ev.amount)} ${
        lang === "ar" ? "دج" : "DA"
      }`
    : "";

  let msg = "";
  if (lang === "ar") {
    msg = `السلام عليكم ${ev.clientName || ""}، رسالة من وكالة ${agencyName}.`;
    if (ev.type === "VISA_RDV") {
      msg = `السلام عليكم ${ev.clientName || ""}، نذكّركم بموعد التأشيرة المبرمج بتاريخ ${dateTxt} (${ev.title}). يرجى تحضير جميع الوثائق الأصلية. — ${agencyName}`;
    } else if (ev.type === "DETTE_ECHEANCE") {
      msg = `السلام عليكم ${ev.clientName || ""}، تذكير ودي بخصوص موعد التسديد بتاريخ ${dateTxt}${
        amt ? ` لمبلغ متبقي قدره ${amt}` : ""
      }. يرجى التواصل معنا للتسوية. — ${agencyName}`;
    } else if (ev.type === "PASSEPORT_ALERTE") {
      msg = `السلام عليكم ${ev.clientName || ""}، تنتهي صلاحية جواز سفركم بتاريخ ${dateTxt} (أقل من 6 أشهر). ننصحكم بتجديده قريباً لرحلاتكم أو العمرة القادمة. — ${agencyName}`;
    } else if (ev.type === "CRM_RAPPEL") {
      msg = `السلام عليكم ${ev.clientName || ""}، تبعاً لتواصلنا السابق (${ev.title})، نحن في خدمتكم لدى وكالة ${agencyName}.`;
    }
  } else if (lang === "en") {
    msg = `Hello ${ev.clientName || ""}, message from ${agencyName}.`;
    if (ev.type === "VISA_RDV") {
      msg = `Hello ${ev.clientName || ""}, reminder for your Visa appointment scheduled on ${dateTxt} (${ev.title}). Please prepare all original documents. — ${agencyName}`;
    } else if (ev.type === "DETTE_ECHEANCE") {
      msg = `Hello ${ev.clientName || ""}, friendly reminder regarding the due date on ${dateTxt}${
        amt ? ` for a remaining balance of ${amt}` : ""
      }. Please contact us for settlement. — ${agencyName}`;
    } else if (ev.type === "PASSEPORT_ALERTE") {
      msg = `Hello ${ev.clientName || ""}, your passport expires on ${dateTxt} (less than 6 months validity). Please renew it soon for upcoming trips / Umrah. — ${agencyName}`;
    } else if (ev.type === "CRM_RAPPEL") {
      msg = `Hello ${ev.clientName || ""}, following up on our discussion (${ev.title}), we remain at your disposal at ${agencyName}.`;
    }
  } else {
    msg = `Bonjour ${ev.clientName || ""}, message de ${agencyName}.`;
    if (ev.type === "VISA_RDV") {
      msg = `Bonjour ${ev.clientName || ""}, nous vous rappelons votre rendez-vous Visa prévu le ${dateTxt} (${ev.title}). Merci de préparer tous vos documents originaux. — ${agencyName}`;
    } else if (ev.type === "DETTE_ECHEANCE") {
      msg = `Bonjour ${ev.clientName || ""}, rappel cordial concernant l'échéance du ${dateTxt}${
        amt ? ` pour un montant restant de ${amt}` : ""
      }. Merci de nous contacter pour le règlement. — ${agencyName}`;
    } else if (ev.type === "PASSEPORT_ALERTE") {
      msg = `Bonjour ${ev.clientName || ""}, votre passeport arrive à expiration le ${dateTxt} (moins de 6 mois de validité). Pensez à le renouveler rapidement pour vos prochains voyages / Omra. — ${agencyName}`;
    } else if (ev.type === "CRM_RAPPEL") {
      msg = `Bonjour ${ev.clientName || ""}, suite à notre échange (${ev.title}), nous restons à votre disposition chez ${agencyName}.`;
    }
  }

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printHtmlDocument(html: string) {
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

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 60000);
    }
  }, 150);
}

export function CalendarAlertsClient({
  agency,
  initialEvents,
}: {
  agency: { name: string; phone: string | null; address: string };
  initialEvents: CalendarEventItem[];
}) {
  const router = useRouter();
  const { lang, dir, tr } = useLanguage();
  const isAr = lang === "ar";
  const dateLocale = lang === "ar" ? "ar-DZ" : lang === "en" ? "en-US" : "fr-FR";
  const shortDateLocale = lang === "en" ? "en-US" : "fr-FR";
  const weekdays = WEEKDAYS_BY_LANG[lang] || WEEKDAYS_BY_LANG.fr;

  const [isPending, startTransition] = useTransition();

  const [events, setEvents] = useState<CalendarEventItem[]>(initialEvents);
  const [viewMode, setViewMode] = useState<"CALENDAR" | "ALERTS">("CALENDAR");
  const [typeFilter, setTypeFilter] = useState<
    CalendarEventType | "ALL" | "URGENT"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const today = new Date();
  const todayKey = toLocalDateKey(today);

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);

  // Compteurs KPI
  const stats = useMemo(() => {
    let urgent = 0;
    let visasUpcoming = 0;
    let departuresUpcoming = 0;
    let passportAlerts = 0;

    for (const ev of events) {
      const diff = getDaysDiffFromToday(ev.dateIso);
      if (ev.type === "PASSEPORT_ALERTE") {
        passportAlerts += 1;
        if (diff <= 30) urgent += 1;
      } else if (diff <= 2) {
        urgent += 1;
      }

      if (ev.type === "VISA_RDV" && diff >= 0) visasUpcoming += 1;
      if (
        (ev.type === "OMRA_DEPART" || ev.type === "VOYAGE_DEPART") &&
        diff >= 0
      ) {
        departuresUpcoming += 1;
      }
    }

    return { urgent, visasUpcoming, departuresUpcoming, passportAlerts };
  }, [events]);

  // Filtrage global
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (typeFilter === "URGENT") {
        const diff = getDaysDiffFromToday(ev.dateIso);
        const isUrgent =
          ev.type === "PASSEPORT_ALERTE" ? diff <= 30 : diff <= 2;
        if (!isUrgent) return false;
      } else if (typeFilter !== "ALL" && ev.type !== typeFilter) {
        return false;
      }

      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.subtitle.toLowerCase().includes(q) ||
        (ev.clientName || "").toLowerCase().includes(q)
      );
    });
  }, [events, typeFilter, searchQuery]);

  // Indexation par jour YYYY-MM-DD
  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const ev of filteredEvents) {
      const key = toLocalDateKey(new Date(ev.dateIso));
      const list = map.get(key) || [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [filteredEvents]);

  // Grille mensuelle (Lundi -> Dimanche, 42 cases)
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const startDate = new Date(year, month, 1 - startOffset);

    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + idx);
      return {
        date: d,
        key: toLocalDateKey(d),
        inMonth: d.getMonth() === month,
        isToday: toLocalDateKey(d) === todayKey,
      };
    });
  }, [currentMonth, todayKey]);

  const selectedDayEvents = useMemo(
    () => eventsByDay.get(selectedDayKey) || [],
    [eventsByDay, selectedDayKey]
  );

  // Groupes chronologiques pour la vue Centre d'Alertes
  const alertBuckets = useMemo(() => {
    const overdue: CalendarEventItem[] = [];
    const thisWeek: CalendarEventItem[] = [];
    const later: CalendarEventItem[] = [];

    for (const ev of filteredEvents) {
      const diff = getDaysDiffFromToday(ev.dateIso);
      if (diff < 0) overdue.push(ev);
      else if (diff <= 7) thisWeek.push(ev);
      else later.push(ev);
    }

    return { overdue, thisWeek, later };
  }, [filteredEvents]);

  const handleMarkReminderDone = (ev: CalendarEventItem) => {
    setEvents((prev) => prev.filter((item) => item.id !== ev.id));
    startTransition(async () => {
      await completeReminderFromCalendarAction(ev.rawId);
      router.refresh();
    });
  };

  const monthLabel = currentMonth.toLocaleDateString(dateLocale, {
    month: "long",
    year: "numeric",
  });

  // Export PDF A4 isolé (TOUJOURS BLANC EN MODE SOMBRE + TRILINGUE)
  const handlePrintMonthAgenda = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const monthEvents = filteredEvents.filter((ev) => {
      const d = new Date(ev.dateIso);
      return d.getFullYear() === year && d.getMonth() === month;
    });

    const alignStart = isAr ? "right" : "left";
    const alignEnd = isAr ? "left" : "right";

    const rowsHtml = monthEvents
      .map((ev, idx) => {
        const meta = TYPE_META[ev.type];
        const metaLabel = tr(meta.label[0], meta.label[1], meta.label[2]);
        const dStr = new Date(ev.dateIso).toLocaleDateString(shortDateLocale);
        return `
          <tr class="${idx % 2 === 1 ? "alt" : ""}">
            <td class="bold" dir="ltr">${escapeHtml(dStr)}</td>
            <td class="bold">${escapeHtml(metaLabel)}</td>
            <td class="bold">${escapeHtml(ev.title)}</td>
            <td>${escapeHtml(ev.subtitle)}</td>
            <td dir="ltr">${escapeHtml(ev.phone || "—")}</td>
          </tr>
        `;
      })
      .join("");

    const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${tr("Agenda", "برنامج الشهر", "Schedule")} ${escapeHtml(monthLabel)} — ${escapeHtml(agency.name)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root, html, body { color-scheme: light only !important; margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a !important; background: #ffffff !important; background-color: #ffffff !important; font-size: 11px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
    .header h1 { margin: 0; font-size: 19px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .header h2 { margin: 0; font-size: 14px; font-weight: 900; text-transform: uppercase; color: #0284c7; }
    .muted { color: #64748b; margin: 2px 0 0 0; }
    .end { text-align: ${alignEnd}; }
    .bold { font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: ${alignStart}; color: #0f172a; background: #ffffff; }
    th { background: #e2e8f0 !important; font-size: 9.5px; text-transform: uppercase; font-weight: 800; }
    tr.alt td { background: #f8fafc; }
    .inventra-footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 9px; color: #64748b; direction: ltr; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(agency.name)}</h1>
      ${agency.address ? `<p class="muted">${escapeHtml(agency.address)}</p>` : ""}
      ${agency.phone ? `<p class="muted" dir="ltr">${tr("Tél", "الهاتف", "Tel")} : ${escapeHtml(agency.phone)}</p>` : ""}
    </div>
    <div class="end">
      <h2>${tr("Planning Mensuel & Échéances", "البرنامج الشهري والمواعيد", "Monthly Schedule & Deadlines")}</h2>
      <p class="bold" style="margin:3px 0 0 0; text-transform:capitalize;">${escapeHtml(monthLabel)}</p>
      <p class="muted">${monthEvents.length} ${tr("événement(s)", "حدث", "event(s)")} • ${tr("Édité le", "صدر بتاريخ", "Issued on")} ${new Date().toLocaleDateString(shortDateLocale)}</p>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:82px;">${tr("Date", "التاريخ", "Date")}</th>
        <th style="width:110px;">${tr("Catégorie", "الفئة", "Category")}</th>
        <th>${tr("Événement", "الحدث", "Event")}</th>
        <th>${tr("Détails", "التفاصيل", "Details")}</th>
        <th style="width:100px;">${tr("Téléphone", "الهاتف", "Phone")}</th>
      </tr>
    </thead>
    <tbody>
      ${
        rowsHtml ||
        `<tr><td colspan="5" style="text-align:center; padding:18px; color:#64748b;">${tr(
          "Aucun événement planifié sur ce mois.",
          "لا توجد أحداث مبرمجة في هذا الشهر.",
          "No events scheduled for this month."
        )}</td></tr>`
      }
    </tbody>
  </table>
  <div class="inventra-footer">
    ${escapeHtml(INVENTRA_BRAND.fullName)} • ${escapeHtml(INVENTRA_BRAND.phoneDisplay)} • ${escapeHtml(INVENTRA_BRAND.email)} • IG/TikTok : @${escapeHtml(INVENTRA_BRAND.instagramLabel)}
  </div>
</body>
</html>`;

    printHtmlDocument(html);
  };

  const renderEventCard = (ev: CalendarEventItem) => {
    const meta = TYPE_META[ev.type];
    const Icon = meta.icon;
    const diff = getDaysDiffFromToday(ev.dateIso);
    const waUrl = buildWhatsAppAlertUrl(ev, agency.name, lang);

    let timingBadge = {
      text: tr(`Dans ${diff} j`, `بعد ${diff} يوم`, `In ${diff} d`),
      cls: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    };
    if (diff < 0) {
      timingBadge = {
        text: tr(
          `En retard (${Math.abs(diff)} j)`,
          `متأخر (${Math.abs(diff)} يوم)`,
          `Overdue (${Math.abs(diff)} d)`
        ),
        cls: "bg-rose-600 text-white",
      };
    } else if (diff === 0) {
      timingBadge = {
        text: tr("Aujourd'hui", "اليوم", "Today"),
        cls: "bg-amber-500 text-slate-950",
      };
    } else if (diff === 1) {
      timingBadge = {
        text: tr("Demain", "غداً", "Tomorrow"),
        cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
      };
    }

    return (
      <div
        key={ev.id}
        className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-s-4 ${meta.borderCls} shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase inline-flex items-center gap-1 ${meta.pillCls}`}
            >
              <Icon className="w-3 h-3" />{" "}
              {tr(meta.label[0], meta.label[1], meta.label[2])}
            </span>
            <span
              className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${timingBadge.cls}`}
            >
              {timingBadge.text}
            </span>
            <span
              dir="ltr"
              className="text-[11px] font-bold text-slate-400 inline-flex items-center gap-1"
            >
              <Clock className="w-3 h-3" />
              {new Date(ev.dateIso).toLocaleDateString(shortDateLocale)}
            </span>
          </div>

          <h4 className="font-black text-sm text-slate-900 dark:text-white truncate">
            {ev.title}
          </h4>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {ev.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          {ev.type === "CRM_RAPPEL" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleMarkReminderDone(ev)}
              className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-black inline-flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />{" "}
              {tr("Fait", "تم", "Done")}
            </button>
          )}

          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
          )}

          <Link
            href={ev.href}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1.5 transition-colors"
          >
            <span>{tr("Ouvrir", "فتح", "Open")}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-7 pb-20 font-sans">
      {/* HEADER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950 rounded-[2.5rem] p-7 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-rose-500 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/25 flex-shrink-0">
            <BellRing className="w-8 h-8" />
          </div>
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
              {tr(
                "Zéro Oubli • Pilotage Temps Réel",
                "صفر نسيان • متابعة فورية",
                "Zero Missed Deadlines • Real-Time Control"
              )}
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {tr(
                "Calendrier Central & Centre d'Alertes",
                "التقويم المركزي ومركز التنبيهات",
                "Central Calendar & Alerts Center"
              )}
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              {tr(
                "RDV Visas, départs Voyages & Omra, passeports < 6 mois, échéances dettes et rappels CRM réunis au même endroit.",
                "مواعيد التأشيرات، انطلاقات الرحلات والعمرة، جوازات السفر أقل من 6 أشهر، استحقاقات الديون وتذكيرات المتابعة في مكان واحد.",
                "Visa appointments, Trip & Umrah departures, expiring passports (< 6m), debt due dates, and CRM reminders all in one place."
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={() =>
              setViewMode((prev) =>
                prev === "CALENDAR" ? "ALERTS" : "CALENDAR"
              )
            }
            className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-black text-xs inline-flex items-center justify-center gap-2 transition-colors"
          >
            {viewMode === "CALENDAR" ? (
              <>
                <ListChecks className="w-4 h-4 text-amber-400" />
                <span>
                  {tr(
                    "Vue Centre d'Alertes",
                    "عرض مركز التنبيهات",
                    "Alerts Center View"
                  )}
                </span>
              </>
            ) : (
              <>
                <CalendarDays className="w-4 h-4 text-sky-400" />
                <span>
                  {tr(
                    "Vue Calendrier Mensuel",
                    "عرض التقويم الشهري",
                    "Monthly Calendar View"
                  )}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrintMonthAgenda}
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>
              {tr("Imprimer Planning PDF", "طباعة البرنامج PDF", "Print Schedule PDF")}
            </span>
          </button>
        </div>
      </div>

      {/* 4 CARTES KPI CLIQUABLES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setTypeFilter((prev) => (prev === "URGENT" ? "ALL" : "URGENT"));
            setViewMode("ALERTS");
          }}
          className={`p-5 rounded-3xl border text-start transition-all shadow-sm ${
            typeFilter === "URGENT"
              ? "bg-rose-50 dark:bg-rose-950/30 border-rose-500 ring-2 ring-rose-500/20"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-400">
              {tr("Urgences / Retard", "حالات عاجلة / متأخرة", "Urgent / Overdue")}
            </span>
            <BellRing className="w-5 h-5 text-rose-500" />
          </div>
          <p className="text-3xl font-black text-rose-600 dark:text-rose-400 mt-1.5">
            {stats.urgent}
          </p>
          <p className="text-[11px] font-bold text-slate-500 mt-0.5">
            {tr(
              "À traiter en priorité (J-2 / retard)",
              "للمعالجة الفورية (متأخر أو خلال يومين)",
              "Priority action (within 2 days / overdue)"
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setTypeFilter((prev) => (prev === "VISA_RDV" ? "ALL" : "VISA_RDV"))
          }
          className={`p-5 rounded-3xl border text-start transition-all shadow-sm ${
            typeFilter === "VISA_RDV"
              ? "bg-purple-50 dark:bg-purple-950/30 border-purple-500 ring-2 ring-purple-500/20"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-purple-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-400">
              {tr("RDV Visas à venir", "مواعيد التأشيرات القادمة", "Upcoming Visa Appts")}
            </span>
            <FileText className="w-5 h-5 text-purple-500" />
          </div>
          <p className="text-3xl font-black text-purple-600 dark:text-purple-400 mt-1.5">
            {stats.visasUpcoming}
          </p>
          <p className="text-[11px] font-bold text-slate-500 mt-0.5">
            {tr("Rendez-vous TLS / VFS / BLS", "مواعيد TLS / VFS / BLS", "TLS / VFS / BLS appointments")}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setTypeFilter((prev) =>
              prev === "OMRA_DEPART" ? "ALL" : "OMRA_DEPART"
            )
          }
          className={`p-5 rounded-3xl border text-start transition-all shadow-sm ${
            typeFilter === "OMRA_DEPART"
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 ring-2 ring-emerald-500/20"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-400">
              {tr("Départs Groupes", "انطلاقات الأفواج", "Group Departures")}
            </span>
            <Moon className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1.5">
            {stats.departuresUpcoming}
          </p>
          <p className="text-[11px] font-bold text-slate-500 mt-0.5">
            {tr("Voyages & Programmes Omra", "الرحلات وبرامج العمرة", "Trips & Umrah Programs")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setTypeFilter((prev) =>
              prev === "PASSEPORT_ALERTE" ? "ALL" : "PASSEPORT_ALERTE"
            );
            setViewMode("ALERTS");
          }}
          className={`p-5 rounded-3xl border text-start transition-all shadow-sm ${
            typeFilter === "PASSEPORT_ALERTE"
              ? "bg-amber-50 dark:bg-amber-950/30 border-amber-500 ring-2 ring-amber-500/20"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-400">
              {tr("Passeports < 6 mois", "جوازات أقل من 6 أشهر", "Passports < 6 months")}
            </span>
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-3xl font-black text-amber-600 dark:text-amber-400 mt-1.5">
            {stats.passportAlerts}
          </p>
          <p className="text-[11px] font-bold text-slate-500 mt-0.5">
            {tr(
              "Clients à prévenir pour renouvellement",
              "زبائن يجب تنبيههم لتجديد الجواز",
              "Clients to notify for renewal"
            )}
          </p>
        </button>
      </div>

      {/* BARRE DE RECHERCHE & FILTRES */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              "Rechercher un client, pays, programme Omra, dette...",
              "ابحث عن زبون، بلد، برنامج عمرة، دين...",
              "Search a client, country, Umrah program, debt..."
            )}
            className="w-full ps-10 pe-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute end-3 top-3 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTypeFilter("ALL")}
            className={`px-3 py-2 rounded-xl text-xs font-black transition-all ${
              typeFilter === "ALL"
                ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            {tr("Tout", "الكل", "All")} ({events.length})
          </button>
          {(Object.keys(TYPE_META) as CalendarEventType[]).map((key) => {
            const meta = TYPE_META[key];
            const active = typeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`px-3 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition-all ${
                  active
                    ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${meta.dotCls}`} />
                <span>{tr(meta.short[0], meta.short[1], meta.short[2])}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* VUE 1 : CALENDRIER MENSUEL INTERACTIF + DÉTAIL DU JOUR */}
      {viewMode === "CALENDAR" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* GRILLE MENSUELLE */}
          <div className="xl:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-black text-slate-900 dark:text-white capitalize">
                {monthLabel}
              </h2>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nowDate = new Date();
                    setCurrentMonth(
                      new Date(nowDate.getFullYear(), nowDate.getMonth(), 1)
                    );
                    setSelectedDayKey(toLocalDateKey(nowDate));
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-xs font-black text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {tr("Aujourd'hui", "اليوم", "Today")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentMonth(
                      new Date(
                        currentMonth.getFullYear(),
                        currentMonth.getMonth() - 1,
                        1
                      )
                    )
                  }
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <ChevronLeft className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentMonth(
                      new Date(
                        currentMonth.getFullYear(),
                        currentMonth.getMonth() + 1,
                        1
                      )
                    )
                  }
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <ChevronRight className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
                </button>
              </div>
            </div>

            {/* Jours de la semaine */}
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {weekdays.map((day) => (
                <div
                  key={day}
                  className="text-[11px] font-black uppercase tracking-wider text-slate-400 py-1.5"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Cases du calendrier */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendarDays.map((cell) => {
                const dayEvents = eventsByDay.get(cell.key) || [];
                const isSelected = cell.key === selectedDayKey;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    className={`min-h-[74px] sm:min-h-[96px] p-1.5 sm:p-2 rounded-2xl border text-start flex flex-col justify-between transition-all ${
                      isSelected
                        ? "border-amber-500 bg-amber-50/70 dark:bg-amber-500/15 ring-2 ring-amber-400/30"
                        : cell.isToday
                        ? "border-sky-400 bg-sky-50/60 dark:bg-sky-500/10"
                        : cell.inMonth
                        ? "border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 hover:border-slate-300"
                        : "border-transparent bg-transparent opacity-40"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-black w-6 h-6 rounded-full flex items-center justify-center ${
                          cell.isToday
                            ? "bg-sky-600 text-white"
                            : "text-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 w-full mt-1">
                      {dayEvents.slice(0, 2).map((ev) => {
                        const meta = TYPE_META[ev.type];
                        return (
                          <div
                            key={ev.id}
                            className="flex items-center gap-1 truncate"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${meta.dotCls}`}
                            />
                            <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate hidden sm:inline">
                              {ev.title}
                            </span>
                          </div>
                        );
                      })}
                      {dayEvents.length > 2 && (
                        <span className="text-[9px] font-black text-amber-600 dark:text-amber-400 block">
                          +{dayEvents.length - 2} {tr("autre(s)", "أخرى", "more")}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PANNEAU LATÉRAL : PROGRAMME DU JOUR SÉLECTIONNÉ */}
          <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <p className="text-[11px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                {tr(
                  "Détail du jour sélectionné",
                  "تفاصيل اليوم المحدد",
                  "Selected Day Details"
                )}
              </p>
              <h3 className="text-lg font-black text-slate-900 dark:text-white capitalize mt-0.5">
                {new Date(`${selectedDayKey}T12:00:00`).toLocaleDateString(
                  dateLocale,
                  {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }
                )}
              </h3>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <CalendarDays className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-sm font-bold text-slate-400">
                  {tr(
                    "Aucun événement ni alerte sur cette journée.",
                    "لا توجد أحداث أو تنبيهات في هذا اليوم.",
                    "No events or alerts on this day."
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setViewMode("ALERTS")}
                  className="text-xs font-black text-sky-600 hover:underline"
                >
                  {tr(
                    `Voir toutes les alertes à venir (${filteredEvents.length})`,
                    `عرض كل التنبيهات القادمة (${filteredEvents.length})`,
                    `View all upcoming alerts (${filteredEvents.length})`
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pe-1">
                {selectedDayEvents.map((ev) => renderEventCard(ev))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VUE 2 : CENTRE D'ALERTES CHRONOLOGIQUE */}
      {viewMode === "ALERTS" && (
        <div className="space-y-7">
          {filteredEvents.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-14 text-center space-y-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {tr("Tout est sous contrôle !", "كل شيء تحت السيطرة!", "Everything is on track!")}
              </h3>
              <p className="text-sm font-medium text-slate-400">
                {tr(
                  "Aucune alerte ou échéance pour ce filtre.",
                  "لا توجد تنبيهات أو مواعيد لهذا التصفية.",
                  "No alerts or deadlines for this filter."
                )}
              </p>
            </div>
          ) : (
            <>
              {alertBuckets.overdue.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-rose-600 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />{" "}
                    {tr("En retard / Expirés", "متأخرة / منتهية الصلاحية", "Overdue / Expired")}{" "}
                    ({alertBuckets.overdue.length})
                  </h3>
                  <div className="space-y-3">
                    {alertBuckets.overdue.map((ev) => renderEventCard(ev))}
                  </div>
                </div>
              )}

              {alertBuckets.thisWeek.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-amber-600 flex items-center gap-2">
                    <BellRing className="w-4 h-4" />{" "}
                    {tr(
                      "Aujourd'hui & 7 prochains jours",
                      "اليوم والأيام السبعة القادمة",
                      "Today & Next 7 Days"
                    )}{" "}
                    ({alertBuckets.thisWeek.length})
                  </h3>
                  <div className="space-y-3">
                    {alertBuckets.thisWeek.map((ev) => renderEventCard(ev))}
                  </div>
                </div>
              )}

              {alertBuckets.later.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4" />{" "}
                    {tr("À venir", "قادمة لاحقاً", "Upcoming")} (
                    {alertBuckets.later.length})
                  </h3>
                  <div className="space-y-3">
                    {alertBuckets.later.map((ev) => renderEventCard(ev))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}