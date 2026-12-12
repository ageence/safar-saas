"use client";

import { useState, useMemo, useEffect } from "react";
import {
  FileCheck,
  Building2,
  ScrollText,
  Award,
  QrCode,
  Printer,
  MessageCircle,
  User,
  Plus,
  Trash2,
  Save,
  FolderOpen,
  Calendar,
  Globe,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { INVENTRA_BRAND } from "@/lib/brand";
import { useLanguage } from "@/components/language-provider";

type DocKind = "VOUCHER" | "ATTESTATION" | "CONTRAT";
type PdfLang = "fr" | "en" | "ar";

type Companion = {
  id: string;
  fullName: string;
  passport: string;
};

type SavedDocRecord = {
  id: string;
  savedAt: string;
  docKind: DocKind;
  pdfLang: PdfLang;
  reference: string;
  clientName: string;
  clientPhone: string;
  clientPassport: string;
  clientNationality: string;
  clientBirthDate: string;
  companions: Companion[];
  programTitle: string;
  destination: string;
  hotelName: string;
  hotelAddress: string;
  confirmationNo: string;
  checkIn: string;
  checkOut: string;
  roomType: string;
  roomCount: number;
  boardBasis: string;
  flightInfo: string;
  totalAmount: number;
  paidAmount: number;
  includedServices: string;
  contractTerms: string;
  specialNotes: string;
};

type ClientOption = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  passport: string;
  nationality: string;
  birthDate: string;
};

type ProgramOption = {
  id: string;
  kind: "OMRA" | "VOYAGE";
  title: string;
  destination: string;
  hotelName: string;
  roomType: string;
  price: number;
  startDate: string;
  endDate: string;
};

const DEFAULT_INCLUDED_BY_LANG: Record<PdfLang, string> = {
  fr: "• Billet d'avion Aller / Retour\n• Hébergement hôtelier selon la formule choisie\n• Transferts aéroport ↔ hôtel\n• Assistance de l'agence durant tout le séjour",
  en: "• Round-trip flight ticket\n• Hotel accommodation according to the selected plan\n• Airport ↔ hotel transfers\n• Agency assistance throughout the stay",
  ar: "• تذكرة طيران ذهاب وإياب\n• الإقامة الفندقية حسب الصيغة المختارة\n• التنقلات من وإلى المطار والفندق\n• مرافقة ومساعدة الوكالة طيلة فترة الإقامة",
};

const DEFAULT_TERMS_BY_LANG: Record<PdfLang, string> = {
  fr: "1. La réservation est définitivement confirmée après versement de l'acompte convenu.\n2. Le solde doit être réglé au plus tard 10 jours avant la date de départ.\n3. Le passeport du voyageur doit être valide au minimum 6 mois après la date de retour.\n4. En cas d'annulation par le client, les frais déjà engagés (billets, visas, hôtels non remboursables) restent à la charge du client.\n5. L'agence s'engage à fournir l'ensemble des prestations décrites ci-dessus.",
  en: "1. The booking is definitively confirmed upon receipt of the agreed deposit.\n2. The remaining balance must be paid no later than 10 days before departure.\n3. The traveler's passport must be valid for at least 6 months after the return date.\n4. In case of cancellation by the client, non-refundable costs already incurred (tickets, visas, hotels) remain the client's responsibility.\n5. The agency commits to delivering all services described above.",
  ar: "1. يُعتبر الحجز مؤكداً بصفة نهائية بعد دفع التسبيق المتفق عليه.\n2. يجب تسديد المبلغ المتبقي في أجل أقصاه 10 أيام قبل تاريخ السفر.\n3. يجب أن يكون جواز سفر المسافر ساري المفعول لمدة لا تقل عن 6 أشهر بعد تاريخ العودة.\n4. في حالة الإلغاء من طرف الزبون، تبقى المصاريف المدفوعة غير القابلة للاسترجاع (التذاكر، التأشيرات، الفنادق) على عاتق الزبون.\n5. تلتزم الوكالة بتقديم جميع الخدمات المذكورة أعلاه.",
};

const ALL_DEFAULT_INCLUDED = Object.values(DEFAULT_INCLUDED_BY_LANG);
const ALL_DEFAULT_TERMS = Object.values(DEFAULT_TERMS_BY_LANG);

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtDA(amount: number, lang: PdfLang = "fr"): string {
  const num = new Intl.NumberFormat("fr-DZ").format(Math.round(amount || 0));
  return lang === "ar" ? `${num} د.ج` : `${num} DA`;
}

function fmtDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR");
}

function calcNights(checkIn?: string, checkOut?: string): number {
  if (!checkIn || !checkOut) return 0;
  const s = new Date(checkIn).getTime();
  const e = new Date(checkOut).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 0;
  return Math.round((e - s) / (1000 * 60 * 60 * 24));
}

function generateReference(kind: DocKind): string {
  const prefix =
    kind === "VOUCHER" ? "VCH" : kind === "ATTESTATION" ? "ATT" : "CTR";
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${rand}`;
}

function toWhatsAppPhone(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) {
    digits = `213${digits.slice(1)}`;
  }
  return digits;
}

function translateBoardBasis(board: string, lang: PdfLang): string {
  if (lang === "fr") return board;
  const map: Record<string, { en: string; ar: string }> = {
    "Logement Seul (RO)": { en: "Room Only (RO)", ar: "إقامة فقط (RO)" },
    "Petit-Déjeuner (BB)": {
      en: "Bed & Breakfast (BB)",
      ar: "إقامة مع فطور الصباح (BB)",
    },
    "Demi-Pension (HB)": { en: "Half Board (HB)", ar: "نصف إقامة (HB)" },
    "Pension Complète (FB)": { en: "Full Board (FB)", ar: "إقامة كاملة (FB)" },
    "All Inclusive (AI)": { en: "All Inclusive (AI)", ar: "شامل كلياً (AI)" },
  };
  return map[board]?.[lang] || board;
}

function buildSafePdfFileName(reference: string, clientName: string): string {
  const cleanClient = (clientName || "Client")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
  const cleanRef = (reference || "DOC").replace(/[^a-zA-Z0-9-_]+/g, "_");
  return `${cleanRef}${cleanClient ? `-${cleanClient}` : ""}.pdf`;
}

function loadHtml2PdfScript(): Promise<any> {
  return new Promise((resolve, reject) => {
    const w = window as any;
    if (w.html2pdf) return resolve(w.html2pdf);

    const existing = document.getElementById(
      "safar-html2pdf-cdn"
    ) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(w.html2pdf));
      existing.addEventListener("error", () =>
        reject(new Error("html2pdf load error"))
      );
      return;
    }

    const script = document.createElement("script");
    script.id = "safar-html2pdf-cdn";
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
    script.async = true;
    script.onload = () => {
      if (w.html2pdf) resolve(w.html2pdf);
      else reject(new Error("html2pdf unavailable"));
    };
    script.onerror = () => reject(new Error("html2pdf network error"));
    document.head.appendChild(script);
  });
}

async function generateBrowserPdfBlob(
  fullHtml: string,
  fileName: string
): Promise<Blob> {
  const html2pdf = await loadHtml2PdfScript();

  const parser = new DOMParser();
  const parsed = parser.parseFromString(fullHtml, "text/html");
  const styleText = parsed.querySelector("style")?.textContent || "";
  const bodyHtml = parsed.body?.innerHTML || "";
  const docDir = parsed.documentElement.getAttribute("dir") || "ltr";
  const docLang = parsed.documentElement.getAttribute("lang") || "fr";

  const host = document.createElement("div");
  host.className = "force-light";
  host.setAttribute("dir", docDir);
  host.setAttribute("lang", docLang);
  host.style.position = "fixed";
  host.style.left = "-12000px";
  host.style.top = "0";
  host.style.width = "760px";
  host.style.padding = "20px";
  host.style.background = "#ffffff";
  host.style.color = "#0f172a";
  host.style.zIndex = "-1";
  host.innerHTML = `<style>${styleText}</style><div class="pdf-capture-root">${bodyHtml}</div>`;
  document.body.appendChild(host);

  try {
    // Attendre le chargement du QR Code avant la capture PDF
    const imgs = Array.from(host.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) => {
        img.crossOrigin = "anonymous";
        if (img.complete) return Promise.resolve();
        return new Promise<void>((res) => {
          img.onload = () => res();
          img.onerror = () => res();
          setTimeout(res, 2500);
        });
      })
    );

    const blob: Blob = await html2pdf()
      .set({
        margin: [8, 8, 8, 8],
        filename: fileName,
        image: { type: "jpeg", quality: 0.96 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: "#ffffff",
          logging: false,
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      })
      .from(host)
      .outputPdf("blob");

    return blob;
  } finally {
    host.remove();
  }
}

function printHtmlDocumentWithImages(html: string) {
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

  let printed = false;
  const runPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 60000);
    }
  };

  const imgs = Array.from(iframeDoc.images);
  if (imgs.length === 0) {
    setTimeout(runPrint, 150);
  } else {
    let remaining = imgs.length;
    const done = () => {
      remaining -= 1;
      if (remaining <= 0) setTimeout(runPrint, 120);
    };
    imgs.forEach((img) => {
      if (img.complete) done();
      else {
        img.onload = done;
        img.onerror = done;
      }
    });
    setTimeout(runPrint, 2500);
  }
}

export function DocumentsGeneratorClient({
  agency,
  clients,
  programs,
}: {
  agency: { id: string; name: string; phone: string | null; address: string };
  clients: ClientOption[];
  programs: ProgramOption[];
}) {
  const { lang, dir, tr } = useLanguage();
  const uiLang: PdfLang = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";

  const docKindBadgeLabel = (kind: DocKind) => {
    if (kind === "VOUCHER") return tr("VOUCHER", "وصل فندقي", "VOUCHER");
    if (kind === "ATTESTATION") return tr("ATTESTATION", "شهادة حجز", "CERTIFICATE");
    return tr("CONTRAT", "عقد سفر", "CONTRACT");
  };

  const storageKey = `safar_official_docs_${agency.id}`;

  const [docKind, setDocKind] = useState<DocKind>("VOUCHER");
  const [pdfLang, setPdfLang] = useState<PdfLang>("fr");
  const [reference, setReference] = useState(() => generateReference("VOUCHER"));

  // Sélections rapides BDD
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState("");

  // Client principal + accompagnants
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientPassport, setClientPassport] = useState("");
  const [clientNationality, setClientNationality] = useState("Algérienne");
  const [clientBirthDate, setClientBirthDate] = useState("");
  const [companions, setCompanions] = useState<Companion[]>([]);

  // Détails séjour / hôtel / contrat
  const [programTitle, setProgramTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [hotelName, setHotelName] = useState("");
  const [hotelAddress, setHotelAddress] = useState("");
  const [confirmationNo, setConfirmationNo] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [roomType, setRoomType] = useState("Double Standard");
  const [roomCount, setRoomCount] = useState(1);
  const [boardBasis, setBoardBasis] = useState("Petit-Déjeuner (BB)");
  const [flightInfo, setFlightInfo] = useState("");

  // Financier & clauses (Contrat)
  const [totalAmount, setTotalAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [includedServices, setIncludedServices] = useState(
    DEFAULT_INCLUDED_BY_LANG.fr
  );
  const [contractTerms, setContractTerms] = useState(DEFAULT_TERMS_BY_LANG.fr);
  const [specialNotes, setSpecialNotes] = useState("");

  // Historique sauvegardé + état envoi PDF WhatsApp
  const [savedDocs, setSavedDocs] = useState<SavedDocRecord[]>([]);
  const [saveToast, setSaveToast] = useState(false);
  const [sendingWaPdf, setSendingWaPdf] = useState(false);
  const [waPdfNotice, setWaPdfNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedDocs(parsed);
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const persistDocs = (next: SavedDocRecord[]) => {
    setSavedDocs(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSwitchKind = (nextKind: DocKind) => {
    setDocKind(nextKind);
    setReference(generateReference(nextKind));
  };

  const handleSwitchPdfLang = (nextLang: PdfLang) => {
    setPdfLang(nextLang);
    if (ALL_DEFAULT_INCLUDED.includes(includedServices)) {
      setIncludedServices(DEFAULT_INCLUDED_BY_LANG[nextLang]);
    }
    if (ALL_DEFAULT_TERMS.includes(contractTerms)) {
      setContractTerms(DEFAULT_TERMS_BY_LANG[nextLang]);
    }
  };

  const handleSelectClient = (id: string) => {
    setSelectedClientId(id);
    const c = clients.find((item) => item.id === id);
    if (!c) return;
    setClientName(`${c.lastName.toUpperCase()} ${c.firstName}`.trim());
    setClientPhone(c.phone);
    setClientPassport(c.passport);
    setClientNationality(c.nationality || "Algérienne");
    setClientBirthDate(c.birthDate || "");
  };

  const handleSelectProgram = (id: string) => {
    setSelectedProgramId(id);
    const p = programs.find((item) => item.id === id);
    if (!p) return;
    setProgramTitle(p.title);
    if (p.destination) setDestination(p.destination);
    if (p.hotelName) setHotelName(p.hotelName);
    if (p.roomType) setRoomType(p.roomType);
    if (p.startDate) setCheckIn(p.startDate);
    if (p.endDate) setCheckOut(p.endDate);
    if (p.price > 0) setTotalAmount(p.price);
  };

  const addCompanion = () => {
    setCompanions((prev) => [
      ...prev,
      {
        id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        fullName: "",
        passport: "",
      },
    ]);
  };

  const updateCompanion = (
    id: string,
    field: "fullName" | "passport",
    value: string
  ) => {
    setCompanions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const removeCompanion = (id: string) => {
    setCompanions((prev) => prev.filter((c) => c.id !== id));
  };

  const nights = useMemo(() => calcNights(checkIn, checkOut), [checkIn, checkOut]);
  const remainingAmount = Math.max(
    0,
    (Number(totalAmount) || 0) - (Number(paidAmount) || 0)
  );
  const totalTravelers =
    1 + companions.filter((c) => c.fullName.trim()).length;

  // QR Code de vérification authentique
  const qrCodeUrl = useMemo(() => {
    const docLabel =
      docKind === "VOUCHER"
        ? "HOTEL VOUCHER"
        : docKind === "ATTESTATION"
        ? "ATTESTATION DE RESERVATION"
        : "CONTRAT DE VOYAGE";

    const payload = [
      `DOCUMENT VERIFIE — ${docLabel}`,
      `REF: ${reference}`,
      `AGENCE: ${agency.name}${agency.phone ? ` (${agency.phone})` : ""}`,
      `CLIENT: ${clientName || "N/A"}`,
      clientPassport ? `PASSEPORT: ${clientPassport}` : "",
      destination ? `DESTINATION: ${destination}` : "",
      hotelName ? `HOTEL: ${hotelName}` : "",
      checkIn ? `DATES: ${fmtDate(checkIn)} -> ${fmtDate(checkOut)}` : "",
      docKind === "CONTRAT" && totalAmount > 0
        ? `TOTAL: ${fmtDA(totalAmount, "fr")} | PAYE: ${fmtDA(paidAmount, "fr")}`
        : "",
      `EMIS LE: ${new Date().toLocaleDateString("fr-FR")}`,
      `SYSTEME: ${INVENTRA_BRAND.fullName}`,
    ]
      .filter(Boolean)
      .join("\n");

    return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=4&data=${encodeURIComponent(
      payload
    )}`;
  }, [
    docKind,
    reference,
    agency.name,
    agency.phone,
    clientName,
    clientPassport,
    destination,
    hotelName,
    checkIn,
    checkOut,
    totalAmount,
    paidAmount,
  ]);

  const handleSaveDoc = () => {
    const record: SavedDocRecord = {
      id: `doc-${Date.now()}`,
      savedAt: new Date().toISOString(),
      docKind,
      pdfLang,
      reference,
      clientName: clientName.trim() || tr("Client", "زبون", "Client"),
      clientPhone,
      clientPassport,
      clientNationality,
      clientBirthDate,
      companions,
      programTitle,
      destination,
      hotelName,
      hotelAddress,
      confirmationNo,
      checkIn,
      checkOut,
      roomType,
      roomCount,
      boardBasis,
      flightInfo,
      totalAmount,
      paidAmount,
      includedServices,
      contractTerms,
      specialNotes,
    };
    persistDocs([record, ...savedDocs].slice(0, 30));
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2200);
  };

  const handleLoadDoc = (doc: SavedDocRecord) => {
    setDocKind(doc.docKind);
    setPdfLang(doc.pdfLang || "fr");
    setReference(doc.reference);
    setClientName(doc.clientName);
    setClientPhone(doc.clientPhone);
    setClientPassport(doc.clientPassport);
    setClientNationality(doc.clientNationality);
    setClientBirthDate(doc.clientBirthDate);
    setCompanions(doc.companions || []);
    setProgramTitle(doc.programTitle);
    setDestination(doc.destination);
    setHotelName(doc.hotelName);
    setHotelAddress(doc.hotelAddress);
    setConfirmationNo(doc.confirmationNo);
    setCheckIn(doc.checkIn);
    setCheckOut(doc.checkOut);
    setRoomType(doc.roomType);
    setRoomCount(doc.roomCount || 1);
    setBoardBasis(doc.boardBasis);
    setFlightInfo(doc.flightInfo);
    setTotalAmount(doc.totalAmount || 0);
    setPaidAmount(doc.paidAmount || 0);
    setIncludedServices(
      doc.includedServices || DEFAULT_INCLUDED_BY_LANG[doc.pdfLang || "fr"]
    );
    setContractTerms(
      doc.contractTerms || DEFAULT_TERMS_BY_LANG[doc.pdfLang || "fr"]
    );
    setSpecialNotes(doc.specialNotes || "");
  };

  const handleDeleteSaved = (id: string) => {
    persistDocs(savedDocs.filter((d) => d.id !== id));
  };

  // Texte récapitulatif WhatsApp (FR / EN / AR)
  const whatsappMessage = useMemo(() => {
    if (pdfLang === "ar") {
      const titleDocAr =
        docKind === "VOUCHER"
          ? "وصل الحجز الفندقي (Voucher)"
          : docKind === "ATTESTATION"
          ? "شهادة تأكيد الحجز"
          : "عقد السفر والخدمات";

      return [
        `السلام عليكم ${clientName || ""}،`,
        `${titleDocAr} الخاص بكم جاهز لدى وكالة *${agency.name}* (تجدون ملف PDF مرفقاً).`,
        `• المرجع : *${reference}*`,
        destination ? `• الوجهة : ${destination}` : "",
        hotelName ? `• الفندق : ${hotelName}` : "",
        checkIn
          ? `• التواريخ : من ${fmtDate(checkIn)} إلى ${fmtDate(checkOut)}`
          : "",
        docKind === "CONTRAT" && totalAmount > 0
          ? `• المبلغ الإجمالي : ${fmtDA(totalAmount, "ar")} (المدفوع : ${fmtDA(
              paidAmount,
              "ar"
            )} / المتبقي : ${fmtDA(remainingAmount, "ar")})`
          : "",
        `شكراً لثقتكم بنا!`,
      ]
        .filter(Boolean)
        .join("\n");
    }

    if (pdfLang === "en") {
      const titleDocEn =
        docKind === "VOUCHER"
          ? "Your Hotel Voucher"
          : docKind === "ATTESTATION"
          ? "Your Booking Confirmation Certificate"
          : "Your Travel Service Contract";

      return [
        `Hello ${clientName || ""},`,
        `${titleDocEn} is ready at *${agency.name}* (please find the PDF attached).`,
        `• Reference: *${reference}*`,
        destination ? `• Destination: ${destination}` : "",
        hotelName ? `• Hotel: ${hotelName}` : "",
        checkIn ? `• Dates: ${fmtDate(checkIn)} to ${fmtDate(checkOut)}` : "",
        docKind === "CONTRAT" && totalAmount > 0
          ? `• Total: ${fmtDA(totalAmount, "en")} (Paid: ${fmtDA(
              paidAmount,
              "en"
            )} / Balance: ${fmtDA(remainingAmount, "en")})`
          : "",
        `Thank you for your trust!`,
      ]
        .filter(Boolean)
        .join("\n");
    }

    const titleDoc =
      docKind === "VOUCHER"
        ? "Votre Bon d'Échange Hôtel (Voucher)"
        : docKind === "ATTESTATION"
        ? "Votre Attestation de Réservation"
        : "Votre Contrat de Voyage";

    return [
      `Bonjour ${clientName || ""},`,
      `${titleDoc} est prêt auprès de *${agency.name}* (vous trouverez le document PDF en pièce jointe).`,
      `• Référence : *${reference}*`,
      destination ? `• Destination : ${destination}` : "",
      hotelName ? `• Hôtel : ${hotelName}` : "",
      checkIn ? `• Dates : du ${fmtDate(checkIn)} au ${fmtDate(checkOut)}` : "",
      docKind === "CONTRAT" && totalAmount > 0
        ? `• Montant total : ${fmtDA(totalAmount, "fr")} (Versé : ${fmtDA(
            paidAmount,
            "fr"
          )} / Reste : ${fmtDA(remainingAmount, "fr")})`
        : "",
      `Merci pour votre confiance !`,
    ]
      .filter(Boolean)
      .join("\n");
  }, [
    pdfLang,
    clientName,
    docKind,
    agency.name,
    reference,
    destination,
    hotelName,
    checkIn,
    checkOut,
    totalAmount,
    paidAmount,
    remainingAmount,
  ]);

  const whatsappUrl = useMemo(() => {
    const waPhone = toWhatsAppPhone(clientPhone);
    if (!waPhone) return null;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(whatsappMessage)}`;
  }, [clientPhone, whatsappMessage]);

  // Constructeur HTML A4 commun (utilisé pour Imprimer ET pour Envoyer PDF + WhatsApp)
  const buildDocumentHtml = () => {
    const isPdfAr = pdfLang === "ar";
    const isPdfEn = pdfLang === "en";
    const L = (fr: string, en: string, ar: string) =>
      isPdfAr ? ar : isPdfEn ? en : fr;

    const todayStr = new Date().toLocaleDateString(
      isPdfEn ? "en-GB" : "fr-FR"
    );

    const titleMap: Record<DocKind, string> = {
      VOUCHER: L(
        "BON D'ÉCHANGE HÔTEL (VOUCHER)",
        "HOTEL VOUCHER / EXCHANGE ORDER",
        "وصل حجز فندقي (VOUCHER)"
      ),
      ATTESTATION: L(
        "ATTESTATION DE RÉSERVATION",
        "BOOKING CONFIRMATION CERTIFICATE",
        "شهادة تأكيد الحجز"
      ),
      CONTRAT: L(
        "CONTRAT DE VOYAGE & PRESTATIONS",
        "TRAVEL SERVICE CONTRACT",
        "عقد سفر وخدمات سياحية"
      ),
    };

    const accentColor =
      docKind === "VOUCHER"
        ? "#0284c7"
        : docKind === "ATTESTATION"
        ? "#059669"
        : "#b45309";

    const translatedBoard = translateBoardBasis(boardBasis, pdfLang);

    const travelersList = [
      {
        name: clientName || "—",
        passport: clientPassport || "—",
        role: L("Voyageur Principal", "Lead Traveler", "المسافر الرئيسي"),
      },
      ...companions
        .filter((c) => c.fullName.trim())
        .map((c) => ({
          name: c.fullName,
          passport: c.passport || "—",
          role: L("Accompagnant", "Accompanying Guest", "مرافق"),
        })),
    ];

    const travelersRowsHtml = travelersList
      .map(
        (trav, idx) => `
        <tr class="${idx % 2 === 1 ? "alt" : ""}">
          <td class="center bold" style="width:28px;">${idx + 1}</td>
          <td class="bold ${isPdfAr ? "" : "upper"}">${escapeHtml(trav.name)}</td>
          <td class="mono upper" dir="ltr">${escapeHtml(trav.passport)}</td>
          <td>${escapeHtml(trav.role)}</td>
        </tr>
      `
      )
      .join("");

    let specificBodyHtml = "";

    if (docKind === "VOUCHER") {
      specificBodyHtml = `
        <div class="section-box">
          <div class="section-title">${L(
            "DÉTAILS DE L'HÉBERGEMENT",
            "ACCOMMODATION & STAY DETAILS",
            "تفاصيل الإقامة الفندقية"
          )}</div>
          <div class="info-grid">
            <div><span class="lbl">${L("Nom de l'Hôtel", "Hotel Name", "اسم الفندق")} :</span><div class="val big">${escapeHtml(hotelName || "—")}</div></div>
            <div><span class="lbl">${L("N° de Confirmation / PNR", "Confirmation / PNR", "رقم التأكيد / الحجز")} :</span><div class="val mono big" dir="ltr">${escapeHtml(confirmationNo || reference)}</div></div>
            <div><span class="lbl">${L("Ville / Destination", "Destination / City", "المدينة / الوجهة")} :</span><div class="val">${escapeHtml(destination || "—")}</div></div>
            <div><span class="lbl">${L("Adresse de l'Hôtel", "Hotel Address", "عنوان الفندق")} :</span><div class="val">${escapeHtml(hotelAddress || "—")}</div></div>
          </div>
          <div class="dates-bar">
            <div><span class="lbl">${L("CHECK-IN", "CHECK-IN", "تاريخ الدخول")}</span><div class="val big" dir="ltr">${escapeHtml(fmtDate(checkIn))}</div></div>
            <div><span class="lbl">${L("CHECK-OUT", "CHECK-OUT", "تاريخ المغادرة")}</span><div class="val big" dir="ltr">${escapeHtml(fmtDate(checkOut))}</div></div>
            <div><span class="lbl">${L("NUITÉES", "NIGHTS", "عدد الليالي")}</span><div class="val big">${nights > 0 ? `${nights}` : "—"}</div></div>
            <div><span class="lbl">${L("CHAMBRES / PAX", "ROOMS / PAX", "الغرف / الأشخاص")}</span><div class="val big" dir="ltr">${roomCount} / ${totalTravelers}</div></div>
          </div>
          <div class="info-grid" style="margin-top:10px;">
            <div><span class="lbl">${L("Type de Chambre", "Room Type", "نوع الغرفة")} :</span><div class="val">${escapeHtml(roomType || "—")}</div></div>
            <div><span class="lbl">${L("Formule / Pension", "Board / Meal Plan", "نظام الإقامة / الإطعام")} :</span><div class="val">${escapeHtml(translatedBoard || "—")}</div></div>
          </div>
          ${
            flightInfo
              ? `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1;"><span class="lbl">${L(
                  "Infos Vol / Transfert",
                  "Flight / Transfer Info",
                  "معلومات الرحلة / النقل"
                )} :</span> <strong>${escapeHtml(flightInfo)}</strong></div>`
              : ""
          }
        </div>

        <div class="section-box">
          <div class="section-title">${L(
            "LISTE DES OCCUPANTS / VOYAGEURS",
            "GUEST LIST",
            "قائمة النزلاء / المسافرين"
          )}</div>
          <table>
            <thead>
              <tr>
                <th class="center">${L("N°", "No.", "رقم")}</th>
                <th>${L("Nom & Prénom", "Full Name", "الاسم واللقب")}</th>
                <th>${L("N° Passeport", "Passport No.", "رقم جواز السفر")}</th>
                <th>${L("Statut", "Status", "الصفة")}</th>
              </tr>
            </thead>
            <tbody>${travelersRowsHtml}</tbody>
          </table>
        </div>

        ${
          specialNotes
            ? `<div class="note-box"><strong>${L(
                "Remarques Spéciales",
                "Special Remarks",
                "ملاحظات خاصة"
              )} :</strong><br/>${escapeHtml(specialNotes).replace(/\n/g, "<br/>")}</div>`
            : ""
        }

        <div class="notice">
          ${L(
            "Veuillez présenter ce bon d'échange à la réception de l'hôtel lors de votre arrivée (check-in). Les prestations mentionnées ci-dessus sont réservées par l'agence émettrice.",
            "Please present this voucher upon check-in at the hotel reception. Accommodation services listed above are pre-booked through the issuing travel agency.",
            "يرجى تقديم هذا الوصل لمكتب الاستقبال في الفندق عند الوصول (تسجيل الدخول). جميع الخدمات المذكورة أعلاه محجوزة ومؤكدة عن طريق الوكالة المصدرة."
          )}
        </div>
      `;
    } else if (docKind === "ATTESTATION") {
      specificBodyHtml = `
        <div class="cert-intro">
          ${L(
            `Nous soussignés, l'agence de tourisme et de voyages <strong>${escapeHtml(agency.name)}</strong>, attestons par la présente que le(s) voyageur(s) ci-dessous bénéficie(nt) d'une réservation confirmée au sein de notre agence selon les informations détaillées ci-après :`,
            `We, <strong>${escapeHtml(agency.name)}</strong>, licensed travel agency, hereby certify that the traveler(s) listed below hold a confirmed travel & accommodation reservation with our agency for the itinerary detailed below.`,
            `نحن وكالة السياحة والأسفار <strong>${escapeHtml(agency.name)}</strong>، نشهد بموجب هذه الوثيقة أن المسافر(ين) المذكور(ين) أدناه يستفيد(ون) من حجز مؤكد لدى وكالتنا وفق التفاصيل المبينة أدناه :`
          )}
        </div>

        <div class="section-box">
          <div class="section-title">${L(
            "IDENTITÉ DU BÉNÉFICIAIRE",
            "TRAVELER INFORMATION",
            "معلومات المستفيد"
          )}</div>
          <div class="info-grid">
            <div><span class="lbl">${L("Nom & Prénom", "Full Name", "الاسم واللقب")} :</span><div class="val big ${isPdfAr ? "" : "upper"}">${escapeHtml(clientName || "—")}</div></div>
            <div><span class="lbl">${L("N° de Passeport", "Passport Number", "رقم جواز السفر")} :</span><div class="val mono big upper" dir="ltr">${escapeHtml(clientPassport || "—")}</div></div>
            <div><span class="lbl">${L("Nationalité", "Nationality", "الجنسية")} :</span><div class="val">${escapeHtml(clientNationality || "—")}</div></div>
            <div><span class="lbl">${L("Date de Naissance", "Date of Birth", "تاريخ الميلاد")} :</span><div class="val" dir="ltr">${escapeHtml(fmtDate(clientBirthDate))}</div></div>
          </div>
          ${
            companions.filter((c) => c.fullName.trim()).length > 0
              ? `<div style="margin-top:10px;"><div class="lbl" style="margin-bottom:4px;">${L(
                  "Voyageurs accompagnants",
                  "Accompanying Travelers",
                  "المسافرون المرافقون"
                )} :</div><table><thead><tr><th class="center">${L("N°", "No.", "رقم")}</th><th>${L(
                  "Nom & Prénom",
                  "Full Name",
                  "الاسم واللقب"
                )}</th><th>${L("Passeport", "Passport", "جواز السفر")}</th><th>${L(
                  "Statut",
                  "Role",
                  "الصفة"
                )}</th></tr></thead><tbody>${travelersRowsHtml}</tbody></table></div>`
              : ""
          }
        </div>

        <div class="section-box">
          <div class="section-title">${L(
            "DÉTAILS DE LA RÉSERVATION",
            "RESERVATION SUMMARY",
            "تفاصيل الحجز"
          )}</div>
          <div class="info-grid">
            <div><span class="lbl">${L("Programme / Objet", "Program / Purpose", "البرنامج / الغرض")} :</span><div class="val">${escapeHtml(programTitle || L("Séjour Touristique", "Tourist Stay", "إقامة سياحية"))}</div></div>
            <div><span class="lbl">${L("Destination", "Destination", "الوجهة")} :</span><div class="val">${escapeHtml(destination || "—")}</div></div>
            <div><span class="lbl">${L("Date d'Arrivée / Départ", "Departure / Check-in", "تاريخ الذهاب / الوصول")} :</span><div class="val" dir="ltr">${escapeHtml(fmtDate(checkIn))}</div></div>
            <div><span class="lbl">${L("Date de Retour", "Return / Check-out", "تاريخ العودة")} :</span><div class="val" dir="ltr">${escapeHtml(fmtDate(checkOut))}${nights > 0 ? ` (${nights} ${L("nuits", "nights", "ليالي")})` : ""}</div></div>
            <div><span class="lbl">${L("Hôtel / Hébergement", "Confirmed Hotel", "الفندق / الإقامة")} :</span><div class="val">${escapeHtml(hotelName || "—")}${hotelAddress ? ` — ${escapeHtml(hotelAddress)}` : ""}</div></div>
            <div><span class="lbl">${L("Vol / Référence", "Flight / Booking Ref", "الرحلة / رقم المرجع")} :</span><div class="val mono" dir="ltr">${escapeHtml(flightInfo || confirmationNo || reference)}</div></div>
          </div>
        </div>

        ${
          specialNotes
            ? `<div class="note-box"><strong>${L(
                "Observations",
                "Additional Notes",
                "ملاحظات إضافية"
              )} :</strong><br/>${escapeHtml(specialNotes).replace(/\n/g, "<br/>")}</div>`
            : ""
        }

        <div class="notice">
          ${L(
            "La présente attestation est délivrée à la demande de l'intéressé(e) pour servir et valoir ce que de droit (dossier consulaire, demande de visa ou justificatif administratif).",
            "This certificate is issued at the request of the concerned party to serve and be valid where required (visa application, embassy, or employer).",
            "سُلمت هذه الشهادة بناءً على طلب المعني(ة) بالأمر للإدلاء بها لدى الجهات المختصة (ملف التأشيرة، القنصلية أو الإدارة)."
          )}
        </div>
      `;
    } else {
      specificBodyHtml = `
        <div class="section-box">
          <div class="section-title">${L(
            "IDENTIFICATION DU CLIENT & VOYAGEURS",
            "CONTRACTING PARTIES & TRAVELERS",
            "بيانات الزبون والمسافرين"
          )}</div>
          <div class="info-grid">
            <div><span class="lbl">${L("Client Contractant", "Client Full Name", "الزبون المتعاقد")} :</span><div class="val big ${isPdfAr ? "" : "upper"}">${escapeHtml(clientName || "—")}</div></div>
            <div><span class="lbl">${L("Téléphone", "Phone", "رقم الهاتف")} :</span><div class="val" dir="ltr">${escapeHtml(clientPhone || "—")}</div></div>
            <div><span class="lbl">${L("N° Passeport", "Passport No.", "رقم جواز السفر")} :</span><div class="val mono upper" dir="ltr">${escapeHtml(clientPassport || "—")}</div></div>
            <div><span class="lbl">${L("Nombre de Voyageurs", "Travelers Count", "عدد المسافرين")} :</span><div class="val">${totalTravelers} ${L("PAX", "PAX", "مسافر")}</div></div>
          </div>
          ${
            companions.filter((c) => c.fullName.trim()).length > 0
              ? `<div style="margin-top:8px;"><table><thead><tr><th class="center">${L("N°", "No.", "رقم")}</th><th>${L(
                  "Nom & Prénom",
                  "Full Name",
                  "الاسم واللقب"
                )}</th><th>${L("Passeport", "Passport", "جواز السفر")}</th><th>${L(
                  "Statut",
                  "Role",
                  "الصفة"
                )}</th></tr></thead><tbody>${travelersRowsHtml}</tbody></table></div>`
              : ""
          }
        </div>

        <div class="section-box">
          <div class="section-title">${L(
            "PROGRAMME & CONDITIONS FINANCIÈRES",
            "TRIP & FINANCIAL TERMS",
            "البرنامج والشروط المالية"
          )}</div>
          <div class="info-grid">
            <div><span class="lbl">${L("Programme / Séjour", "Program", "البرنامج / الرحلة")} :</span><div class="val">${escapeHtml(programTitle || "—")}</div></div>
            <div><span class="lbl">${L("Destination", "Destination", "الوجهة")} :</span><div class="val">${escapeHtml(destination || "—")}</div></div>
            <div><span class="lbl">${L("Dates du Séjour", "Dates", "تواريخ الإقامة")} :</span><div class="val" dir="ltr">${escapeHtml(fmtDate(checkIn))} → ${escapeHtml(fmtDate(checkOut))}</div></div>
            <div><span class="lbl">${L("Hôtel / Chambre", "Hotel / Room", "الفندق / الغرفة")} :</span><div class="val">${escapeHtml(hotelName || "—")} (${escapeHtml(roomType || "—")} • ${escapeHtml(translatedBoard || "—")})</div></div>
          </div>

          <div class="finance-strip">
            <div><span class="lbl">${L("MONTANT TOTAL", "TOTAL PRICE", "المبلغ الإجمالي")}</span><div class="val big">${escapeHtml(fmtDA(totalAmount, pdfLang))}</div></div>
            <div><span class="lbl">${L("ACOMPTE VERSÉ", "DEPOSIT PAID", "التسبيق المدفوع")}</span><div class="val big" style="color:#047857;">${escapeHtml(fmtDA(paidAmount, pdfLang))}</div></div>
            <div><span class="lbl">${L("RESTE À PAYER", "BALANCE DUE", "المبلغ المتبقي")}</span><div class="val big" style="color:${remainingAmount > 0 ? "#be123c" : "#047857"};">${escapeHtml(fmtDA(remainingAmount, pdfLang))}</div></div>
          </div>
        </div>

        ${
          includedServices
            ? `<div class="section-box"><div class="section-title">${L(
                "PRESTATIONS INCLUSES",
                "INCLUDED SERVICES",
                "الخدمات المشمولة في العرض"
              )}</div><div style="white-space:pre-line; font-size:10.5px;">${escapeHtml(includedServices)}</div></div>`
            : ""
        }

        ${
          contractTerms
            ? `<div class="section-box"><div class="section-title">${L(
                "CONDITIONS GÉNÉRALES & ANNULATION",
                "GENERAL TERMS & CANCELLATION POLICY",
                "الشروط العامة وسياسة الإلغاء"
              )}</div><div style="white-space:pre-line; font-size:10px; color:#334155;">${escapeHtml(contractTerms)}</div></div>`
            : ""
        }
      `;
    }

    return `<!DOCTYPE html>
<html lang="${pdfLang}" dir="${isPdfAr ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(reference)} — ${escapeHtml(agency.name)}</title>
  <style>
    @page { size: A4 portrait; margin: 11mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :root, html, body {
      color-scheme: light only !important;
      margin: 0;
      padding: 0;
      font-family: ${isPdfAr ? "'Tahoma', 'Segoe UI', Arial, sans-serif" : "Arial, Helvetica, sans-serif"};
      color: #0f172a !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      font-size: ${isPdfAr ? "11.5px" : "11px"};
      line-height: ${isPdfAr ? "1.6" : "1.45"};
    }
    .top-banner { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; border-bottom: 3px solid ${accentColor}; padding-bottom: 12px; margin-bottom: 14px; }
    .agency-name { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .muted { color: #64748b; margin: 2px 0 0 0; font-size: 10.5px; }
    .doc-title { margin: 0; font-size: 14px; font-weight: 900; text-transform: uppercase; color: ${accentColor}; }
    .ref-pill { display: inline-block; margin-top: 4px; padding: 3px 8px; border-radius: 5px; background: #f1f5f9; border: 1px solid #cbd5e1; font-family: "Courier New", monospace; font-weight: 800; font-size: 11px; color: #0f172a; }
    .qr-wrap { display: flex; align-items: center; gap: 10px; text-align: ${isPdfAr ? "left" : "right"}; }
    .qr-img { width: 78px; height: 78px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 3px; background: #ffffff; }
    .section-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid; background: #ffffff; }
    .section-title { font-size: 10.5px; font-weight: 900; text-transform: uppercase; letter-spacing: ${isPdfAr ? "0" : "0.06em"}; color: ${accentColor}; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 8px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
    .lbl { font-size: 9.5px; font-weight: 800; text-transform: uppercase; color: #64748b; display: block; }
    .val { font-weight: 700; color: #0f172a; margin-top: 2px; }
    .val.big { font-size: 13px; font-weight: 900; }
    .mono { font-family: "Courier New", monospace; }
    .upper { text-transform: uppercase; }
    .bold { font-weight: 700; }
    .center { text-align: center; }
    .dates-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin-top: 10px; text-align: center; }
    .finance-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin-top: 10px; text-align: center; }
    table { width: 100%; border-collapse: collapse; margin-top: 4px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: ${isPdfAr ? "right" : "left"}; font-size: 10.5px; color: #0f172a; background: #ffffff; }
    th { background: #f1f5f9 !important; font-weight: 800; font-size: 9.8px; text-transform: uppercase; }
    tr.alt td { background: #f8fafc; }
    .cert-intro { background: #f8fafc; border-${isPdfAr ? "right" : "left"}: 4px solid ${accentColor}; padding: 10px 12px; margin-bottom: 12px; font-size: 11.5px; color: #0f172a; }
    .note-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 10px; margin-bottom: 12px; font-size: 10.5px; color: #0f172a; }
    .notice { font-size: 10px; color: #475569; font-style: ${isPdfAr ? "normal" : "italic"}; margin-top: 8px; }
    .signatures { display: flex; justify-content: space-between; margin-top: 26px; page-break-inside: avoid; break-inside: avoid; }
    .sig-box { width: 44%; text-align: center; }
    .sig-line { margin-top: 48px; border-top: 1px solid #94a3b8; padding-top: 4px; font-size: 9.5px; color: #64748b; }
    .inventra-footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 9px; color: #64748b; direction: ltr; }
  </style>
</head>
<body>
  <div class="top-banner">
    <div>
      <h1 class="agency-name">${escapeHtml(agency.name)}</h1>
      ${agency.address ? `<p class="muted">${escapeHtml(agency.address)}</p>` : ""}
      ${agency.phone ? `<p class="muted">${L("Tél", "Tel", "الهاتف")} : <span dir="ltr">${escapeHtml(agency.phone)}</span></p>` : ""}
      <p class="muted">${L("Édité le", "Issued on", "صدر بتاريخ")} <span dir="ltr">${escapeHtml(todayStr)}</span></p>
    </div>
    <div class="qr-wrap">
      <div>
        <h2 class="doc-title">${escapeHtml(titleMap[docKind])}</h2>
        <div class="ref-pill" dir="ltr">${escapeHtml(reference)}</div>
        <div class="muted" style="font-size:9px; margin-top:4px;">${L("QR Code d'authenticité", "Scan QR to verify", "رمز QR للتحقق من الأصالة")}</div>
      </div>
      <img class="qr-img" crossorigin="anonymous" src="${escapeHtml(qrCodeUrl)}" alt="QR Verification" />
    </div>
  </div>

  ${specificBodyHtml}

  <div class="signatures">
    <div class="sig-box">
      <div class="bold">${L("Cachet & Signature de l'Agence", "Agency Stamp & Signature", "ختم وتوقيع الوكالة")}</div>
      <div class="sig-line">${escapeHtml(agency.name)}</div>
    </div>
    ${
      docKind === "CONTRAT"
        ? `<div class="sig-box">
            <div class="bold">${L("Signature du Client (Lu et approuvé)", "Client Signature (Read & Approved)", "توقيع الزبون (قرئ وصودق عليه)")}</div>
            <div class="sig-line">${escapeHtml(clientName || L("Client", "Client", "الزبون"))}</div>
          </div>`
        : `<div class="sig-box">
            <div class="bold">${L("Sceau Numérique", "Verification Code", "الختم الرقمي")}</div>
            <div class="sig-line" dir="ltr">${escapeHtml(reference)} — ${escapeHtml(todayStr)}</div>
          </div>`
    }
  </div>

  <div class="inventra-footer">
    ${escapeHtml(INVENTRA_BRAND.fullName)} • ${escapeHtml(INVENTRA_BRAND.phoneDisplay)} • ${escapeHtml(INVENTRA_BRAND.email)} • IG/TikTok : @${escapeHtml(INVENTRA_BRAND.instagramLabel)}
  </div>
</body>
</html>`;
  };

  const handlePrintPdf = () => {
    printHtmlDocumentWithImages(buildDocumentHtml());
  };

  // ENVOI PDF + RÉCAPITULATIF WHATSAPP (NATIF DANS .EXE, PARTAGE MOBILE, TÉLÉCHARGEMENT + WA SUR NAVIGATEUR PC)
  const handleSendWhatsAppWithPdf = async () => {
    if (!whatsappUrl || sendingWaPdf) return;
    setSendingWaPdf(true);
    setWaPdfNotice(null);

    const html = buildDocumentHtml();
    const fileName = buildSafePdfFileName(reference, clientName);

    try {
      const desktopBridge = (window as any).__safarDesktop;

      // 1. Mode logiciel Windows (.exe Electron) : génère le vrai PDF, le copie pour Ctrl+V et ouvre WhatsApp
      if (desktopBridge && typeof desktopBridge.sendPdfWhatsApp === "function") {
        const res = await desktopBridge.sendPdfWhatsApp({
          html,
          fileName,
          whatsappUrl,
        });
        if (res?.success) {
          setWaPdfNotice(
            res.copiedToClipboard
              ? tr(
                  `PDF "${fileName}" enregistré dans Téléchargements et copié ! Dans WhatsApp, faites simplement Ctrl + V pour joindre le PDF puis Envoyer.`,
                  `تم حفظ ملف PDF "${fileName}" في التنزيلات ونسخه! في واتساب اضغط فقط Ctrl + V لإرفاق الملف ثم إرسال.`,
                  `PDF "${fileName}" saved to Downloads and copied! In WhatsApp, just press Ctrl + V to attach the PDF and send.`
                )
              : tr(
                  `PDF "${fileName}" enregistré dans Téléchargements et WhatsApp ouvert. Glissez le fichier PDF dans la conversation.`,
                  `تم حفظ ملف PDF "${fileName}" في التنزيلات وفتح واتساب. اسحب الملف داخل المحادثة.`,
                  `PDF "${fileName}" saved to Downloads and WhatsApp opened. Drag the PDF file into the chat.`
                )
          );
          return;
        }
      }

      // 2. Mode Navigateur Web (Mobile + PC)
      const pdfBlob = await generateBrowserPdfBlob(html, fileName);
      const pdfFile = new File([pdfBlob], fileName, {
        type: "application/pdf",
      });

      const nav = navigator as any;
      if (
        typeof nav.share === "function" &&
        typeof nav.canShare === "function" &&
        nav.canShare({ files: [pdfFile] })
      ) {
        try {
          await nav.share({
            files: [pdfFile],
            title: reference,
            text: whatsappMessage,
          });
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === "AbortError") return;
        }
      }

      // Navigateur PC : télécharge le PDF automatiquement + ouvre WhatsApp avec le texte
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);

      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      setWaPdfNotice(
        tr(
          `PDF "${fileName}" téléchargé et WhatsApp ouvert ! Glissez-le simplement dans la conversation.`,
          `تم تحميل ملف PDF "${fileName}" وفتح واتساب! اسحبه مباشرة داخل المحادثة.`,
          `PDF "${fileName}" downloaded and WhatsApp opened! Simply drop it into the chat.`
        )
      );
    } catch (err) {
      console.error("Erreur génération PDF WhatsApp:", err);
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    } finally {
      setSendingWaPdf(false);
    }
  };

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20 font-sans">
      {/* HEADER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 rounded-[2.5rem] p-7 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 flex-shrink-0">
            <FileCheck className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sky-400 text-xs font-black uppercase tracking-widest mb-1">
              {tr(
                "Documents Officiels • QR Vérifié",
                "وثائق رسمية • برمز QR موثّق",
                "Official Documents • Verified QR"
              )}
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {tr(
                "Vouchers Hôtel, Attestations & Contrats PDF",
                "وصولات الفنادق، شهادات الحجز وعقود السفر PDF",
                "Hotel Vouchers, Certificates & PDF Contracts"
              )}
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              {tr(
                "Génère en 2 secondes des documents officiels en Français, Anglais ou Arabe avec QR Code d'authenticité.",
                "أنشئ في ثانيتين وثائق رسمية بالفرنسية أو الإنجليزية أو العربية مزودة برمز QR للتحقق من الأصالة.",
                "Generate official documents in French, English, or Arabic in seconds with an authenticity QR code."
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={handleSaveDoc}
            className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-black text-xs inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4 text-sky-400" />
            <span>
              {saveToast
                ? tr("Archivé !", "تم الأرشفة!", "Archived!")
                : tr("Sauvegarder", "حفظ", "Save")}
            </span>
          </button>

          {whatsappUrl && (
            <button
              type="button"
              disabled={sendingWaPdf}
              onClick={handleSendWhatsAppWithPdf}
              className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-70 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 transition-colors"
            >
              {sendingWaPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessageCircle className="w-4 h-4" />
              )}
              <span>
                {sendingWaPdf
                  ? tr("Création PDF...", "جاري إنشاء PDF...", "Building PDF...")
                  : tr("PDF + WhatsApp", "PDF + واتساب", "PDF + WhatsApp")}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePrintPdf}
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>{tr("Imprimer / PDF A4", "طباعة / PDF A4", "Print / A4 PDF")}</span>
          </button>
        </div>
      </div>

      {/* NOTIFICATION CONFIRMATION PDF + WHATSAPP */}
      {waPdfNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>{waPdfNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setWaPdfNotice(null)}
            className="text-xs font-black underline flex-shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* SÉLECTEUR DE TYPE DE DOCUMENT + LANGUE DU PDF (FR / EN / AR) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
          {(
            [
              {
                id: "VOUCHER",
                title: tr("Bon d'Échange (Voucher)", "وصل حجز فندقي (Voucher)", "Hotel Voucher"),
                sub: tr("Hôtel, chambre & pension", "الفندق، الغرفة والإطعام", "Hotel, room & board"),
                icon: Building2,
                activeCls:
                  "bg-sky-50 border-sky-500 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300",
              },
              {
                id: "ATTESTATION",
                title: tr("Attestation Réservation", "شهادة تأكيد الحجز", "Booking Certificate"),
                sub: tr("Visa, Consulat & Employeur", "للتأشيرة، القنصلية أو العمل", "Visa, Consulate & Employer"),
                icon: Award,
                activeCls:
                  "bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300",
              },
              {
                id: "CONTRAT",
                title: tr("Contrat de Voyage / Omra", "عقد سفر / عمرة", "Travel / Umrah Contract"),
                sub: tr("Prix, clauses & signatures", "السعر، الشروط والتوقيعات", "Price, terms & signatures"),
                icon: ScrollText,
                activeCls:
                  "bg-amber-50 border-amber-500 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = docKind === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchKind(item.id)}
                className={`p-3.5 rounded-2xl border-2 text-start flex items-center gap-3 transition-all ${
                  active
                    ? item.activeCls
                    : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-black text-xs sm:text-sm truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] font-medium opacity-75 truncate">
                    {item.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-500">
            <Globe className="w-4 h-4 text-sky-500" />
            <span>{tr("Langue PDF :", "لغة ملف PDF :", "PDF Language:")}</span>
          </div>
          <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-black">
            {(
              [
                { code: "fr", label: "Français" },
                { code: "en", label: "English" },
                { code: "ar", label: "العربية" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => handleSwitchPdfLang(opt.code)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pdfLang === opt.code
                    ? "bg-white dark:bg-slate-800 text-sky-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CORPS PRINCIPAL : FORMULAIRE + APERÇU QR & ARCHIVES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* COLONNE GAUCHE : SAISIE & PRÉ-REMPLISSAGE */}
        <div className="lg:col-span-8 space-y-6">
          {/* PRÉ-REMPLISSAGE RAPIDE BDD */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />{" "}
              {tr(
                "Pré-remplissage Rapide depuis Safar",
                "ملء سريع تلقائي من قاعدة بيانات سفر",
                "Quick Auto-Fill from Safar"
              )}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Client existant", "زبون مسجل", "Existing client")}
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                  className="w-full mt-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-sky-500"
                >
                  <option value="">
                    {tr("Choisir un client...", "اختر زبوناً...", "Choose a client...")}
                  </option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.lastName} {c.firstName} (
                      {c.phone || tr("Sans tél", "بدون هاتف", "No phone")})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Voyage ou Programme Omra",
                    "رحلة أو برنامج عمرة",
                    "Trip or Umrah Program"
                  )}
                </label>
                <select
                  value={selectedProgramId}
                  onChange={(e) => handleSelectProgram(e.target.value)}
                  className="w-full mt-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-sky-500"
                >
                  <option value="">
                    {tr(
                      "Choisir un séjour / Omra (optionnel)...",
                      "اختر رحلة أو عمرة (اختياري)...",
                      "Choose a trip / Umrah (optional)..."
                    )}
                  </option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.kind}] {p.title}{" "}
                      {p.price > 0 ? `— ${fmtDA(p.price, uiLang)}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* IDENTITÉ DU CLIENT & ACCOMPAGNANTS */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <User className="w-5 h-5 text-sky-500" />{" "}
                {tr(
                  "Voyageur Principal & Accompagnants",
                  "المسافر الرئيسي والمرافقون",
                  "Lead Traveler & Companions"
                )}
              </h2>
              <div className="flex items-center gap-2">
                <span
                  dir="ltr"
                  className="font-mono text-xs font-black px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-400"
                >
                  {reference}
                </span>
                <button
                  type="button"
                  onClick={() => setReference(generateReference(docKind))}
                  title={tr(
                    "Générer une nouvelle référence",
                    "إنشاء مرجع جديد",
                    "Generate new reference"
                  )}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-sky-600"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Nom & Prénom *", "الاسم واللقب *", "Full Name *")}
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder={tr("Ex: BENALI Mohamed", "مثال: بن علي محمد", "e.g. BENALI Mohamed")}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Téléphone (pour WhatsApp)", "الهاتف (للواتساب)", "Phone (for WhatsApp)")}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="0550..."
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("N° de Passeport", "رقم جواز السفر", "Passport Number")}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={clientPassport}
                  onChange={(e) => setClientPassport(e.target.value.toUpperCase())}
                  placeholder="Ex: 194520148"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-bold uppercase text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Nationalité", "الجنسية", "Nationality")}
                  </label>
                  <input
                    type="text"
                    value={clientNationality}
                    onChange={(e) => setClientNationality(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Date naissance", "تاريخ الميلاد", "Birth date")}
                  </label>
                  <input
                    type="date"
                    value={clientBirthDate}
                    onChange={(e) => setClientBirthDate(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            </div>

            {/* Accompagnants */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-500">
                  {tr("Accompagnants / Famille", "المرافقون / العائلة", "Companions / Family")} (
                  {companions.length})
                </span>
                <button
                  type="button"
                  onClick={addCompanion}
                  className="text-xs font-black text-sky-600 hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />{" "}
                  {tr("Ajouter un voyageur", "إضافة مرافق", "Add traveler")}
                </button>
              </div>

              {companions.map((cp) => (
                <div key={cp.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    placeholder={tr(
                      "Nom & Prénom de l'accompagnant",
                      "الاسم واللقب للمرافق",
                      "Companion full name"
                    )}
                    value={cp.fullName}
                    onChange={(e) =>
                      updateCompanion(cp.id, "fullName", e.target.value)
                    }
                    className="col-span-6 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    placeholder={tr("N° Passeport", "رقم الجواز", "Passport No.")}
                    value={cp.passport}
                    onChange={(e) =>
                      updateCompanion(
                        cp.id,
                        "passport",
                        e.target.value.toUpperCase()
                      )
                    }
                    className="col-span-5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono font-bold uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => removeCompanion(cp.id)}
                    className="col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg flex justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* DÉTAILS HÔTEL / SÉJOUR / VOL */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-500" />{" "}
              {tr(
                "Détails Hôtel, Séjour & Vol",
                "تفاصيل الفندق، الإقامة والرحلة",
                "Hotel, Stay & Flight Details"
              )}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Intitulé Programme / Séjour", "اسم البرنامج / الإقامة", "Program / Stay Title")}
                </label>
                <input
                  type="text"
                  value={programTitle}
                  onChange={(e) => setProgramTitle(e.target.value)}
                  placeholder={tr(
                    "Ex: Séjour Istanbul 8 Jours / Omra Ramadan",
                    "مثال: رحلة إسطنبول 8 أيام / عمرة رمضان",
                    "e.g. 8-Day Istanbul Stay / Ramadan Umrah"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Destination (Ville / Pays)", "الوجهة (المدينة / البلد)", "Destination (City / Country)")}
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder={tr(
                    "Ex: Istanbul, Turquie / Makkah",
                    "مثال: إسطنبول، تركيا / مكة المكرمة",
                    "e.g. Istanbul, Turkey / Makkah"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Nom de l'Hôtel", "اسم الفندق", "Hotel Name")}
                </label>
                <input
                  type="text"
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  placeholder={tr(
                    "Ex: Swissotel Al Maqam / Pullman Istanbul",
                    "مثال: سويس أوتيل المقام / بولمان إسطنبول",
                    "e.g. Swissotel Al Maqam / Pullman Istanbul"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Adresse de l'Hôtel / Quartier", "عنوان الفندق / الحي", "Hotel Address / District")}
                </label>
                <input
                  type="text"
                  value={hotelAddress}
                  onChange={(e) => setHotelAddress(e.target.value)}
                  placeholder={tr(
                    "Ex: Ibrahim Al Khalil St, Makkah / Taksim",
                    "مثال: شارع إبراهيم الخليل، مكة / تقسيم",
                    "e.g. Ibrahim Al Khalil St, Makkah / Taksim"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Check-in / Départ", "تاريخ الدخول / الذهاب", "Check-in / Departure")}
                </label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Check-out / Retour", "تاريخ الخروج / العودة", "Check-out / Return")}{" "}
                  {nights > 0
                    ? `(${nights} ${tr("nuits", "ليالي", "nights")})`
                    : ""}
                </label>
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Type Chambre", "نوع الغرفة", "Room Type")}
                  </label>
                  <input
                    type="text"
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    placeholder={tr("Double / Triple / Quad", "ثنائية / ثلاثية / رباعية", "Double / Triple / Quad")}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Nb. Ch.", "عدد الغرف", "Rooms")}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={roomCount}
                    onChange={(e) =>
                      setRoomCount(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-black text-center text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Pension / Formule", "نظام الإقامة / الإطعام", "Board / Meal Plan")}
                </label>
                <select
                  value={boardBasis}
                  onChange={(e) => setBoardBasis(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                >
                  <option value="Logement Seul (RO)">
                    {translateBoardBasis("Logement Seul (RO)", uiLang)}
                  </option>
                  <option value="Petit-Déjeuner (BB)">
                    {translateBoardBasis("Petit-Déjeuner (BB)", uiLang)}
                  </option>
                  <option value="Demi-Pension (HB)">
                    {translateBoardBasis("Demi-Pension (HB)", uiLang)}
                  </option>
                  <option value="Pension Complète (FB)">
                    {translateBoardBasis("Pension Complète (FB)", uiLang)}
                  </option>
                  <option value="All Inclusive (AI)">
                    {translateBoardBasis("All Inclusive (AI)", uiLang)}
                  </option>
                </select>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("N° Confirmation Hôtel / PNR", "رقم تأكيد الفندق / PNR", "Hotel Confirmation / PNR")}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={confirmationNo}
                  onChange={(e) => setConfirmationNo(e.target.value.toUpperCase())}
                  placeholder="Ex: CONF-849201"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-bold uppercase text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr("Infos Vol / Compagnie (Optionnel)", "معلومات الرحلة / الشركة (اختياري)", "Flight / Airline Info (Optional)")}
                </label>
                <input
                  type="text"
                  value={flightInfo}
                  onChange={(e) => setFlightInfo(e.target.value)}
                  placeholder={tr(
                    "Ex: Air Algérie AH3018 • Alger → Istanbul",
                    "مثال: الخطوط الجزائرية AH3018 • الجزائر ← إسطنبول",
                    "e.g. Air Algérie AH3018 • Algiers → Istanbul"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* BLOC SPÉCIFIQUE CONTRAT */}
            {docKind === "CONTRAT" && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      {tr("Montant Total (DA)", "المبلغ الإجمالي (دج)", "Total Amount (DA)")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={totalAmount}
                      onChange={(e) =>
                        setTotalAmount(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      {tr("Acompte Versé (DA)", "التسبيق المدفوع (دج)", "Deposit Paid (DA)")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={paidAmount}
                      onChange={(e) =>
                        setPaidAmount(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm font-black text-emerald-700 dark:text-emerald-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex flex-col justify-center">
                    <span className="text-[10px] font-black uppercase text-slate-500">
                      {tr("Reste à payer", "المبلغ المتبقي", "Balance due")}
                    </span>
                    <span
                      className={`text-base font-black ${
                        remainingAmount > 0 ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {fmtDA(remainingAmount, uiLang)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Prestations Incluses", "الخدمات المشمولة", "Included Services")}
                  </label>
                  <textarea
                    rows={4}
                    dir={pdfLang === "ar" ? "rtl" : "ltr"}
                    value={includedServices}
                    onChange={(e) => setIncludedServices(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium leading-relaxed outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr(
                      "Conditions Générales & Politique d'Annulation",
                      "الشروط العامة وسياسة الإلغاء",
                      "General Terms & Cancellation Policy"
                    )}
                  </label>
                  <textarea
                    rows={5}
                    dir={pdfLang === "ar" ? "rtl" : "ltr"}
                    value={contractTerms}
                    onChange={(e) => setContractTerms(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium leading-relaxed outline-none focus:border-amber-400"
                  />
                </div>
              </div>
            )}

            {docKind !== "CONTRAT" && (
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  {tr(
                    "Remarques / Demandes Spéciales (Optionnel)",
                    "ملاحظات / طلبات خاصة (اختياري)",
                    "Remarks / Special Requests (Optional)"
                  )}
                </label>
                <textarea
                  rows={2}
                  dir={pdfLang === "ar" ? "rtl" : "ltr"}
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder={tr(
                    "Ex: Transfert privé inclus, chambre non-fumeur, arrivée tardive...",
                    "مثال: نقل خاص مشمول، غرفة لغير المدخنين، وصول متأخر...",
                    "e.g. Private transfer included, non-smoking room, late check-in..."
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium outline-none focus:border-sky-500"
                />
              </div>
            )}
          </div>
        </div>

        {/* COLONNE DROITE : APERÇU QR CODE EN DIRECT + ARCHIVES */}
        <div className="lg:col-span-4 space-y-6">
          {/* CARTE APERÇU DOCUMENT & SCEAU QR */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <QrCode className="w-5 h-5 text-sky-500" />{" "}
                {tr("Sceau d'Authenticité QR", "ختم الأصالة QR", "QR Authenticity Seal")}
              </h3>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-black inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {pdfLang.toUpperCase()} • A4
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-4">
              <img
                src={qrCodeUrl}
                alt={tr("QR Vérification", "رمز التحقق QR", "Verification QR")}
                className="w-24 h-24 rounded-xl border border-slate-200 bg-white p-1.5 flex-shrink-0"
              />
              <div className="min-w-0 space-y-1 text-xs">
                <p
                  dir="ltr"
                  className="font-mono font-black text-sky-600 dark:text-sky-400"
                >
                  {reference}
                </p>
                <p className="font-black text-slate-900 dark:text-white truncate">
                  {clientName || tr("Nom du client...", "اسم الزبون...", "Client name...")}
                </p>
                <p className="font-bold text-slate-500 truncate">
                  {hotelName ||
                    destination ||
                    tr("Hôtel / Destination", "الفندق / الوجهة", "Hotel / Destination")}
                </p>
                <p className="text-[11px] font-bold text-slate-400" dir="ltr">
                  {checkIn
                    ? `${fmtDate(checkIn)} → ${fmtDate(checkOut)}`
                    : tr("Dates à renseigner", "حدد التواريخ", "Set dates")}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handlePrintPdf}
                className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>
                  {tr("Générer / Imprimer PDF A4", "إنشاء / طباعة PDF A4", "Generate / Print A4 PDF")}
                </span>
              </button>

              {whatsappUrl && (
                <button
                  type="button"
                  disabled={sendingWaPdf}
                  onClick={handleSendWhatsAppWithPdf}
                  className="w-full py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 disabled:opacity-70 text-emerald-700 dark:text-emerald-300 font-black text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  {sendingWaPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MessageCircle className="w-4 h-4" />
                  )}
                  <span>
                    {sendingWaPdf
                      ? tr("Génération du PDF...", "جاري إنشاء PDF...", "Generating PDF...")
                      : tr(
                          "Envoyer le PDF + récapitulatif WhatsApp",
                          "إرسال ملف PDF + الملخص عبر واتساب",
                          "Send PDF + summary via WhatsApp"
                        )}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* ARCHIVES LOCALES */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-amber-500" />{" "}
              {tr("Documents Archivés", "الوثائق المؤرشفة", "Archived Documents")} (
              {savedDocs.length})
            </h3>

            {savedDocs.length === 0 ? (
              <p className="text-xs font-medium text-slate-400 text-center py-5">
                {tr(
                  "Clique sur « Sauvegarder » pour conserver un Voucher, une Attestation ou un Contrat.",
                  "اضغط على « حفظ » لأرشفة وصل فندقي أو شهادة حجز أو عقد سفر.",
                  "Click 'Save' to archive a Voucher, Certificate, or Contract."
                )}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pe-1">
                {savedDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadDoc(doc)}
                      className="text-start min-w-0 flex-1 group"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          dir="ltr"
                          className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                          {doc.reference}
                        </span>
                        <span className="text-[10px] font-black uppercase text-sky-600">
                          {docKindBadgeLabel(doc.docKind)}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          • {(doc.pdfLang || "fr").toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs font-black text-slate-800 dark:text-white truncate mt-1 group-hover:text-sky-600">
                        {doc.clientName}
                      </p>
                      <p className="text-[11px] font-bold text-slate-400 truncate">
                        {doc.hotelName ||
                          doc.destination ||
                          tr("Sans détail", "بدون تفاصيل", "No details")}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(doc.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}