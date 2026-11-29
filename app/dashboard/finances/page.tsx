export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { FinancesClient } from "./finances-client";

// Normalise les statuts (supprime les accents et met en majuscules)
function normalizeStatus(status: string | null | undefined) {
  return (status || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}

export default async function FinancesPage({
  searchParams,
}: {
  searchParams: Promise<{ dateDebut?: string; dateFin?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.agencyId) return null;
  const sParams = await searchParams;

  // LOGIQUE DE FILTRAGE PAR DATES EXACTES
  let dateDebut = sParams.dateDebut ? new Date(sParams.dateDebut) : null;
  let dateFin = sParams.dateFin ? new Date(sParams.dateFin) : null;

  if (dateFin) {
    dateFin.setHours(23, 59, 59, 999);
  }

  let dateFilter: Record<string, Date> = {};
  if (dateDebut && dateFin) {
    dateFilter = { gte: dateDebut, lte: dateFin };
  } else if (dateDebut) {
    dateFilter = { gte: dateDebut };
  } else if (dateFin) {
    dateFilter = { lte: dateFin };
  }

  const bookingsWhere: any = { agencyId: session.user.agencyId };
  const visasWhere: any = { agencyId: session.user.agencyId };

  if (Object.keys(dateFilter).length > 0) {
    bookingsWhere.createdAt = dateFilter;
    visasWhere.createdAt = dateFilter;
  }

  // REQUÊTES (avec inclusion des paiements réels)
  const bookings = await prisma.booking.findMany({
    where: bookingsWhere,
    include: { offer: true, client: true, payments: true },
    orderBy: { createdAt: "desc" },
  });

  const visas = await prisma.visaApplication.findMany({
    where: visasWhere,
    include: { client: true, payments: true },
    orderBy: { createdAt: "desc" },
  });

  // CALCULS FINANCIERS AVANCÉS
  let caTotal = 0;
  let caEnAttente = 0;
  let caVoyage = 0;
  let caVisa = 0;

  const transactions: {
    id: string;
    type: string;
    client: string;
    amount: number;
    status: string;
    date: Date;
  }[] = [];

  const paidBookingStatuses = ["CONFIRME", "CONFIRMED", "PAYE", "PAID", "VALIDE", "TERMINE"];
  const paidVisaStatuses = ["APPROUVE", "APPROVED", "PAYE", "PAID", "CONFIRME", "VALIDE", "ACCEPTE"];

  bookings.forEach((b) => {
    const price = b.offer?.price || 0;
    const paidAmount = b.payments.reduce((sum, p) => sum + p.amount, 0);
    const normStatus = normalizeStatus(b.status);

    if (paidAmount > 0) {
      caTotal += paidAmount;
      caVoyage += paidAmount;
      if (price > paidAmount) {
        caEnAttente += price - paidAmount;
      }
    } else if (paidBookingStatuses.includes(normStatus)) {
      caTotal += price;
      caVoyage += price;
    } else if (normStatus !== "ANNULE" && normStatus !== "CANCELLED") {
      caEnAttente += price;
    }

    transactions.push({
      id: b.id,
      type: "Voyage",
      client: `${b.client.firstName} ${b.client.lastName}`,
      amount: paidAmount > 0 ? paidAmount : price,
      status: b.status,
      date: b.createdAt,
    });
  });

  visas.forEach((v) => {
    const price = v.price || 0;
    const paidAmount = v.payments.reduce((sum, p) => sum + p.amount, 0);
    const normStatus = normalizeStatus(v.status);

    if (paidAmount > 0) {
      caTotal += paidAmount;
      caVisa += paidAmount;
      if (price > paidAmount) {
        caEnAttente += price - paidAmount;
      }
    } else if (paidVisaStatuses.includes(normStatus)) {
      caTotal += price;
      caVisa += price;
    } else if (normStatus !== "ANNULE" && normStatus !== "REFUSE") {
      caEnAttente += price;
    }

    transactions.push({
      id: v.id,
      type: "Visa",
      client: `${v.client.firstName} ${v.client.lastName}`,
      amount: paidAmount > 0 ? paidAmount : price,
      status: v.status,
      date: v.createdAt,
    });
  });

  transactions.sort((a, b) => b.date.getTime() - a.date.getTime());

  // Calcul des pourcentages exacts
  const pctVoyage = caTotal > 0 ? Math.round((caVoyage / caTotal) * 100) : 0;
  const pctVisa = caTotal > 0 ? 100 - pctVoyage : 0;

  return (
    <FinancesClient
      caTotal={caTotal}
      pctVoyage={pctVoyage}
      pctVisa={pctVisa}
      caEnAttente={caEnAttente}
      transactions={transactions}
      defaultDebut={sParams.dateDebut || ""}
      defaultFin={sParams.dateFin || ""}
    />
  );
}