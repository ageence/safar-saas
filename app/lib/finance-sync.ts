import prisma from "@/lib/prisma";

export type LinkedBalanceItem = {
  id: string;
  source: "BOOKING" | "OMRA" | "VISA" | "INVOICE" | "DEBT";
  sourceLabel: string;
  rawId: string;
  clientId: string | null;
  partyName: string;
  partyPhone: string;
  title: string;
  totalAmount: number;
  paidAmount: number;
  remaining: number;
  createdAt: string;
};

export async function getAgencyLinkedFinancials(agencyId: string) {
  const [clients, bookings, omraBookings, visas, invoices, debts, payments, expenses] =
    await Promise.all([
      prisma.client.findMany({
        where: { agencyId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
          passport: true,
          status: true,
        },
      }),
      prisma.booking.findMany({
        where: { agencyId },
        include: { client: true, offer: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.omraBooking.findMany({
        where: { program: { agencyId } },
        include: { client: true, program: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.visaApplication.findMany({
        where: { agencyId },
        include: { client: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.invoice.findMany({
        where: { agencyId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.debt.findMany({
        where: { agencyId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.payment.findMany({
        where: { agencyId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.expense.findMany({
        where: { agencyId },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  // Somme réelle des versements par bookingId et par visaId depuis la table Payment
  const paidByBookingId = new Map<string, number>();
  const paidByVisaId = new Map<string, number>();

  for (const p of payments as any[]) {
    const amt = Number(p.amount) || 0;
    if (amt <= 0) continue;
    if (p.bookingId) {
      paidByBookingId.set(p.bookingId, (paidByBookingId.get(p.bookingId) || 0) + amt);
    }
    if (p.visaId) {
      paidByVisaId.set(p.visaId, (paidByVisaId.get(p.visaId) || 0) + amt);
    }
  }

  const partialItems: LinkedBalanceItem[] = [];

  // 1. Réservations Voyages (Booking)
  for (const b of bookings as any[]) {
    const total = Number(b.totalPrice ?? b.offer?.price ?? 0) || 0;
    const paidFromPayments = paidByBookingId.get(b.id) || 0;
    const paid = paidFromPayments > 0 ? paidFromPayments : Number(b.paidAmount ?? b.deposit ?? 0) || 0;
    const remaining = Math.max(0, total - paid);
    if (remaining > 0) {
      partialItems.push({
        id: `booking-${b.id}`,
        source: "BOOKING",
        sourceLabel: "Voyage",
        rawId: b.id,
        clientId: b.clientId || null,
        partyName: `${b.client?.firstName || ""} ${b.client?.lastName || ""}`.trim() || "Client",
        partyPhone: b.client?.phone || "",
        title: b.offer?.title || b.destination || "Réservation Voyage",
        totalAmount: total,
        paidAmount: paid,
        remaining,
        createdAt: b.createdAt ? new Date(b.createdAt).toISOString() : new Date().toISOString(),
      });
    }
  }

  // 2. Réservations Omra (OmraBooking)
  for (const ob of omraBookings as any[]) {
    const total = Number(ob.totalPrice ?? ob.program?.price ?? 0) || 0;
    const paid = Number(ob.paidAmount ?? 0) || 0;
    const remaining = Math.max(0, total - paid);
    if (remaining > 0) {
      partialItems.push({
        id: `omra-${ob.id}`,
        source: "OMRA",
        sourceLabel: "Omra & Hajj",
        rawId: ob.id,
        clientId: ob.clientId || null,
        partyName: `${ob.client?.firstName || ""} ${ob.client?.lastName || ""}`.trim() || "Pèlerin",
        partyPhone: ob.client?.phone || "",
        title: ob.program?.title || "Programme Omra",
        totalAmount: total,
        paidAmount: paid,
        remaining,
        createdAt: ob.createdAt ? new Date(ob.createdAt).toISOString() : new Date().toISOString(),
      });
    }
  }

  // 3. Dossiers Visa (VisaApplication)
  for (const v of visas as any[]) {
    const total = Number(v.price ?? v.totalAmount ?? 0) || 0;
    const paidFromPayments = paidByVisaId.get(v.id) || 0;
    const paid = paidFromPayments > 0 ? paidFromPayments : Number(v.paidAmount ?? 0) || 0;
    const remaining = Math.max(0, total - paid);
    if (remaining > 0) {
      partialItems.push({
        id: `visa-${v.id}`,
        source: "VISA",
        sourceLabel: "Visa",
        rawId: v.id,
        clientId: v.clientId || null,
        partyName: `${v.client?.firstName || ""} ${v.client?.lastName || ""}`.trim() || "Client",
        partyPhone: v.client?.phone || "",
        title: `Visa ${v.country || v.type || ""}`.trim(),
        totalAmount: total,
        paidAmount: paid,
        remaining,
        createdAt: v.createdAt ? new Date(v.createdAt).toISOString() : new Date().toISOString(),
      });
    }
  }

  // 4. Factures (Invoice)
  for (const inv of invoices as any[]) {
    const total = Number(inv.totalAmount ?? 0) || 0;
    const paid = Number(inv.paidAmount ?? 0) || 0;
    const remaining = Math.max(0, total - paid);
    if (remaining > 0) {
      partialItems.push({
        id: `invoice-${inv.id}`,
        source: "INVOICE",
        sourceLabel: "Facture",
        rawId: inv.id,
        clientId: inv.clientId || null,
        partyName: inv.clientName || "Client",
        partyPhone: inv.clientPhone || "",
        title: `${inv.number} — ${inv.subject}`,
        totalAmount: total,
        paidAmount: paid,
        remaining,
        createdAt: inv.createdAt ? new Date(inv.createdAt).toISOString() : new Date().toISOString(),
      });
    }
  }

  const serializedDebts = (debts as any[]).map((d) => ({
    ...d,
    remaining: Math.max(0, (Number(d.totalAmount) || 0) - (Number(d.paidAmount) || 0)),
    dueDate: d.dueDate ? new Date(d.dueDate).toISOString() : null,
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
  }));

  return {
    clients,
    debts: serializedDebts,
    partialItems,
    payments,
    expenses,
  };
}