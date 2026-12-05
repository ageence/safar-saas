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
} from "lucide-react";
import { INVENTRA_BRAND } from "@/lib/brand";

type DocKind = "VOUCHER" | "ATTESTATION" | "CONTRAT";
type PdfLang = "fr" | "en";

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

const DEFAULT_INCLUDED =
  "• Billet d'avion Aller / Retour\n• Hébergement hôtelier selon la formule choisie\n• Transferts aéroport ↔ hôtel\n• Assistance de l'agence durant tout le séjour";

const DEFAULT_TERMS =
  "1. La réservation est définitivement confirmée après versement de l'acompte convenu.\n2. Le solde doit être réglé au plus tard 10 jours avant la date de départ.\n3. Le passeport du voyageur doit être valide au minimum 6 mois après la date de retour.\n4. En cas d'annulation par le client, les frais déjà engagés (billets, visas, hôtels non remboursables) restent à la charge du client.\n5. L'agence s'engage à fournir l'ensemble des prestations décrites ci-dessus.";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtDA(amount: number): string {
  return `${new Intl.NumberFormat("fr-DZ").format(Math.round(amount || 0))} DA`;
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
  const [includedServices, setIncludedServices] = useState(DEFAULT_INCLUDED);
  const [contractTerms, setContractTerms] = useState(DEFAULT_TERMS);
  const [specialNotes, setSpecialNotes] = useState("");

  // Historique sauvegardé
  const [savedDocs, setSavedDocs] = useState<SavedDocRecord[]>([]);
  const [saveToast, setSaveToast] = useState(false);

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
      { id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, fullName: "", passport: "" },
    ]);
  };

  const updateCompanion = (id: string, field: "fullName" | "passport", value: string) => {
    setCompanions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const removeCompanion = (id: string) => {
    setCompanions((prev) => prev.filter((c) => c.id !== id));
  };

  const nights = useMemo(() => calcNights(checkIn, checkOut), [checkIn, checkOut]);
  const remainingAmount = Math.max(0, (Number(totalAmount) || 0) - (Number(paidAmount) || 0));
  const totalTravelers = 1 + companions.filter((c) => c.fullName.trim()).length;

  // QR Code de vérification authentique (scannable hors-ligne)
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
        ? `TOTAL: ${fmtDA(totalAmount)} | PAYE: ${fmtDA(paidAmount)}`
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
      clientName: clientName.trim() || "Client",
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
    setPdfLang(doc.pdfLang);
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
    setIncludedServices(doc.includedServices || DEFAULT_INCLUDED);
    setContractTerms(doc.contractTerms || DEFAULT_TERMS);
    setSpecialNotes(doc.specialNotes || "");
  };

  const handleDeleteSaved = (id: string) => {
    persistDocs(savedDocs.filter((d) => d.id !== id));
  };

  // Envoi récapitulatif WhatsApp au client
  const whatsappUrl = useMemo(() => {
    const waPhone = toWhatsAppPhone(clientPhone);
    if (!waPhone) return null;
    const titleDoc =
      docKind === "VOUCHER"
        ? "Votre Bon d'Échange Hôtel (Voucher)"
        : docKind === "ATTESTATION"
        ? "Votre Attestation de Réservation"
        : "Votre Contrat de Voyage";

    const lines = [
      `Bonjour ${clientName || ""},`,
      `${titleDoc} est prêt auprès de *${agency.name}*.`,
      `• Référence : *${reference}*`,
      destination ? `• Destination : ${destination}` : "",
      hotelName ? `• Hôtel : ${hotelName}` : "",
      checkIn ? `• Dates : du ${fmtDate(checkIn)} au ${fmtDate(checkOut)}` : "",
      docKind === "CONTRAT" && totalAmount > 0
        ? `• Montant total : ${fmtDA(totalAmount)} (Versé : ${fmtDA(paidAmount)} / Reste : ${fmtDA(remainingAmount)})`
        : "",
      `Merci pour votre confiance !`,
    ].filter(Boolean);

    return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [
    clientPhone,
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

  // GÉNÉRATION PDF A4 ISOLÉE AVEC QR CODE DE VÉRIFICATION
  const handlePrintPdf = () => {
    const isEn = pdfLang === "en";
    const todayStr = new Date().toLocaleDateString(isEn ? "en-GB" : "fr-FR");

    const titleMap: Record<DocKind, string> = {
      VOUCHER: isEn ? "HOTEL VOUCHER / EXCHANGE ORDER" : "BON D'ÉCHANGE HÔTEL (VOUCHER)",
      ATTESTATION: isEn ? "BOOKING CONFIRMATION CERTIFICATE" : "ATTESTATION DE RÉSERVATION",
      CONTRAT: isEn ? "TRAVEL SERVICE CONTRACT" : "CONTRAT DE VOYAGE & PRESTATIONS",
    };

    const accentColor =
      docKind === "VOUCHER"
        ? "#0284c7"
        : docKind === "ATTESTATION"
        ? "#059669"
        : "#b45309";

    const travelersList = [
      {
        name: clientName || "—",
        passport: clientPassport || "—",
        role: isEn ? "Lead Traveler" : "Voyageur Principal",
      },
      ...companions
        .filter((c) => c.fullName.trim())
        .map((c) => ({
          name: c.fullName,
          passport: c.passport || "—",
          role: isEn ? "Accompanying Guest" : "Accompagnant",
        })),
    ];

    const travelersRowsHtml = travelersList
      .map(
        (tr, idx) => `
        <tr class="${idx % 2 === 1 ? "alt" : ""}">
          <td class="center bold" style="width:28px;">${idx + 1}</td>
          <td class="bold upper">${escapeHtml(tr.name)}</td>
          <td class="mono upper">${escapeHtml(tr.passport)}</td>
          <td>${escapeHtml(tr.role)}</td>
        </tr>
      `
      )
      .join("");

    let specificBodyHtml = "";

    if (docKind === "VOUCHER") {
      specificBodyHtml = `
        <div class="section-box">
          <div class="section-title">${isEn ? "ACCOMMODATION & STAY DETAILS" : "DÉTAILS DE L'HÉBERGEMENT"}</div>
          <div class="info-grid">
            <div><span class="lbl">${isEn ? "Hotel Name" : "Nom de l'Hôtel"} :</span><div class="val big">${escapeHtml(hotelName || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Confirmation / PNR" : "N° de Confirmation / PNR"} :</span><div class="val mono big">${escapeHtml(confirmationNo || reference)}</div></div>
            <div><span class="lbl">${isEn ? "Destination / City" : "Ville / Destination"} :</span><div class="val">${escapeHtml(destination || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Hotel Address" : "Adresse de l'Hôtel"} :</span><div class="val">${escapeHtml(hotelAddress || "—")}</div></div>
          </div>
          <div class="dates-bar">
            <div><span class="lbl">CHECK-IN</span><div class="val big">${escapeHtml(fmtDate(checkIn))}</div></div>
            <div><span class="lbl">CHECK-OUT</span><div class="val big">${escapeHtml(fmtDate(checkOut))}</div></div>
            <div><span class="lbl">${isEn ? "NIGHTS" : "NUITÉES"}</span><div class="val big">${nights > 0 ? `${nights}` : "—"}</div></div>
            <div><span class="lbl">${isEn ? "ROOMS / PAX" : "CHAMBRES / PAX"}</span><div class="val big">${roomCount} / ${totalTravelers}</div></div>
          </div>
          <div class="info-grid" style="margin-top:10px;">
            <div><span class="lbl">${isEn ? "Room Type" : "Type de Chambre"} :</span><div class="val">${escapeHtml(roomType || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Board / Meal Plan" : "Formule / Pension"} :</span><div class="val">${escapeHtml(boardBasis || "—")}</div></div>
          </div>
          ${
            flightInfo
              ? `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1;"><span class="lbl">${isEn ? "Flight / Transfer Info" : "Infos Vol / Transfert"} :</span> <strong style="margin-left:4px;">${escapeHtml(flightInfo)}</strong></div>`
              : ""
          }
        </div>

        <div class="section-box">
          <div class="section-title">${isEn ? "GUEST LIST" : "LISTE DES OCCUPANTS / VOYAGEURS"}</div>
          <table>
            <thead>
              <tr>
                <th class="center">N°</th>
                <th>${isEn ? "Full Name" : "Nom & Prénom"}</th>
                <th>${isEn ? "Passport No." : "N° Passeport"}</th>
                <th>${isEn ? "Status" : "Statut"}</th>
              </tr>
            </thead>
            <tbody>${travelersRowsHtml}</tbody>
          </table>
        </div>

        ${
          specialNotes
            ? `<div class="note-box"><strong>${isEn ? "Special Remarks" : "Remarques Spéciales"} :</strong><br/>${escapeHtml(specialNotes).replace(/\n/g, "<br/>")}</div>`
            : ""
        }

        <div class="notice">
          ${
            isEn
              ? "Please present this voucher upon check-in at the hotel reception. Accommodation services listed above are pre-booked through the issuing travel agency."
              : "Veuillez présenter ce bon d'échange à la réception de l'hôtel lors de votre arrivée (check-in). Les prestations mentionnées ci-dessus sont réservées par l'agence émettrice."
          }
        </div>
      `;
    } else if (docKind === "ATTESTATION") {
      specificBodyHtml = `
        <div class="cert-intro">
          ${
            isEn
              ? `We, <strong>${escapeHtml(agency.name)}</strong>, licensed travel agency, hereby certify that the traveler(s) listed below hold a confirmed travel & accommodation reservation with our agency for the itinerary detailed below.`
              : `Nous soussignés, l'agence de tourisme et de voyages <strong>${escapeHtml(agency.name)}</strong>, attestons par la présente que le(s) voyageur(s) ci-dessous bénéficie(nt) d'une réservation confirmée au sein de notre agence selon les informations détaillées ci-après :`
          }
        </div>

        <div class="section-box">
          <div class="section-title">${isEn ? "TRAVELER INFORMATION" : "IDENTITÉ DU BÉNÉFICIAIRE"}</div>
          <div class="info-grid">
            <div><span class="lbl">${isEn ? "Full Name" : "Nom & Prénom"} :</span><div class="val big upper">${escapeHtml(clientName || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Passport Number" : "N° de Passeport"} :</span><div class="val mono big upper">${escapeHtml(clientPassport || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Nationality" : "Nationalité"} :</span><div class="val">${escapeHtml(clientNationality || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Date of Birth" : "Date de Naissance"} :</span><div class="val">${escapeHtml(fmtDate(clientBirthDate))}</div></div>
          </div>
          ${
            companions.filter((c) => c.fullName.trim()).length > 0
              ? `<div style="margin-top:10px;"><div class="lbl" style="margin-bottom:4px;">${isEn ? "Accompanying Travelers" : "Voyageurs accompagnants"} :</div><table><thead><tr><th class="center">N°</th><th>${isEn ? "Full Name" : "Nom & Prénom"}</th><th>${isEn ? "Passport" : "Passeport"}</th><th>${isEn ? "Role" : "Statut"}</th></tr></thead><tbody>${travelersRowsHtml}</tbody></table></div>`
              : ""
          }
        </div>

        <div class="section-box">
          <div class="section-title">${isEn ? "RESERVATION SUMMARY" : "DÉTAILS DE LA RÉSERVATION"}</div>
          <div class="info-grid">
            <div><span class="lbl">${isEn ? "Program / Purpose" : "Programme / Objet"} :</span><div class="val">${escapeHtml(programTitle || (isEn ? "Tourist Stay" : "Séjour Touristique"))}</div></div>
            <div><span class="lbl">${isEn ? "Destination" : "Destination"} :</span><div class="val">${escapeHtml(destination || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Departure / Check-in" : "Date d'Arrivée / Départ"} :</span><div class="val">${escapeHtml(fmtDate(checkIn))}</div></div>
            <div><span class="lbl">${isEn ? "Return / Check-out" : "Date de Retour"} :</span><div class="val">${escapeHtml(fmtDate(checkOut))}${nights > 0 ? ` (${nights} ${isEn ? "nights" : "nuits"})` : ""}</div></div>
            <div><span class="lbl">${isEn ? "Confirmed Hotel" : "Hôtel / Hébergement"} :</span><div class="val">${escapeHtml(hotelName || "—")}${hotelAddress ? ` — ${escapeHtml(hotelAddress)}` : ""}</div></div>
            <div><span class="lbl">${isEn ? "Flight / Booking Ref" : "Vol / Référence"} :</span><div class="val mono">${escapeHtml(flightInfo || confirmationNo || reference)}</div></div>
          </div>
        </div>

        ${
          specialNotes
            ? `<div class="note-box"><strong>${isEn ? "Additional Notes" : "Observations"} :</strong><br/>${escapeHtml(specialNotes).replace(/\n/g, "<br/>")}</div>`
            : ""
        }

        <div class="notice">
          ${
            isEn
              ? "This certificate is issued at the request of the concerned party to serve and be valid where required (visa application, embassy, or employer)."
              : "La présente attestation est délivrée à la demande de l'intéressé(e) pour servir et valoir ce que de droit (dossier consulaire, demande de visa ou justificatif administratif)."
          }
        </div>
      `;
    } else {
      specificBodyHtml = `
        <div class="section-box">
          <div class="section-title">${isEn ? "CONTRACTING PARTIES & TRAVELERS" : "IDENTIFICATION DU CLIENT & VOYAGEURS"}</div>
          <div class="info-grid">
            <div><span class="lbl">${isEn ? "Client Full Name" : "Client Contractant"} :</span><div class="val big upper">${escapeHtml(clientName || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Phone" : "Téléphone"} :</span><div class="val">${escapeHtml(clientPhone || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Passport No." : "N° Passeport"} :</span><div class="val mono upper">${escapeHtml(clientPassport || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Travelers Count" : "Nombre de Voyageurs"} :</span><div class="val">${totalTravelers} PAX</div></div>
          </div>
          ${
            companions.filter((c) => c.fullName.trim()).length > 0
              ? `<div style="margin-top:8px;"><table><thead><tr><th class="center">N°</th><th>${isEn ? "Full Name" : "Nom & Prénom"}</th><th>${isEn ? "Passport" : "Passeport"}</th><th>${isEn ? "Role" : "Statut"}</th></tr></thead><tbody>${travelersRowsHtml}</tbody></table></div>`
              : ""
          }
        </div>

        <div class="section-box">
          <div class="section-title">${isEn ? "TRIP & FINANCIAL TERMS" : "PROGRAMME & CONDITIONS FINANCIÈRES"}</div>
          <div class="info-grid">
            <div><span class="lbl">${isEn ? "Program" : "Programme / Séjour"} :</span><div class="val">${escapeHtml(programTitle || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Destination" : "Destination"} :</span><div class="val">${escapeHtml(destination || "—")}</div></div>
            <div><span class="lbl">${isEn ? "Dates" : "Dates du Séjour"} :</span><div class="val">${escapeHtml(fmtDate(checkIn))} → ${escapeHtml(fmtDate(checkOut))}</div></div>
            <div><span class="lbl">${isEn ? "Hotel / Room" : "Hôtel / Chambre"} :</span><div class="val">${escapeHtml(hotelName || "—")} (${escapeHtml(roomType || "—")} • ${escapeHtml(boardBasis || "—")})</div></div>
          </div>

          <div class="finance-strip">
            <div><span class="lbl">${isEn ? "TOTAL PRICE" : "MONTANT TOTAL"}</span><div class="val big">${escapeHtml(fmtDA(totalAmount))}</div></div>
            <div><span class="lbl">${isEn ? "DEPOSIT PAID" : "ACOMPTE VERSÉ"}</span><div class="val big" style="color:#047857;">${escapeHtml(fmtDA(paidAmount))}</div></div>
            <div><span class="lbl">${isEn ? "BALANCE DUE" : "RESTE À PAYER"}</span><div class="val big" style="color:${remainingAmount > 0 ? "#be123c" : "#047857"};">${escapeHtml(fmtDA(remainingAmount))}</div></div>
          </div>
        </div>

        ${
          includedServices
            ? `<div class="section-box"><div class="section-title">${isEn ? "INCLUDED SERVICES" : "PRESTATIONS INCLUSES"}</div><div style="white-space:pre-line; font-size:10.5px;">${escapeHtml(includedServices)}</div></div>`
            : ""
        }

        ${
          contractTerms
            ? `<div class="section-box"><div class="section-title">${isEn ? "GENERAL TERMS & CANCELLATION POLICY" : "CONDITIONS GÉNÉRALES & ANNULATION"}</div><div style="white-space:pre-line; font-size:9.8px; color:#334155;">${escapeHtml(contractTerms)}</div></div>`
            : ""
        }
      `;
    }

    const html = `<!DOCTYPE html>
<html lang="${pdfLang}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(reference)} — ${escapeHtml(agency.name)}</title>
  <style>
    @page { size: A4; margin: 11mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; font-size: 11px; line-height: 1.45; }
    .top-banner { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; border-bottom: 3px solid ${accentColor}; padding-bottom: 12px; margin-bottom: 14px; }
    .agency-name { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
    .muted { color: #64748b; margin: 2px 0 0 0; font-size: 10.5px; }
    .doc-title { margin: 0; font-size: 14px; font-weight: 900; text-transform: uppercase; color: ${accentColor}; }
    .ref-pill { display: inline-block; margin-top: 4px; padding: 3px 8px; border-radius: 5px; background: #f1f5f9; border: 1px solid #cbd5e1; font-family: "Courier New", monospace; font-weight: 800; font-size: 11px; }
    .qr-wrap { display: flex; align-items: center; gap: 10px; text-align: right; }
    .qr-img { width: 78px; height: 78px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 3px; background: #fff; }
    .section-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid; }
    .section-title { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.06em; color: ${accentColor}; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 8px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
    .lbl { font-size: 9.2px; font-weight: 800; text-transform: uppercase; color: #64748b; display: block; }
    .val { font-weight: 700; color: #0f172a; margin-top: 2px; }
    .val.big { font-size: 13px; font-weight: 900; }
    .mono { font-family: "Courier New", monospace; }
    .upper { text-transform: uppercase; }
    .bold { font-weight: 700; }
    .center { text-align: center; }
    .dates-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin-top: 10px; text-align: center; }
    .finance-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin-top: 10px; text-align: center; }
    table { width: 100%; border-collapse: collapse; margin-top: 4px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; font-size: 10.5px; }
    th { background: #f1f5f9; font-weight: 800; font-size: 9.5px; text-transform: uppercase; }
    tr.alt { background: #f8fafc; }
    .cert-intro { background: #f8fafc; border-left: 4px solid ${accentColor}; padding: 10px 12px; margin-bottom: 12px; font-size: 11px; }
    .note-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 10px; margin-bottom: 12px; font-size: 10.5px; }
    .notice { font-size: 10px; color: #475569; font-style: italic; margin-top: 8px; }
    .signatures { display: flex; justify-content: space-between; margin-top: 26px; page-break-inside: avoid; break-inside: avoid; }
    .sig-box { width: 44%; text-align: center; }
    .sig-line { margin-top: 48px; border-top: 1px solid #94a3b8; padding-top: 4px; font-size: 9.5px; color: #64748b; }
    .inventra-footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 9px; color: #64748b; }
  </style>
</head>
<body>
  <div class="top-banner">
    <div>
      <h1 class="agency-name">${escapeHtml(agency.name)}</h1>
      ${agency.address ? `<p class="muted">${escapeHtml(agency.address)}</p>` : ""}
      ${agency.phone ? `<p class="muted">${isEn ? "Tel" : "Tél"} : ${escapeHtml(agency.phone)}</p>` : ""}
      <p class="muted">${isEn ? "Issued on" : "Édité le"} ${escapeHtml(todayStr)}</p>
    </div>
    <div class="qr-wrap">
      <div>
        <h2 class="doc-title">${escapeHtml(titleMap[docKind])}</h2>
        <div class="ref-pill">${escapeHtml(reference)}</div>
        <div class="muted" style="font-size:9px; margin-top:4px;">${isEn ? "Scan QR to verify" : "QR Code d'authenticité"}</div>
      </div>
      <img class="qr-img" src="${escapeHtml(qrCodeUrl)}" alt="QR Verification" />
    </div>
  </div>

  ${specificBodyHtml}

  <div class="signatures">
    <div class="sig-box">
      <div class="bold">${isEn ? "Agency Stamp & Signature" : "Cachet & Signature de l'Agence"}</div>
      <div class="sig-line">${escapeHtml(agency.name)}</div>
    </div>
    ${
      docKind === "CONTRAT"
        ? `<div class="sig-box">
            <div class="bold">${isEn ? "Client Signature (Read & Approved)" : "Signature du Client (Lu et approuvé)"}</div>
            <div class="sig-line">${escapeHtml(clientName || (isEn ? "Client" : "Client"))}</div>
          </div>`
        : `<div class="sig-box">
            <div class="bold">${isEn ? "Verification Code" : "Sceau Numérique"}</div>
            <div class="sig-line">${escapeHtml(reference)} — ${escapeHtml(todayStr)}</div>
          </div>`
    }
  </div>

  <div class="inventra-footer">
    Édité via <strong>${escapeHtml(INVENTRA_BRAND.fullName)}</strong> • ${escapeHtml(INVENTRA_BRAND.phoneDisplay)} • ${escapeHtml(INVENTRA_BRAND.email)} • IG/TikTok : @${escapeHtml(INVENTRA_BRAND.instagramLabel)}
  </div>
</body>
</html>`;

    printHtmlDocumentWithImages(html);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20 font-sans">
      {/* HEADER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 rounded-[2.5rem] p-7 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 flex-shrink-0">
            <FileCheck className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sky-400 text-xs font-black uppercase tracking-widest mb-1">
              Documents Officiels • QR Vérifié
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Vouchers Hôtel, Attestations &amp; Contrats PDF
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              Génère en 2 secondes des documents officiels prêts à imprimer ou envoyer sur WhatsApp, avec QR Code d&apos;authenticité.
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
            <span>{saveToast ? "Archivé !" : "Sauvegarder"}</span>
          </button>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Client</span>
            </a>
          )}

          <button
            type="button"
            onClick={handlePrintPdf}
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer / PDF A4</span>
          </button>
        </div>
      </div>

      {/* SÉLECTEUR DE TYPE DE DOCUMENT + LANGUE DU PDF */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
          {(
            [
              {
                id: "VOUCHER",
                title: "Bon d'Échange (Voucher)",
                sub: "Hôtel, chambre & pension",
                icon: Building2,
                activeCls: "bg-sky-50 border-sky-500 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300",
              },
              {
                id: "ATTESTATION",
                title: "Attestation Réservation",
                sub: "Visa, Consulat & Employeur",
                icon: Award,
                activeCls: "bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300",
              },
              {
                id: "CONTRAT",
                title: "Contrat de Voyage / Omra",
                sub: "Prix, clauses & signatures",
                icon: ScrollText,
                activeCls: "bg-amber-50 border-amber-500 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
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
                className={`p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                  active
                    ? item.activeCls
                    : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-black text-xs sm:text-sm truncate">{item.title}</p>
                  <p className="text-[11px] font-medium opacity-75 truncate">{item.sub}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-500">
            <Globe className="w-4 h-4 text-sky-500" />
            <span>Langue PDF :</span>
          </div>
          <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-black">
            <button
              type="button"
              onClick={() => setPdfLang("fr")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                pdfLang === "fr"
                  ? "bg-white dark:bg-slate-800 text-sky-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Français
            </button>
            <button
              type="button"
              onClick={() => setPdfLang("en")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                pdfLang === "en"
                  ? "bg-white dark:bg-slate-800 text-sky-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              English
            </button>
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
              <Sparkles className="w-5 h-5 text-amber-500" /> Pré-remplissage Rapide depuis Safar
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Client existant
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                  className="w-full mt-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-sky-500"
                >
                  <option value="">Choisir un client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.lastName} {c.firstName} ({c.phone || "Sans tél"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Voyage ou Programme Omra
                </label>
                <select
                  value={selectedProgramId}
                  onChange={(e) => handleSelectProgram(e.target.value)}
                  className="w-full mt-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-sky-500"
                >
                  <option value="">Choisir un séjour / Omra (optionnel)...</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.kind}] {p.title} {p.price > 0 ? `— ${fmtDA(p.price)}` : ""}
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
                <User className="w-5 h-5 text-sky-500" /> Voyageur Principal &amp; Accompagnants
              </h2>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-400">
                  {reference}
                </span>
                <button
                  type="button"
                  onClick={() => setReference(generateReference(docKind))}
                  title="Générer une nouvelle référence"
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-sky-600"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Nom &amp; Prénom *
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ex: BENALI Mohamed"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Téléphone (pour WhatsApp)
                </label>
                <input
                  type="text"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="0550..."
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  N° de Passeport
                </label>
                <input
                  type="text"
                  value={clientPassport}
                  onChange={(e) => setClientPassport(e.target.value.toUpperCase())}
                  placeholder="Ex: 194520148"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-bold uppercase text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Nationalité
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
                    Date naissance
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
                  Accompagnants / Famille ({companions.length})
                </span>
                <button
                  type="button"
                  onClick={addCompanion}
                  className="text-xs font-black text-sky-600 hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un voyageur
                </button>
              </div>

              {companions.map((cp) => (
                <div key={cp.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Nom & Prénom de l'accompagnant"
                    value={cp.fullName}
                    onChange={(e) => updateCompanion(cp.id, "fullName", e.target.value)}
                    className="col-span-6 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                  />
                  <input
                    type="text"
                    placeholder="N° Passeport"
                    value={cp.passport}
                    onChange={(e) =>
                      updateCompanion(cp.id, "passport", e.target.value.toUpperCase())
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
              <Calendar className="w-5 h-5 text-emerald-500" /> Détails Hôtel, Séjour &amp; Vol
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Intitulé Programme / Séjour
                </label>
                <input
                  type="text"
                  value={programTitle}
                  onChange={(e) => setProgramTitle(e.target.value)}
                  placeholder="Ex: Séjour Istanbul 8 Jours / Omra Ramadan"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Destination (Ville / Pays)
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Ex: Istanbul, Turquie / Makkah"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Nom de l&apos;Hôtel
                </label>
                <input
                  type="text"
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  placeholder="Ex: Swissotel Al Maqam / Pullman Istanbul"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Adresse de l&apos;Hôtel / Quartier
                </label>
                <input
                  type="text"
                  value={hotelAddress}
                  onChange={(e) => setHotelAddress(e.target.value)}
                  placeholder="Ex: Ibrahim Al Khalil St, Makkah / Taksim"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Check-in / Départ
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
                  Check-out / Retour {nights > 0 ? `(${nights} nuits)` : ""}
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
                    Type Chambre
                  </label>
                  <input
                    type="text"
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    placeholder="Double / Triple / Quad"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Nb. Ch.
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={roomCount}
                    onChange={(e) => setRoomCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-black text-center text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Pension / Formule
                </label>
                <select
                  value={boardBasis}
                  onChange={(e) => setBoardBasis(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-sky-500"
                >
                  <option value="Logement Seul (RO)">Logement Seul (RO)</option>
                  <option value="Petit-Déjeuner (BB)">Petit-Déjeuner (BB)</option>
                  <option value="Demi-Pension (HB)">Demi-Pension (HB)</option>
                  <option value="Pension Complète (FB)">Pension Complète (FB)</option>
                  <option value="All Inclusive (AI)">All Inclusive (AI)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  N° Confirmation Hôtel / PNR
                </label>
                <input
                  type="text"
                  value={confirmationNo}
                  onChange={(e) => setConfirmationNo(e.target.value.toUpperCase())}
                  placeholder="Ex: CONF-849201"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-bold uppercase text-slate-900 dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Infos Vol / Compagnie (Optionnel)
                </label>
                <input
                  type="text"
                  value={flightInfo}
                  onChange={(e) => setFlightInfo(e.target.value)}
                  placeholder="Ex: Air Algérie AH3018 • Alger → Istanbul"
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
                      Montant Total (DA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={totalAmount}
                      onChange={(e) => setTotalAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Acompte Versé (DA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full mt-1 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm font-black text-emerald-700 dark:text-emerald-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex flex-col justify-center">
                    <span className="text-[10px] font-black uppercase text-slate-500">
                      Reste à payer
                    </span>
                    <span
                      className={`text-base font-black ${
                        remainingAmount > 0 ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {fmtDA(remainingAmount)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Prestations Incluses
                  </label>
                  <textarea
                    rows={4}
                    value={includedServices}
                    onChange={(e) => setIncludedServices(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium leading-relaxed outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Conditions Générales &amp; Politique d&apos;Annulation
                  </label>
                  <textarea
                    rows={5}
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
                  Remarques / Demandes Spéciales (Optionnel)
                </label>
                <textarea
                  rows={2}
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder="Ex: Transfert privé inclus, chambre non-fumeur, arrivée tardive..."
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
                <QrCode className="w-5 h-5 text-sky-500" /> Sceau d&apos;Authenticité QR
              </h3>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-black inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Prêt A4
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-4">
              <img
                src={qrCodeUrl}
                alt="QR Vérification"
                className="w-24 h-24 rounded-xl border border-slate-200 bg-white p-1.5 flex-shrink-0"
              />
              <div className="min-w-0 space-y-1 text-xs">
                <p className="font-mono font-black text-sky-600 dark:text-sky-400">
                  {reference}
                </p>
                <p className="font-black text-slate-900 dark:text-white truncate">
                  {clientName || "Nom du client..."}
                </p>
                <p className="font-bold text-slate-500 truncate">
                  {hotelName || destination || "Hôtel / Destination"}
                </p>
                <p className="text-[11px] font-bold text-slate-400">
                  {checkIn ? `${fmtDate(checkIn)} → ${fmtDate(checkOut)}` : "Dates à renseigner"}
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
                <span>Générer / Imprimer PDF A4</span>
              </button>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 font-black text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Envoyer le récapitulatif WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {/* ARCHIVES LOCALES */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-amber-500" /> Documents Archivés ({savedDocs.length})
            </h3>

            {savedDocs.length === 0 ? (
              <p className="text-xs font-medium text-slate-400 text-center py-5">
                Clique sur « Sauvegarder » pour conserver un Voucher, une Attestation ou un Contrat.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {savedDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadDoc(doc)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                          {doc.reference}
                        </span>
                        <span className="text-[10px] font-black uppercase text-sky-600">
                          {doc.docKind}
                        </span>
                      </div>
                      <p className="text-xs font-black text-slate-800 dark:text-white truncate mt-1 group-hover:text-sky-600">
                        {doc.clientName}
                      </p>
                      <p className="text-[11px] font-bold text-slate-400 truncate">
                        {doc.hotelName || doc.destination || "Sans détail"}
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