export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { DebtsClient } from "./debts-client";

export default async function DettesPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  const [clients, debts, omraBookings, invoices] = await Promise.all([
    prisma.client.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, phone: true },
    }),
    prisma.debt.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.omraBooking.findMany({
      where: { program: { agencyId } },
      include: { client: true, program: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.invoice.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Clients Omra ayant un reste à payer (paiement partiel ou non soldé)
  const partialOmraClients = omraBookings
    .filter((b) => (b.totalPrice || 0) > (b.paidAmount || 0))
    .map((b) => ({
      id: `omra-${b.id}`,
      sourceType: "OMRA",
      partyName: `${b.client.firstName} ${b.client.lastName}`,
      partyPhone: b.client.phone,
      label: `Omra — ${b.program.title}`,
      totalAmount: b.totalPrice || 0,
      paidAmount: b.paidAmount || 0,
      remaining: Math.max(0, (b.totalPrice || 0) - (b.paidAmount || 0)),
      createdAt: b.createdAt.toISOString(),
    }));

  // Factures ayant un reste à payer
  const partialInvoices = invoices
    .filter((inv) => (inv.totalAmount || 0) > (inv.paidAmount || 0))
    .map((inv) => ({
      id: inv.id,
      rawInvoiceId: inv.id,
      sourceType: "INVOICE",
      partyName: inv.clientName,
      partyPhone: inv.clientPhone || "",
      label: `${inv.number} — ${inv.subject}`,
      totalAmount: inv.totalAmount || 0,
      paidAmount: inv.paidAmount || 0,
      remaining: Math.max(0, (inv.totalAmount || 0) - (inv.paidAmount || 0)),
      createdAt: inv.createdAt.toISOString(),
    }));

  const serializedDebts = debts.map((d) => ({
    ...d,
    remaining: Math.max(0, d.totalAmount - d.paidAmount),
    dueDate: d.dueDate ? d.dueDate.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
  }));

  return (
    <DebtsClient
      clients={clients}
      debts={serializedDebts}
      partialOmraClients={partialOmraClients}
      partialInvoices={partialInvoices}
    />
  );
}