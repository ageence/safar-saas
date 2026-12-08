"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { INVENTRA_BRAND } from "@/lib/brand";
import {
  Moon,
  Users,
  BedDouble,
  BusFront,
  ShieldCheck,
  UserPlus,
  Link as LinkIcon,
  X,
  Printer,
  Wallet,
  ArrowLeft,
  UserCheck,
  Trash2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Crown,
  QrCode,
  FileSpreadsheet,
  Plane,
  Download,
  Building2,
  Pencil,
} from "lucide-react";
import {
  addRoomToProgram,
  addBusToProgram,
  addPilgrimToProgram,
  deletePilgrimFromProgram,
  addGuideToProgram,
  setPrincipalGuide,
  deleteGuideFromProgram,
} from "@/app/actions/omra";
import {
  updatePilgrimFullAction,
  updateRoomAction,
  updateBusAction,
} from "../actions";
import {
  ScanPassportDialog,
  type ScannedClientInfo,
} from "@/app/dashboard/clients/scan-passport-dialog";

type PassportValidity = "OK" | "LESS_THAN_6M" | "EXPIRED" | "MISSING";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getPassportValidity(
  passportExpiry: string | null | undefined,
  departureDate: string
): { status: PassportValidity; expiryLabel: string; daysRemaining: number | null } {
  if (!passportExpiry) {
    return { status: "MISSING", expiryLabel: "", daysRemaining: null };
  }
  const exp = new Date(passportExpiry);
  const dep = new Date(departureDate);
  if (Number.isNaN(exp.getTime()) || Number.isNaN(dep.getTime())) {
    return { status: "MISSING", expiryLabel: "", daysRemaining: null };
  }

  const expiryLabel = exp.toLocaleDateString("fr-FR");
  const diffDays = Math.floor(
    (exp.getTime() - dep.getTime()) / (1000 * 60 * 60 * 24)
  );

  const sixMonthsAfterDeparture = new Date(dep);
  sixMonthsAfterDeparture.setMonth(sixMonthsAfterDeparture.getMonth() + 6);

  if (exp.getTime() <= dep.getTime()) {
    return { status: "EXPIRED", expiryLabel, daysRemaining: diffDays };
  }
  if (exp.getTime() < sixMonthsAfterDeparture.getTime()) {
    return { status: "LESS_THAN_6M", expiryLabel, daysRemaining: diffDays };
  }
  return { status: "OK", expiryLabel, daysRemaining: diffDays };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "").replace(/\r?\n/g, " ").trim();
  if (str.includes(";") || str.includes('"') || str.includes(",")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadExcelCsv(
  filename: string,
  headers: string[],
  rows: unknown[][]
) {
  const csvLines = [
    headers.map(escapeCsvCell).join(";"),
    ...rows.map((r) => r.map(escapeCsvCell).join(";")),
  ];
  const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildPilgrimQrUrl(
  bk: any,
  agency: { name: string; phone: string | null },
  programTitle: string,
  chiefGuide: { name: string; phone: string | null } | null
): string {
  const lines = [
    `PELERIN: ${bk.client.lastName?.toUpperCase() || ""} ${
      bk.client.firstName || ""
    }`.trim(),
    `PASSEPORT: ${bk.client.passport || "N/A"}`,
    `TEL: ${bk.client.phone || "N/A"}`,
    `PROGRAMME: ${programTitle}`,
    `HOTEL: ${
      bk.room
        ? `${bk.room.hotelName} (${bk.room.city}) - ${bk.room.type}${
            bk.room.roomNumber ? ` Ch.${bk.room.roomNumber}` : ""
          }`
        : "Non assigne"
    }`,
    `BUS: ${bk.bus ? bk.bus.name : "Non assigne"}`,
    chiefGuide
      ? `MOURAFIQ: ${chiefGuide.name}${
          chiefGuide.phone ? ` (${chiefGuide.phone})` : ""
        }`
      : "",
    `AGENCE: ${agency.name}${agency.phone ? ` - ${agency.phone}` : ""}`,
  ].filter(Boolean);

  return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=4&data=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

function printHtmlDocument(html: string, waitForImages = false) {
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
      setTimeout(() => {
        iframe.remove();
      }, 60000);
    }
  };

  if (waitForImages) {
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
        if (img.complete) {
          done();
        } else {
          img.onload = done;
          img.onerror = done;
        }
      });
      setTimeout(runPrint, 2500);
    }
  } else {
    setTimeout(runPrint, 150);
  }
}

export function OmraDetailClient({
  agency,
  program,
  clients,
}: {
  agency: { name: string; phone: string | null; address: string | null };
  program: any;
  clients: any[];
}) {
  const router = useRouter();
  const [modal, setModal] = useState<
    "pilgrim" | "room" | "bus" | "guide" | "badges" | "exports" | null
  >(null);
  const [editingBooking, setEditingBooking] = useState<any | null>(null);
  const [editingRoom, setEditingRoom] = useState<any | null>(null);
  const [editingBus, setEditingBus] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  const [onlyPassportAlerts, setOnlyPassportAlerts] = useState(false);
  const [badgeBusFilter, setBadgeBusFilter] = useState("ALL");

  // Form Guide (Mourafiq)
  const [guideName, setGuideName] = useState("");
  const [guidePhone, setGuidePhone] = useState("");
  const [guidePrincipal, setGuidePrincipal] = useState(false);

  // Form Pèlerin
  const [clientId, setClientId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [busId, setBusId] = useState("");
  const [mahramId, setMahramId] = useState("");
  const [relationType, setRelationType] = useState("Épouse");
  const [totalPrice, setTotalPrice] = useState(program.price || 0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [visaStatus, setVisaStatus] = useState("EN_ATTENTE");
  const [passportReady, setPassportReady] = useState(false);

  // Synchronisation Scanner Passeport OCR -> Inscrire un Pèlerin
  const [optimisticClients, setOptimisticClients] = useState<any[]>([]);
  const [pendingScan, setPendingScan] = useState<ScannedClientInfo | null>(
    null
  );

  const mergedClients = useMemo(() => {
    const existingIds = new Set(clients.map((c) => c.id));
    const extras = optimisticClients.filter(
      (c) => c.id && !existingIds.has(c.id)
    );
    return [...extras, ...clients];
  }, [clients, optimisticClients]);

  useEffect(() => {
    if (!pendingScan) return;
    const matched = mergedClients.find((c) => {
      if (pendingScan.id && c.id === pendingScan.id) return true;
      if (
        pendingScan.passport &&
        c.passport &&
        String(c.passport).toLowerCase() === pendingScan.passport.toLowerCase()
      ) {
        return true;
      }
      return (
        String(c.phone || "").trim() === pendingScan.phone &&
        String(c.lastName || "").toLowerCase() ===
          pendingScan.lastName.toLowerCase()
      );
    });

    if (matched) {
      setClientId(matched.id);
      setPassportReady(true);
      setModal("pilgrim");
      setPendingScan(null);
    }
  }, [mergedClients, pendingScan]);

  const handleScannedClientSaved = (saved: ScannedClientInfo) => {
    if (saved.id) {
      setOptimisticClients((prev) => [saved, ...prev]);
      setClientId(saved.id);
      setPassportReady(true);
      setModal("pilgrim");
    } else {
      setPendingScan(saved);
    }
  };

  // Form Chambre
  const [hotelName, setHotelName] = useState("");
  const [city, setCity] = useState("MAKKAH");
  const [roomType, setRoomType] = useState("QUADRUPLE");
  const [roomNumber, setRoomNumber] = useState("");

  // Form Bus
  const [busName, setBusName] = useState("");
  const [busCapacity, setBusCapacity] = useState(49);

  // Statistiques réelles
  const totalPilgrims = program.bookings.length;
  const totalBeds = program.rooms.reduce(
    (acc: number, r: any) => acc + r.capacity,
    0
  );
  const reservedBeds = program.bookings.filter((b: any) => b.room).length;
  const totalBusSeats = program.buses.reduce(
    (acc: number, b: any) => acc + b.capacity,
    0
  );
  const reservedBusSeats = program.bookings.filter((b: any) => b.bus).length;
  const totalCollected = program.bookings.reduce(
    (acc: number, b: any) => acc + (b.paidAmount || 0),
    0
  );
  const totalExpected = program.bookings.reduce(
    (acc: number, b: any) => acc + (b.totalPrice || 0),
    0
  );

  // Chef Mourafiq principal (ou premier guide) pour les badges
  const chiefGuide = useMemo(() => {
    if (!program.guides || program.guides.length === 0) return null;
    return program.guides.find((g: any) => g.isPrincipal) || program.guides[0];
  }, [program.guides]);

  // Analyse validité passeports (< 6 mois / expirés)
  const bookingsWithPassportCheck = useMemo(() => {
    return program.bookings.map((bk: any) => ({
      ...bk,
      passportCheck: getPassportValidity(
        bk.client?.passportExpiry,
        program.departureDate
      ),
    }));
  }, [program.bookings, program.departureDate]);

  const passportAlertBookings = useMemo(
    () =>
      bookingsWithPassportCheck.filter(
        (bk: any) =>
          bk.passportCheck.status === "EXPIRED" ||
          bk.passportCheck.status === "LESS_THAN_6M"
      ),
    [bookingsWithPassportCheck]
  );

  const visibleBookings = useMemo(() => {
    if (!onlyPassportAlerts) return bookingsWithPassportCheck;
    return passportAlertBookings;
  }, [bookingsWithPassportCheck, passportAlertBookings, onlyPassportAlerts]);

  const badgeBookings = useMemo(() => {
    if (badgeBusFilter === "ALL") return bookingsWithPassportCheck;
    if (badgeBusFilter === "NONE") {
      return bookingsWithPassportCheck.filter((bk: any) => !bk.bus);
    }
    return bookingsWithPassportCheck.filter(
      (bk: any) => bk.bus?.id === badgeBusFilter
    );
  }, [bookingsWithPassportCheck, badgeBusFilter]);

  // Groupement Rooming List par chambre + pèlerins non assignés
  const roomingGroups = useMemo(() => {
    const groups = program.rooms.map((room: any) => ({
      room,
      occupants: bookingsWithPassportCheck.filter(
        (bk: any) => bk.room?.id === room.id
      ),
    }));
    const unassigned = bookingsWithPassportCheck.filter((bk: any) => !bk.room);
    return { groups, unassigned };
  }, [program.rooms, bookingsWithPassportCheck]);

  // Vérif passeport du client sélectionné dans le modal d'ajout
  const selectedClientPassportCheck = useMemo(() => {
    if (!clientId) return null;
    const found = mergedClients.find((c) => c.id === clientId);
    if (!found) return null;
    return getPassportValidity(found.passportExpiry, program.departureDate);
  }, [clientId, mergedClients, program.departureDate]);

  // Impression A4 isolée (toujours blanc pur en mode clair et sombre)
  const triggerPrint = (mode: "manifest" | "badges" | "rooming" | "flight") => {
    const depStr = new Date(program.departureDate).toLocaleDateString("fr-FR");
    const retStr = new Date(program.returnDate).toLocaleDateString("fr-FR");
    const todayStr = new Date().toLocaleDateString("fr-FR");

    const baseStyles = `
      @page { size: A4 portrait; margin: 12mm; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      :root, html, body { color-scheme: light only !important; margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #000 !important; background: #fff !important; background-color: #fff !important; font-size: 11px; line-height: 1.4; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 14px; }
      .header h1 { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; }
      .header h2 { margin: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; }
      .muted { color: #555; margin: 2px 0 0 0; }
      .right { text-align: right; }
      .summary { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; margin-bottom: 14px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
      th, td { border: 1px solid #94a3b8; padding: 6px 7px; text-align: left; vertical-align: middle; }
      th { background: #e2e8f0; font-weight: 800; font-size: 10px; text-transform: uppercase; }
      tr.alt { background: #f8fafc; }
      .center { text-align: center; }
      .mono { font-family: "Courier New", monospace; }
      .bold { font-weight: 700; }
      .upper { text-transform: uppercase; }
      .warn { font-weight: 900; text-decoration: underline; }
      .room-box { border: 1px solid #94a3b8; border-radius: 6px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid; overflow: hidden; }
      .room-head { background: #e2e8f0; padding: 7px 10px; font-weight: 800; display: flex; justify-content: space-between; }
      .room-box table { margin-bottom: 0; }
      .room-box th, .room-box td { border-left: none; border-right: none; border-bottom: none; }
      .room-box td + td, .room-box th + th { border-left: 1px solid #cbd5e1; }
      .signatures { display: flex; justify-content: space-between; margin-top: 32px; padding-top: 8px; font-weight: 700; }
      .inventra-footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 9px; color: #64748b; }
      .badges-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .badge-card { border: 2px solid #000; border-radius: 10px; overflow: hidden; page-break-inside: avoid; break-inside: avoid; }
      .badge-top { background: #000; color: #fff; padding: 8px 10px; display: flex; justify-content: space-between; align-items: center; }
      .badge-pill { font-size: 9px; font-weight: 800; border: 1px solid #fff; padding: 2px 6px; border-radius: 4px; }
      .badge-body { padding: 10px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
      .badge-info p { margin: 2px 0; font-size: 10.5px; }
      .badge-name { font-size: 13px !important; font-weight: 900; text-transform: uppercase; margin-bottom: 4px !important; }
      .badge-qr { width: 88px; height: 88px; border: 1px solid #cbd5e1; padding: 3px; object-fit: contain; flex-shrink: 0; }
    `;

    const agencyHeaderHtml = (docTitle: string, subtitleExtra = "") => `
      <div class="header">
        <div>
          <h1>${escapeHtml(agency.name)}</h1>
          ${agency.address ? `<p class="muted">${escapeHtml(agency.address)}</p>` : ""}
          ${agency.phone ? `<p class="muted">Tél : ${escapeHtml(agency.phone)}</p>` : ""}
        </div>
        <div class="right">
          <h2>${escapeHtml(docTitle)}</h2>
          <p class="bold" style="margin:3px 0 0 0; font-size:12px;">${escapeHtml(program.title)}</p>
          <p class="muted">Du ${escapeHtml(depStr)} au ${escapeHtml(retStr)}${subtitleExtra}</p>
        </div>
      </div>
    `;

    const printFooterHtml = `
      <div class="inventra-footer">
        Édité via <strong>${escapeHtml(INVENTRA_BRAND.fullName)}</strong> • ${escapeHtml(INVENTRA_BRAND.phoneDisplay)} • ${escapeHtml(INVENTRA_BRAND.email)} • IG/TikTok : @${escapeHtml(INVENTRA_BRAND.instagramLabel)}
      </div>
    `;

    let bodyHtml = "";

    if (mode === "manifest") {
      const guidesHtml =
        program.guides.length === 0
          ? `<p class="muted">Aucun guide assigné</p>`
          : `<ul style="margin:4px 0 0 14px; padding:0;">${program.guides
              .map(
                (g: any) =>
                  `<li><strong>${escapeHtml(g.name)}</strong> ${
                    g.isPrincipal ? "(CHEF PRINCIPAL)" : ""
                  } ${g.phone ? `— ${escapeHtml(g.phone)}` : ""}</li>`
              )
              .join("")}</ul>`;

      const rowsHtml = program.bookings
        .map((bk: any, idx: number) => {
          const reste = Math.max(0, (bk.totalPrice || 0) - (bk.paidAmount || 0));
          const roomLabel = bk.room
            ? `${bk.room.hotelName} (${bk.room.type}${
                bk.room.roomNumber ? ` - Ch.${bk.room.roomNumber}` : ""
              })`
            : "—";
          const mahramLabel = bk.mahram
            ? `${bk.mahram.firstName} ${bk.mahram.lastName} (${bk.relationType})`
            : "—";
          return `
            <tr class="${idx % 2 === 1 ? "alt" : ""}">
              <td class="center bold">${idx + 1}</td>
              <td class="bold">${escapeHtml(bk.client.lastName)} ${escapeHtml(bk.client.firstName)}</td>
              <td>${escapeHtml(bk.client.phone || "—")}</td>
              <td class="mono">${escapeHtml(bk.client.passport || "—")}</td>
              <td>${escapeHtml(roomLabel)}</td>
              <td>${escapeHtml(bk.bus ? bk.bus.name : "—")}</td>
              <td>${escapeHtml(mahramLabel)}</td>
              <td>${escapeHtml(bk.visaStatus || "—")}</td>
              <td class="right bold">${
                reste > 0
                  ? `${new Intl.NumberFormat("fr-DZ").format(reste)}`
                  : "Soldé"
              }</td>
            </tr>
          `;
        })
        .join("");

      bodyHtml = `
        ${agencyHeaderHtml("Manifeste Officiel des Pèlerins")}
        <div class="summary">
          <div>
            <div class="bold upper" style="margin-bottom:4px;">Encadrement (Mourafiqs)</div>
            ${guidesHtml}
          </div>
          <div class="right">
            <div>Total Pèlerins : <strong>${totalPilgrims}</strong></div>
            <div>Chambres : <strong>${program.rooms.length}</strong> (${reservedBeds}/${totalBeds} lits)</div>
            <div>Bus : <strong>${program.buses.length}</strong> (${reservedBusSeats}/${totalBusSeats} sièges)</div>
            <div class="muted" style="margin-top:4px;">Édité le ${escapeHtml(todayStr)}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th class="center" style="width:28px;">N°</th>
              <th>Nom &amp; Prénom</th>
              <th>Téléphone</th>
              <th>N° Passeport</th>
              <th>Hôtel / Chambre</th>
              <th>Bus</th>
              <th>Mahram</th>
              <th>Visa</th>
              <th class="right">Reste (DA)</th>
            </tr>
          </thead>
          <tbody>
            ${
              rowsHtml ||
              `<tr><td colspan="9" class="center muted">Aucun pèlerin inscrit.</td></tr>`
            }
          </tbody>
        </table>
        <div class="signatures">
          <div>Signature du Responsable d'Agence :</div>
          <div>Signature du Chef Mourafiq :</div>
        </div>
        ${printFooterHtml}
      `;
    } else if (mode === "rooming") {
      const groupsHtml = roomingGroups.groups
        .map((g: any) => {
          const rows =
            g.occupants.length === 0
              ? `<tr><td colspan="5" class="center muted">Chambre vide</td></tr>`
              : g.occupants
                  .map(
                    (bk: any, i: number) => `
                  <tr>
                    <td class="center bold" style="width:28px;">${i + 1}</td>
                    <td class="bold upper">${escapeHtml(bk.client.lastName)} ${escapeHtml(bk.client.firstName)}</td>
                    <td class="mono">${escapeHtml(bk.client.passport || "—")}</td>
                    <td>${escapeHtml(bk.client.phone || "—")}</td>
                    <td>${
                      bk.mahram
                        ? escapeHtml(
                            `${bk.mahram.firstName} ${bk.mahram.lastName} (${bk.relationType})`
                          )
                        : "—"
                    }</td>
                  </tr>
                `
                  )
                  .join("");

          return `
            <div class="room-box">
              <div class="room-head">
                <span>${escapeHtml(g.room.city)} — ${escapeHtml(g.room.hotelName)} • ${escapeHtml(g.room.type)}${
            g.room.roomNumber
              ? ` (Chambre ${escapeHtml(g.room.roomNumber)})`
              : ""
          }</span>
                <span>${g.occupants.length} / ${g.room.capacity} lit(s)</span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th class="center" style="width:28px;">N°</th>
                    <th>Nom &amp; Prénom</th>
                    <th>N° Passeport</th>
                    <th>Téléphone</th>
                    <th>Mahram / Lien</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
          `;
        })
        .join("");

      const unassignedHtml =
        roomingGroups.unassigned.length > 0
          ? `
          <div class="room-box">
            <div class="room-head">
              <span>Pèlerins sans chambre assignée (${roomingGroups.unassigned.length})</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th class="center" style="width:28px;">N°</th>
                  <th>Nom &amp; Prénom</th>
                  <th>N° Passeport</th>
                  <th>Téléphone</th>
                </tr>
              </thead>
              <tbody>
                ${roomingGroups.unassigned
                  .map(
                    (bk: any, i: number) => `
                  <tr>
                    <td class="center bold">${i + 1}</td>
                    <td class="bold upper">${escapeHtml(bk.client.lastName)} ${escapeHtml(bk.client.firstName)}</td>
                    <td class="mono">${escapeHtml(bk.client.passport || "—")}</td>
                    <td>${escapeHtml(bk.client.phone || "—")}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
          : "";

      bodyHtml = `
        ${agencyHeaderHtml("Rooming List Hôtels")}
        ${groupsHtml}
        ${unassignedHtml}
        ${
          !groupsHtml && !unassignedHtml
            ? `<p class="center muted" style="padding:20px 0;">Aucune chambre ou pèlerin à afficher.</p>`
            : ""
        }
        ${printFooterHtml}
      `;
    } else if (mode === "flight") {
      const rowsHtml = bookingsWithPassportCheck
        .map((bk: any, idx: number) => {
          const warn =
            bk.passportCheck.status === "EXPIRED" ||
            bk.passportCheck.status === "LESS_THAN_6M";
          const birthStr = bk.client.birthDate
            ? new Date(bk.client.birthDate).toLocaleDateString("fr-FR")
            : "—";
          return `
            <tr class="${idx % 2 === 1 ? "alt" : ""}">
              <td class="center bold">${idx + 1}</td>
              <td class="bold upper">${escapeHtml(bk.client.lastName)}</td>
              <td class="upper">${escapeHtml(bk.client.firstName)}</td>
              <td>${escapeHtml(bk.client.nationality || "DZA")}</td>
              <td>${escapeHtml(birthStr)}</td>
              <td class="mono upper">${escapeHtml(bk.client.passport || "—")}</td>
              <td class="${warn ? "warn" : ""}">${escapeHtml(
                bk.passportCheck.expiryLabel || "—"
              )}${warn ? " (!)" : ""}</td>
              <td>${escapeHtml(bk.client.phone || "—")}</td>
              <td>${escapeHtml(bk.visaStatus || "—")}</td>
            </tr>
          `;
        })
        .join("");

      bodyHtml = `
        ${agencyHeaderHtml(
          "Flight List — Manifeste Passagers",
          ` • <strong>${totalPilgrims} PAX</strong>`
        )}
        <table>
          <thead>
            <tr>
              <th class="center" style="width:28px;">N°</th>
              <th>NOM (LAST NAME)</th>
              <th>PRÉNOM (FIRST NAME)</th>
              <th>NAT.</th>
              <th>NAISSANCE</th>
              <th>N° PASSEPORT</th>
              <th>EXPIRATION</th>
              <th>TÉLÉPHONE</th>
              <th>VISA</th>
            </tr>
          </thead>
          <tbody>
            ${
              rowsHtml ||
              `<tr><td colspan="9" class="center muted">Aucun passager inscrit.</td></tr>`
            }
          </tbody>
        </table>
        ${printFooterHtml}
      `;
    } else if (mode === "badges") {
      const cardsHtml = badgeBookings
        .map((bk: any) => {
          const qrUrl = buildPilgrimQrUrl(bk, agency, program.title, chiefGuide);
          const roomTxt = bk.room
            ? `${bk.room.hotelName} (${bk.room.city} - ${bk.room.type}${
                bk.room.roomNumber ? ` Ch.${bk.room.roomNumber}` : ""
              })`
            : "Non assigné";
          return `
            <div class="badge-card">
              <div class="badge-top">
                <div>
                  <div style="font-size:10px; font-weight:900; text-transform:uppercase;">${escapeHtml(agency.name)}</div>
                  <div style="font-size:9.5px; opacity:0.9;">${escapeHtml(program.title)}</div>
                </div>
                <span class="badge-pill">BADGE PÈLERIN</span>
              </div>
              <div class="badge-body">
                <div class="badge-info">
                  <p class="badge-name">${escapeHtml(bk.client.lastName)} ${escapeHtml(bk.client.firstName)}</p>
                  <p class="mono bold">Passeport : ${escapeHtml(bk.client.passport || "—")}</p>
                  <p><strong>Hôtel :</strong> ${escapeHtml(roomTxt)}</p>
                  <p><strong>Bus :</strong> ${escapeHtml(bk.bus ? bk.bus.name : "Non assigné")}</p>
                  ${
                    chiefGuide
                      ? `<p><strong>Mourafiq :</strong> ${escapeHtml(chiefGuide.name)}${
                          chiefGuide.phone
                            ? ` — ${escapeHtml(chiefGuide.phone)}`
                            : ""
                        }</p>`
                      : ""
                  }
                  ${
                    agency.phone
                      ? `<p style="font-size:9.5px; color:#475569;"><strong>Tél Agence :</strong> ${escapeHtml(agency.phone)}</p>`
                      : ""
                  }
                </div>
                <img class="badge-qr" src="${escapeHtml(qrUrl)}" alt="QR" />
              </div>
            </div>
          `;
        })
        .join("");

      bodyHtml = `<div class="badges-grid">${cardsHtml}</div>`;
    }

    const fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(program.title)} — ${escapeHtml(agency.name)}</title>
  <style>${baseStyles}</style>
</head>
<body>${bodyHtml}</body>
</html>`;

    printHtmlDocument(fullHtml, mode === "badges");
  };

  // Export Excel Rooming List
  const handleExportRoomingExcel = () => {
    const safeTitle = String(program.title || "omra")
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-");

    const headers = [
      "Ville",
      "Hôtel",
      "N° Chambre",
      "Type Chambre",
      "Occupation",
      "Nom",
      "Prénom",
      "Téléphone",
      "N° Passeport",
      "Expiration Passeport",
      "Mahram / Lien",
      "Bus",
    ];

    const rows: unknown[][] = [];

    for (const g of roomingGroups.groups) {
      if (g.occupants.length === 0) {
        rows.push([
          g.room.city,
          g.room.hotelName,
          g.room.roomNumber || "—",
          g.room.type,
          `0/${g.room.capacity}`,
          "(Chambre vide)",
          "",
          "",
          "",
          "",
          "",
          "",
        ]);
      } else {
        for (const bk of g.occupants) {
          rows.push([
            g.room.city,
            g.room.hotelName,
            g.room.roomNumber || "—",
            g.room.type,
            `${g.occupants.length}/${g.room.capacity}`,
            (bk.client.lastName || "").toUpperCase(),
            bk.client.firstName || "",
            bk.client.phone || "",
            bk.client.passport || "",
            bk.passportCheck.expiryLabel || "",
            bk.mahram
              ? `${bk.mahram.firstName} ${bk.mahram.lastName} (${
                  bk.relationType || ""
                })`
              : "",
            bk.bus?.name || "",
          ]);
        }
      }
    }

    for (const bk of roomingGroups.unassigned) {
      rows.push([
        "NON ASSIGNÉ",
        "Sans chambre",
        "—",
        "—",
        "—",
        (bk.client.lastName || "").toUpperCase(),
        bk.client.firstName || "",
        bk.client.phone || "",
        bk.client.passport || "",
        bk.passportCheck.expiryLabel || "",
        bk.mahram
          ? `${bk.mahram.firstName} ${bk.mahram.lastName} (${
              bk.relationType || ""
            })`
          : "",
        bk.bus?.name || "",
      ]);
    }

    downloadExcelCsv(`rooming-list-${safeTitle}.csv`, headers, rows);
  };

  // Export Excel Flight List
  const handleExportFlightExcel = () => {
    const safeTitle = String(program.title || "omra")
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-");

    const headers = [
      "N°",
      "NOM (LAST NAME)",
      "PRÉNOM (FIRST NAME)",
      "NATIONALITÉ",
      "DATE NAISSANCE",
      "N° PASSEPORT",
      "DATE EXPIRATION",
      "VALIDITÉ (< 6 MOIS)",
      "TÉLÉPHONE",
      "STATUT VISA",
      "BUS",
      "HÔTEL / CHAMBRE",
    ];

    const rows = bookingsWithPassportCheck.map((bk: any, idx: number) => {
      const validityLabel =
        bk.passportCheck.status === "EXPIRED"
          ? "EXPIRÉ"
          : bk.passportCheck.status === "LESS_THAN_6M"
          ? "ALERTE < 6 MOIS"
          : bk.passportCheck.status === "OK"
          ? "VALIDE"
          : "NON RENSEIGNÉ";

      return [
        idx + 1,
        (bk.client.lastName || "").toUpperCase(),
        (bk.client.firstName || "").toUpperCase(),
        bk.client.nationality || "ALGÉRIENNE",
        bk.client.birthDate
          ? new Date(bk.client.birthDate).toLocaleDateString("fr-FR")
          : "",
        (bk.client.passport || "").toUpperCase(),
        bk.passportCheck.expiryLabel || "",
        validityLabel,
        bk.client.phone || "",
        bk.visaStatus || "",
        bk.bus?.name || "",
        bk.room
          ? `${bk.room.hotelName} (${bk.room.type}${
              bk.room.roomNumber ? ` Ch.${bk.room.roomNumber}` : ""
            })`
          : "",
      ];
    });

    downloadExcelCsv(`flight-list-${safeTitle}.csv`, headers, rows);
  };

  const handleAddGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guideName) return;
    setLoading(true);
    const res = await addGuideToProgram(program.id, {
      name: guideName,
      phone: guidePhone,
      isPrincipal: guidePrincipal,
    });
    setLoading(false);
    if (res.success) {
      setModal(null);
      setGuideName("");
      setGuidePhone("");
      setGuidePrincipal(false);
      router.refresh();
    }
  };

  const handleTogglePrincipal = async (guideId: string, current: boolean) => {
    await setPrincipalGuide(program.id, guideId, !current);
    router.refresh();
  };

  const handleDeleteGuide = async (guideId: string) => {
    if (!confirm("Retirer ce Mourafiq du programme ?")) return;
    await deleteGuideFromProgram(program.id, guideId);
    router.refresh();
  };

  const handleAddPilgrim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    setLoading(true);
    const res = await addPilgrimToProgram(program.id, {
      clientId,
      roomId: roomId || undefined,
      busId: busId || undefined,
      mahramId: mahramId || undefined,
      relationType,
      totalPrice,
      paidAmount,
      visaStatus,
      passportReady,
    });
    setLoading(false);
    if (res.success) {
      setModal(null);
      setClientId("");
      setRoomId("");
      setBusId("");
      setMahramId("");
      setPaidAmount(0);
      router.refresh();
    }
  };

  const handleUpdateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    setLoading(true);
    const res = await updatePilgrimFullAction(program.id, editingBooking.id, {
      firstName: editingBooking.firstName || "",
      lastName: editingBooking.lastName || "",
      phone: editingBooking.phone || "",
      passport: editingBooking.passport || "",
      passportExpiry: editingBooking.passportExpiry || "",
      birthDate: editingBooking.birthDate || "",
      nationality: editingBooking.nationality || "",
      roomId: editingBooking.roomId || null,
      createNewRoom: Boolean(editingBooking.createNewRoom),
      newHotelName: editingBooking.newHotelName || "",
      newHotelCity: editingBooking.newHotelCity || "MAKKAH",
      newRoomType: editingBooking.newRoomType || "QUADRUPLE",
      newRoomNumber: editingBooking.newRoomNumber || "",
      busId: editingBooking.busId || null,
      seatNumber: editingBooking.seatNumber
        ? Number(editingBooking.seatNumber)
        : null,
      mahramId: editingBooking.mahramId || null,
      relationType: editingBooking.relationType || "Épouse",
      totalPrice: Number(editingBooking.totalPrice) || 0,
      paidAmount: Number(editingBooking.paidAmount) || 0,
      visaStatus: editingBooking.visaStatus,
      passportReady: Boolean(editingBooking.passportReady),
      status: editingBooking.status || "INSCRIT",
    });
    setLoading(false);
    if (res.success) {
      setEditingBooking(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleUpdateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    setLoading(true);
    const res = await updateRoomAction(program.id, editingRoom.id, {
      hotelName: editingRoom.hotelName,
      city: editingRoom.city,
      type: editingRoom.type,
      roomNumber: editingRoom.roomNumber || "",
    });
    setLoading(false);
    if (res.success) {
      setEditingRoom(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleUpdateBus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBus) return;
    setLoading(true);
    const res = await updateBusAction(program.id, editingBus.id, {
      name: editingBus.name,
      capacity: Number(editingBus.capacity) || 49,
    });
    setLoading(false);
    if (res.success) {
      setEditingBus(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    if (!confirm("Supprimer ce pèlerin du programme ?")) return;
    await deletePilgrimFromProgram(program.id, bookingId);
    router.refresh();
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelName) return;
    setLoading(true);
    const res = await addRoomToProgram(program.id, {
      hotelName,
      city,
      type: roomType,
      roomNumber,
    });
    setLoading(false);
    if (res.success) {
      setModal(null);
      setHotelName("");
      setRoomNumber("");
      router.refresh();
    }
  };

  const handleAddBus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!busName) return;
    setLoading(true);
    const res = await addBusToProgram(program.id, busName, busCapacity);
    setLoading(false);
    if (res.success) {
      setModal(null);
      setBusName("");
      setBusCapacity(49);
      router.refresh();
    }
  };

  return (
    <div className="max-w-7xl mx-auto font-sans text-slate-800 space-y-8 pb-20">
      <div>
        <Link
          href="/dashboard/omra"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" /> Tous les programmes Omra
        </Link>
      </div>

      {/* HEADER LUXE OMRA */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 border border-slate-800">
        <div className="relative z-10 flex items-center gap-6">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-3xl flex items-center justify-center shadow-lg p-1 flex-shrink-0">
            <div className="w-full h-full border-2 border-emerald-300/50 rounded-2xl flex items-center justify-center">
              <Moon className="w-8 h-8 text-white fill-white/20" />
            </div>
          </div>
          <div>
            <div className="text-emerald-400 font-bold text-sm tracking-widest uppercase mb-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Programme Omra
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              {program.title}
            </h1>
            <p className="text-slate-400 mt-2 font-medium flex flex-wrap items-center gap-3">
              <span>
                Départ :{" "}
                <strong className="text-amber-400">
                  {new Date(program.departureDate).toLocaleDateString("fr-FR")}
                </strong>
              </span>
              <span>•</span>
              <span>
                Retour :{" "}
                <strong className="text-amber-400">
                  {new Date(program.returnDate).toLocaleDateString("fr-FR")}
                </strong>
              </span>
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setModal("badges")}
            className="px-4 py-3 bg-amber-400 text-slate-950 font-black rounded-xl hover:bg-amber-300 transition-all flex items-center gap-2 text-sm shadow-lg"
          >
            <QrCode className="w-4 h-4" /> Badges QR
          </button>
          <button
            type="button"
            onClick={() => setModal("exports")}
            className="px-4 py-3 bg-slate-800 text-amber-300 font-black rounded-xl hover:bg-slate-700 transition-all flex items-center gap-2 border border-amber-400/30 text-sm"
          >
            <FileSpreadsheet className="w-4 h-4" /> Rooming & Flight List
          </button>
          <button
            type="button"
            onClick={() => triggerPrint("manifest")}
            className="px-4 py-3 bg-slate-800 text-white font-black rounded-xl hover:bg-slate-700 transition-all flex items-center gap-2 border border-slate-700 text-sm"
          >
            <Printer className="w-4 h-4" /> Manifeste
          </button>
          <ScanPassportDialog
            onClientSaved={handleScannedClientSaved}
            triggerLabel="Scan Passeport"
            triggerClassName="px-4 py-3 bg-amber-500 text-slate-950 font-black rounded-xl hover:bg-amber-400 transition-all flex items-center gap-2 text-sm shadow-lg"
          />
          <button
            type="button"
            onClick={() => setModal("pilgrim")}
            className="px-5 py-3 bg-emerald-500 text-slate-950 font-black rounded-xl hover:bg-emerald-400 transition-all flex items-center gap-2 shadow-lg text-sm"
          >
            <UserPlus className="w-4 h-4" /> Ajouter Pèlerin
          </button>
        </div>
      </div>

      {/* ALERTE PASSEPORT < 6 MOIS */}
      {passportAlertBookings.length > 0 && (
        <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-rose-600 text-white rounded-2xl flex-shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-rose-900 text-base">
                Alerte Passeport (&lt; 6 mois avant départ) —{" "}
                {passportAlertBookings.length} pèlerin(s) concerné(s)
              </h3>
              <p className="text-xs font-bold text-rose-700 mt-0.5">
                Les autorités saoudiennes exigent un passeport valide au moins 6
                mois après la date de départ (
                {new Date(program.departureDate).toLocaleDateString("fr-FR")}).
                Vérifiez les dossiers signalés en rouge.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOnlyPassportAlerts((prev) => !prev)}
            className={`px-4 py-2.5 rounded-xl font-black text-xs whitespace-nowrap transition-all ${
              onlyPassportAlerts
                ? "bg-slate-900 text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white"
            }`}
          >
            {onlyPassportAlerts
              ? "Afficher tous les pèlerins"
              : `Voir les ${passportAlertBookings.length} alertes`}
          </button>
        </div>
      )}

      {/* STATISTIQUES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-bold uppercase">
              Pèlerins
            </p>
            <p className="text-2xl font-black text-slate-800">
              {totalPilgrims}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
            <BedDouble className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-bold uppercase">
              Lits Réservés
            </p>
            <p className="text-2xl font-black text-slate-800">
              <span className="text-emerald-600">{reservedBeds}</span> /{" "}
              {totalBeds}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
            <BusFront className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-bold uppercase">
              Sièges Bus
            </p>
            <p className="text-2xl font-black text-slate-800">
              <span className="text-amber-600">{reservedBusSeats}</span> /{" "}
              {totalBusSeats}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-cyan-50 text-cyan-600 rounded-2xl flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-bold uppercase">
              Encaissé
            </p>
            <p className="text-xl font-black text-slate-800">
              {new Intl.NumberFormat("fr-DZ").format(totalCollected)} DA
            </p>
            <p className="text-[11px] font-bold text-rose-500">
              Reste :{" "}
              {new Intl.NumberFormat("fr-DZ").format(
                Math.max(0, totalExpected - totalCollected)
              )}{" "}
              DA
            </p>
          </div>
        </div>
      </div>

      {/* CONTENU PRINCIPAL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LISTE DES PÈLERINS */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" /> Liste des Pèlerins (
              {visibleBookings.length}
              {onlyPassportAlerts ? ` / ${totalPilgrims}` : ""})
            </h3>
            {onlyPassportAlerts && (
              <button
                type="button"
                onClick={() => setOnlyPassportAlerts(false)}
                className="text-xs font-black text-indigo-600 hover:underline"
              >
                Réinitialiser le filtre
              </button>
            )}
          </div>

          {visibleBookings.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">
                {onlyPassportAlerts
                  ? "Aucun passeport en alerte."
                  : "Aucun pèlerin inscrit pour le moment."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleBookings.map((booking: any) => {
                const reste = Math.max(
                  0,
                  (booking.totalPrice || 0) - (booking.paidAmount || 0)
                );
                const pc = booking.passportCheck;
                const isAlert =
                  pc.status === "EXPIRED" || pc.status === "LESS_THAN_6M";

                return (
                  <div
                    key={booking.id}
                    className={`p-4 border rounded-2xl flex flex-col gap-3 transition-colors ${
                      isAlert
                        ? "border-rose-300 bg-rose-50/40"
                        : "border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    <div className="flex flex-wrap justify-between items-start gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-black text-slate-900 text-base">
                            {booking.client.firstName} {booking.client.lastName}
                          </h4>
                          {pc.status === "EXPIRED" && (
                            <span className="px-2.5 py-0.5 bg-rose-600 text-white text-[10px] font-black uppercase rounded-full inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Passeport
                              expiré ({pc.expiryLabel})
                            </span>
                          )}
                          {pc.status === "LESS_THAN_6M" && (
                            <span className="px-2.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-black uppercase rounded-full inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Expire &lt; 6
                              mois ({pc.expiryLabel})
                            </span>
                          )}
                          {pc.status === "OK" && (
                            <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-black rounded-full">
                              Exp: {pc.expiryLabel}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-500 font-bold mt-0.5">
                          {booking.client.phone} • Passeport :{" "}
                          {booking.client.passport || "Non renseigné"}
                          {pc.status === "MISSING" && (
                            <span className="text-amber-600">
                              {" "}
                              • Date exp. manquante
                            </span>
                          )}
                        </p>
                        {booking.mahram && (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md mt-1.5 w-max">
                            <LinkIcon className="w-3 h-3" /> Mahram :{" "}
                            {booking.mahram.firstName} {booking.mahram.lastName}{" "}
                            ({booking.relationType})
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingBooking({
                              ...booking,
                              firstName: booking.client?.firstName || "",
                              lastName: booking.client?.lastName || "",
                              phone: booking.client?.phone || "",
                              passport: booking.client?.passport || "",
                              passportExpiry: booking.client?.passportExpiry
                                ? new Date(booking.client.passportExpiry)
                                    .toISOString()
                                    .split("T")[0]
                                : "",
                              birthDate: booking.client?.birthDate
                                ? new Date(booking.client.birthDate)
                                    .toISOString()
                                    .split("T")[0]
                                : "",
                              nationality: booking.client?.nationality || "",
                              roomId: booking.room?.id || "",
                              createNewRoom: false,
                              newHotelName: "",
                              newHotelCity: "MAKKAH",
                              newRoomType: "QUADRUPLE",
                              newRoomNumber: "",
                              busId: booking.bus?.id || "",
                              seatNumber: booking.seatNumber ?? "",
                              mahramId: booking.mahram?.id || "",
                              relationType: booking.relationType || "Épouse",
                              status: booking.status || "INSCRIT",
                            })
                          }
                          className="px-3 py-1.5 bg-amber-50 text-amber-700 text-xs font-black rounded-lg hover:bg-amber-100 inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBooking(booking.id)}
                          className="p-1.5 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs font-bold">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg flex items-center gap-1">
                        <BedDouble className="w-3.5 h-3.5" />{" "}
                        {booking.room
                          ? `${booking.room.hotelName} (${booking.room.type}${
                              booking.room.roomNumber
                                ? ` • Ch.${booking.room.roomNumber}`
                                : ""
                            })`
                          : "Sans chambre"}
                      </span>
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg flex items-center gap-1">
                        <BusFront className="w-3.5 h-3.5" />{" "}
                        {booking.bus
                          ? `${booking.bus.name}${
                              booking.seatNumber
                                ? ` (Siège ${booking.seatNumber})`
                                : ""
                            }`
                          : "Sans bus"}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-lg ${
                          booking.visaStatus === "OBTENU"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-purple-50 text-purple-700"
                        }`}
                      >
                        Visa : {booking.visaStatus}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-lg flex items-center gap-1 ${
                          booking.passportReady
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {booking.passportReady ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5" />
                        )}
                        {booking.passportReady
                          ? "Passeport OK"
                          : "Passeport manquant"}
                      </span>
                      <span className="ml-auto font-black text-slate-800">
                        Payé :{" "}
                        {new Intl.NumberFormat("fr-DZ").format(
                          booking.paidAmount
                        )}{" "}
                        DA{" "}
                        {reste > 0 && (
                          <span className="text-rose-600">
                            (Reste{" "}
                            {new Intl.NumberFormat("fr-DZ").format(reste)} DA)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* COLONNE DROITE : MOURAFIQS, CHAMBRES & BUS */}
        <div className="space-y-6">
          {/* MULTI-MOURAFIQ (GUIDES) */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-500" /> Mourafiqs
                (Guides)
              </h3>
              <button
                type="button"
                onClick={() => setModal("guide")}
                className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full hover:bg-indigo-100"
              >
                + Ajouter
              </button>
            </div>
            {program.guides.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                Aucun Mourafiq assigné.
              </p>
            ) : (
              <div className="space-y-3">
                {program.guides.map((guide: any) => (
                  <div
                    key={guide.id}
                    className={`p-3 rounded-xl border flex justify-between items-center ${
                      guide.isPrincipal
                        ? "bg-amber-50/70 border-amber-300"
                        : "bg-slate-50 border-slate-100"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        {guide.name}
                        {guide.isPrincipal && (
                          <span className="px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-black uppercase rounded-full inline-flex items-center gap-1">
                            <Crown className="w-3 h-3" /> Chef
                          </span>
                        )}
                      </div>
                      {guide.phone && (
                        <div className="text-xs text-slate-500">
                          {guide.phone}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title={
                          guide.isPrincipal
                            ? "Retirer le statut Chef"
                            : "Définir comme Chef"
                        }
                        onClick={() =>
                          handleTogglePrincipal(guide.id, guide.isPrincipal)
                        }
                        className={`p-1.5 rounded-lg transition-colors ${
                          guide.isPrincipal
                            ? "bg-amber-200 text-amber-800"
                            : "bg-white text-slate-400 hover:text-amber-600 border border-slate-200"
                        }`}
                      >
                        <Crown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGuide(guide.id)}
                        className="p-1.5 bg-white text-rose-500 hover:bg-rose-50 rounded-lg border border-slate-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CHAMBRES */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-emerald-500" /> Chambres
              </h3>
              <button
                type="button"
                onClick={() => setModal("room")}
                className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full hover:bg-emerald-100"
              >
                + Ajouter
              </button>
            </div>
            {program.rooms.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                Aucune chambre configurée.
              </p>
            ) : (
              <div className="space-y-3">
                {program.rooms.map((room: any) => (
                  <div
                    key={room.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-sm">
                        {room.hotelName} • {room.city}
                      </div>
                      <div className="text-xs text-slate-500">
                        {room.type}{" "}
                        {room.roomNumber ? `(Ch. ${room.roomNumber})` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                        {room.occupied}/{room.capacity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingRoom({ ...room })}
                        title="Modifier la chambre"
                        className="p-1.5 bg-white text-amber-600 hover:bg-amber-50 rounded-lg border border-slate-200"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* BUS */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <BusFront className="w-5 h-5 text-amber-500" /> Bus & Transport
              </h3>
              <button
                type="button"
                onClick={() => setModal("bus")}
                className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full hover:bg-amber-100"
              >
                + Ajouter
              </button>
            </div>
            {program.buses.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                Aucun bus configuré.
              </p>
            ) : (
              <div className="space-y-3">
                {program.buses.map((bus: any) => (
                  <div
                    key={bus.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center gap-2"
                  >
                    <span className="font-bold text-slate-800 text-sm">
                      {bus.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                        {bus.occupied}/{bus.capacity} places
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingBus({ ...bus })}
                        title="Modifier le bus"
                        className="p-1.5 bg-white text-amber-600 hover:bg-amber-50 rounded-lg border border-slate-200"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL BADGES PÈLERINS AVEC QR CODE */}
      {modal === "badges" && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 md:p-7 w-full max-w-5xl max-h-[92vh] overflow-y-auto shadow-2xl space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <QrCode className="w-6 h-6 text-amber-500" /> Badges Pèlerins
                  avec QR Code ({badgeBookings.length})
                </h3>
                <p className="text-xs font-bold text-slate-500">
                  Scannables hors-ligne par tout téléphone (Nom, Passeport,
                  Hôtel/Chambre, Bus, Mourafiq & Agence).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={badgeBusFilter}
                  onChange={(e) => setBadgeBusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black"
                >
                  <option value="ALL">
                    Tous les pèlerins ({totalPilgrims})
                  </option>
                  {program.buses.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                  <option value="NONE">Sans bus assigné</option>
                </select>

                <button
                  type="button"
                  disabled={badgeBookings.length === 0}
                  onClick={() => triggerPrint("badges")}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-50 text-white rounded-xl text-xs font-black inline-flex items-center gap-2 transition-colors"
                >
                  <Printer className="w-4 h-4" /> Imprimer / PDF (
                  {badgeBookings.length})
                </button>

                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="p-2 bg-slate-100 rounded-full"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {badgeBookings.length === 0 ? (
              <p className="text-center py-12 text-slate-400 font-bold">
                Aucun pèlerin pour ce filtre.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {badgeBookings.map((bk: any) => (
                  <div
                    key={bk.id}
                    className="rounded-2xl border-2 border-slate-900 overflow-hidden bg-white shadow-sm"
                  >
                    <div className="bg-slate-900 text-white px-4 py-3 flex justify-between items-center">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                          {agency.name}
                        </p>
                        <p className="text-xs font-bold text-slate-200">
                          {program.title}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                        OMRA
                      </span>
                    </div>

                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="space-y-1.5 text-xs min-w-0">
                        <h4 className="text-base font-black text-slate-900 uppercase truncate">
                          {bk.client.lastName} {bk.client.firstName}
                        </h4>
                        <p className="font-mono font-bold text-slate-700">
                          Passeport : {bk.client.passport || "—"}
                        </p>
                        <p className="font-bold text-slate-600">
                          Hôtel :{" "}
                          <span className="text-slate-900">
                            {bk.room
                              ? `${bk.room.hotelName} (${bk.room.type}${
                                  bk.room.roomNumber
                                    ? ` • Ch.${bk.room.roomNumber}`
                                    : ""
                                })`
                              : "Non assigné"}
                          </span>
                        </p>
                        <p className="font-bold text-slate-600">
                          Bus :{" "}
                          <span className="text-slate-900">
                            {bk.bus ? bk.bus.name : "Non assigné"}
                          </span>
                        </p>
                        {chiefGuide && (
                          <p className="font-bold text-emerald-700">
                            Mourafiq : {chiefGuide.name}
                            {chiefGuide.phone ? ` (${chiefGuide.phone})` : ""}
                          </p>
                        )}
                        {agency.phone && (
                          <p className="text-[11px] font-bold text-slate-500">
                            Urgence Agence : {agency.phone}
                          </p>
                        )}
                      </div>

                      <div className="flex-shrink-0 p-1.5 border border-slate-200 rounded-xl bg-white">
                        <img
                          src={buildPilgrimQrUrl(
                            bk,
                            agency,
                            program.title,
                            chiefGuide
                          )}
                          alt={`QR ${bk.client.lastName}`}
                          className="w-24 h-24 object-contain"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL EXPORTS ROOMING LIST & FLIGHT LIST (EXCEL & PDF) */}
      {modal === "exports" && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-2xl shadow-2xl space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-6 h-6 text-amber-500" /> Exports
                  Officiels Omra
                </h3>
                <p className="text-xs font-bold text-slate-500 mt-0.5">
                  Télécharge en Excel (.csv) ou imprime en PDF A4 pour tes
                  hôtels et compagnies aériennes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* ROOMING LIST */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900">
                      Rooming List Hôtels
                    </h4>
                    <p className="text-xs font-bold text-slate-500">
                      {program.rooms.length} chambre(s) • {reservedBeds}/
                      {totalPilgrims} assigné(s)
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Liste groupée par ville (Makkah / Madinah), hôtel, numéro et
                  type de chambre avec noms, passeports et liens Mahram.
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleExportRoomingExcel}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black text-xs inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Télécharger Excel (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModal(null);
                      triggerPrint("rooming");
                    }}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs inline-flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" /> Imprimer / Enregistrer PDF
                  </button>
                </div>
              </div>

              {/* FLIGHT LIST */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <Plane className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900">
                      Flight List (Passagers)
                    </h4>
                    <p className="text-xs font-bold text-slate-500">
                      {totalPilgrims} passager(s) •{" "}
                      {passportAlertBookings.length} alerte(s)
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Manifeste vol complet : Nom/Prénom en majuscules, nationalité,
                  date de naissance, N° passeport, expiration et contrôle 6
                  mois.
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleExportFlightExcel}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-xs inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Télécharger Excel (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModal(null);
                      triggerPrint("flight");
                    }}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs inline-flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" /> Imprimer / Enregistrer PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AJOUT GUIDE (MOURAFIQ) */}
      {modal === "guide" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">
                Ajouter un Mourafiq
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddGuide} className="space-y-4">
              <input
                required
                placeholder="Nom complet du Mourafiq"
                value={guideName}
                onChange={(e) => setGuideName(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <input
                placeholder="Téléphone (Optionnel)"
                value={guidePhone}
                onChange={(e) => setGuidePhone(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <label className="flex items-center gap-2 font-bold text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={guidePrincipal}
                  onChange={(e) => setGuidePrincipal(e.target.checked)}
                  className="w-5 h-5"
                />
                Désigner comme Chef / Mourafiq Principal (Optionnel)
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl"
              >
                {loading ? "Ajout..." : "Ajouter le Mourafiq"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJOUT PÈLERIN */}
      {modal === "pilgrim" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-lg shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">
                Inscrire un Pèlerin
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddPilgrim} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">
                  Client
                </label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="">Sélectionner un client...</option>
                  {mergedClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName} ({c.phone})
                    </option>
                  ))}
                </select>

                {selectedClientPassportCheck &&
                  (selectedClientPassportCheck.status === "EXPIRED" ||
                    selectedClientPassportCheck.status === "LESS_THAN_6M") && (
                    <div className="mt-2 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      <span>
                        {selectedClientPassportCheck.status === "EXPIRED"
                          ? `Attention : le passeport de ce client est expiré (${selectedClientPassportCheck.expiryLabel}).`
                          : `Attention : le passeport expire dans moins de 6 mois après le départ (${selectedClientPassportCheck.expiryLabel}).`}
                      </span>
                    </div>
                  )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Chambre
                  </label>
                  <select
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="">Aucune</option>
                    {program.rooms.map((r: any) => (
                      <option key={r.id} value={r.id}>
                        {r.hotelName} - {r.type} ({r.occupied}/{r.capacity})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Bus
                  </label>
                  <select
                    value={busId}
                    onChange={(e) => setBusId(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="">Aucun</option>
                    {program.buses.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.occupied}/{b.capacity})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Mahram
                  </label>
                  <select
                    value={mahramId}
                    onChange={(e) => setMahramId(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="">Aucun</option>
                    {program.bookings.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.client.firstName} {b.client.lastName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Lien
                  </label>
                  <select
                    value={relationType}
                    onChange={(e) => setRelationType(e.target.value)}
                    disabled={!mahramId}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold disabled:opacity-50"
                  >
                    <option value="Épouse">Épouse</option>
                    <option value="Mère">Mère</option>
                    <option value="Fille">Fille</option>
                    <option value="Sœur">Sœur</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Prix Total (DA)
                  </label>
                  <input
                    type="number"
                    value={totalPrice}
                    onChange={(e) => setTotalPrice(Number(e.target.value))}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Versement (DA)
                  </label>
                  <input
                    type="number"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Statut Visa
                  </label>
                  <select
                    value={visaStatus}
                    onChange={(e) => setVisaStatus(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="EN_ATTENTE">En attente</option>
                    <option value="DEPOSE">Déposé</option>
                    <option value="OBTENU">Obtenu</option>
                    <option value="REFUSE">Refusé</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 font-bold text-sm mt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={passportReady}
                    onChange={(e) => setPassportReady(e.target.checked)}
                    className="w-5 h-5"
                  />
                  Passeport reçu
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-slate-900 hover:bg-emerald-600 text-white font-black rounded-xl transition-colors"
              >
                {loading ? "Enregistrement..." : "Confirmer l'inscription"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFICATION PÈLERIN COMPLÈTE (CLIENT + HÔTEL/CHAMBRE + BUS + FINANCES) */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-7 w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl space-y-5 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Modifier le Pèlerin — {editingBooking.firstName}{" "}
                {editingBooking.lastName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-5">
              {/* SECTION 1 : IDENTITÉ CLIENT */}
              <div className="space-y-3">
                <p className="text-xs font-black uppercase tracking-wider text-indigo-600">
                  1. Informations Client &amp; Passeport
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Prénom *
                    </label>
                    <input
                      required
                      value={editingBooking.firstName}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          firstName: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Nom *
                    </label>
                    <input
                      required
                      value={editingBooking.lastName}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          lastName: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Téléphone *
                    </label>
                    <input
                      required
                      dir="ltr"
                      value={editingBooking.phone}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          phone: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      N° Passeport
                    </label>
                    <input
                      value={editingBooking.passport}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          passport: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Exp. Passeport
                    </label>
                    <input
                      type="date"
                      value={editingBooking.passportExpiry}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          passportExpiry: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Naissance
                    </label>
                    <input
                      type="date"
                      value={editingBooking.birthDate}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          birthDate: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Nationalité
                    </label>
                    <input
                      value={editingBooking.nationality}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          nationality: e.target.value,
                        })
                      }
                      placeholder="Algérienne"
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2 : HÔTEL & CHAMBRE */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black uppercase tracking-wider text-emerald-600">
                    2. Hébergement (Hôtel &amp; Chambre)
                  </p>
                  <label className="inline-flex items-center gap-2 text-xs font-black text-emerald-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingBooking.createNewRoom)}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          createNewRoom: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-emerald-600"
                    />
                    + Assigner un nouvel hôtel / nouvelle chambre
                  </label>
                </div>

                {!editingBooking.createNewRoom ? (
                  <select
                    value={editingBooking.roomId || ""}
                    onChange={(e) =>
                      setEditingBooking({
                        ...editingBooking,
                        roomId: e.target.value,
                      })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                  >
                    <option value="">Aucune chambre assignée</option>
                    {program.rooms.map((r: any) => (
                      <option key={r.id} value={r.id}>
                        {r.city} — {r.hotelName} • {r.type}
                        {r.roomNumber ? ` (Ch. ${r.roomNumber})` : ""} [
                        {r.occupied}/{r.capacity} lits]
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200">
                    <input
                      required
                      placeholder="Nom du nouvel hôtel (ex: Hilton Makkah)"
                      value={editingBooking.newHotelName || ""}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          newHotelName: e.target.value,
                        })
                      }
                      className="sm:col-span-2 p-2.5 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                    />
                    <select
                      value={editingBooking.newHotelCity || "MAKKAH"}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          newHotelCity: e.target.value,
                        })
                      }
                      className="p-2.5 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                    >
                      <option value="MAKKAH">Makkah</option>
                      <option value="MADINAH">Madinah</option>
                    </select>
                    <select
                      value={editingBooking.newRoomType || "QUADRUPLE"}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          newRoomType: e.target.value,
                        })
                      }
                      className="p-2.5 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                    >
                      <option value="SINGLE">Single (1 lit)</option>
                      <option value="DOUBLE">Double (2 lits)</option>
                      <option value="TRIPLE">Triple (3 lits)</option>
                      <option value="QUADRUPLE">Quadruple (4 lits)</option>
                    </select>
                    <input
                      placeholder="N° de chambre (Optionnel)"
                      value={editingBooking.newRoomNumber || ""}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          newRoomNumber: e.target.value,
                        })
                      }
                      className="sm:col-span-2 p-2.5 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                    />
                  </div>
                )}
              </div>

              {/* SECTION 3 : BUS, MAHRAM, FINANCES & VISA */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-black uppercase tracking-wider text-amber-600">
                  3. Bus, Mahram, Paiement &amp; Visa
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Bus
                    </label>
                    <select
                      value={editingBooking.busId || ""}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          busId: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option value="">Aucun bus</option>
                      {program.buses.map((b: any) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.occupied}/{b.capacity})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      N° Siège
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editingBooking.seatNumber}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          seatNumber: e.target.value,
                        })
                      }
                      placeholder="Optionnel"
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Mahram
                    </label>
                    <select
                      value={editingBooking.mahramId || ""}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          mahramId: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option value="">Aucun</option>
                      {program.bookings
                        .filter((b: any) => b.id !== editingBooking.id)
                        .map((b: any) => (
                          <option key={b.id} value={b.id}>
                            {b.client.firstName} {b.client.lastName}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Lien
                    </label>
                    <select
                      value={editingBooking.relationType || "Épouse"}
                      disabled={!editingBooking.mahramId}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          relationType: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm disabled:opacity-50"
                    >
                      <option value="Épouse">Épouse</option>
                      <option value="Mère">Mère</option>
                      <option value="Fille">Fille</option>
                      <option value="Sœur">Sœur</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Prix Total (DA)
                    </label>
                    <input
                      type="number"
                      value={editingBooking.totalPrice}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          totalPrice: Number(e.target.value),
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Total Payé (DA)
                    </label>
                    <input
                      type="number"
                      value={editingBooking.paidAmount}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          paidAmount: Number(e.target.value),
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Statut Visa
                    </label>
                    <select
                      value={editingBooking.visaStatus}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          visaStatus: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option value="EN_ATTENTE">En attente</option>
                      <option value="DEPOSE">Déposé</option>
                      <option value="OBTENU">Obtenu</option>
                      <option value="REFUSE">Refusé</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase text-slate-500">
                      Statut Dossier
                    </label>
                    <select
                      value={editingBooking.status || "INSCRIT"}
                      onChange={(e) =>
                        setEditingBooking({
                          ...editingBooking,
                          status: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option value="INSCRIT">Inscrit</option>
                      <option value="CONFIRME">Confirmé</option>
                      <option value="ANNULE">Annulé</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 font-bold text-sm cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={Boolean(editingBooking.passportReady)}
                    onChange={(e) =>
                      setEditingBooking({
                        ...editingBooking,
                        passportReady: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                  Passeport physique reçu à l&apos;agence
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-sm"
                >
                  {loading
                    ? "Enregistrement..."
                    : "Enregistrer toutes les modifications"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFIER CHAMBRE */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">
                Modifier la Chambre
              </h3>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateRoom} className="space-y-4">
              <input
                required
                placeholder="Nom de l'hôtel"
                value={editingRoom.hotelName}
                onChange={(e) =>
                  setEditingRoom({ ...editingRoom, hotelName: e.target.value })
                }
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editingRoom.city}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, city: e.target.value })
                  }
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="MAKKAH">Makkah</option>
                  <option value="MADINAH">Madinah</option>
                </select>
                <select
                  value={editingRoom.type}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, type: e.target.value })
                  }
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="SINGLE">Single (1)</option>
                  <option value="DOUBLE">Double (2)</option>
                  <option value="TRIPLE">Triple (3)</option>
                  <option value="QUADRUPLE">Quadruple (4)</option>
                </select>
              </div>
              <input
                placeholder="N° de chambre (Optionnel)"
                value={editingRoom.roomNumber || ""}
                onChange={(e) =>
                  setEditingRoom({ ...editingRoom, roomNumber: e.target.value })
                }
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl"
              >
                {loading ? "Enregistrement..." : "Enregistrer la chambre"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFIER BUS */}
      {editingBus && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">
                Modifier le Bus
              </h3>
              <button
                type="button"
                onClick={() => setEditingBus(null)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateBus} className="space-y-4">
              <input
                required
                placeholder="Nom du bus"
                value={editingBus.name}
                onChange={(e) =>
                  setEditingBus({ ...editingBus, name: e.target.value })
                }
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <input
                required
                type="number"
                min={1}
                max={80}
                value={editingBus.capacity}
                onChange={(e) =>
                  setEditingBus({
                    ...editingBus,
                    capacity: Number(e.target.value),
                  })
                }
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl"
              >
                {loading ? "Enregistrement..." : "Enregistrer le bus"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJOUT CHAMBRE */}
      {modal === "room" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">
                Ajouter une Chambre
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddRoom} className="space-y-4">
              <input
                required
                placeholder="Nom de l'hôtel (Ex: Swissotel Makkah)"
                value={hotelName}
                onChange={(e) => setHotelName(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="MAKKAH">Makkah</option>
                  <option value="MADINAH">Madinah</option>
                </select>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="SINGLE">Single (1)</option>
                  <option value="DOUBLE">Double (2)</option>
                  <option value="TRIPLE">Triple (3)</option>
                  <option value="QUADRUPLE">Quadruple (4)</option>
                </select>
              </div>
              <input
                placeholder="N° de chambre (Optionnel)"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl"
              >
                {loading ? "Ajout..." : "Ajouter la chambre"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJOUT BUS */}
      {modal === "bus" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">
                Ajouter un Bus
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddBus} className="space-y-4">
              <input
                required
                placeholder="Nom du bus (Ex: Bus 1 - VIP)"
                value={busName}
                onChange={(e) => setBusName(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <input
                required
                type="number"
                min={1}
                max={80}
                value={busCapacity}
                onChange={(e) => setBusCapacity(Number(e.target.value))}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl"
              >
                {loading ? "Ajout..." : "Ajouter le bus"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}