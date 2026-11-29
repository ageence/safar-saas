export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { DebtsClient } from "./debts-client";

export default async function DettesPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  let clients: { id: string; firstName: string; lastName: string; phone: string }[] = [];
  let serializedDebts: any[] = [];
  let partialOmraClients: any[] = [];
  let partialInvoices: any[] = [];

  try {
    clients = await prisma.client.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, phone: true },
    });
  } catch (e) {
    console.error("DettesPage clients error:", e);
  }

  try {
    const debts = await prisma.debt.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    });

    serializedDebts = debts.map((d) => ({
      ...d,
      remaining: Math.max(0, (d.totalAmount || 0) - (d.paidAmount || 0)),
      dueDate: d.dueDate ? d.dueDate.toISOString() : null,
      createdAt: d.createdAt ? d.createdAt.toISOString() : new Date().toISOString(),
    }));
  } catch (e) {
    console.error("DettesPage debt table error:", e);
  }

  try {
    const omraBookings = await prisma.omraBooking.findMany({
      where: { program: { agencyId } },
      include: { client: true, program: true },
      orderBy: { createdAt: "desc" },
    });

    partialOmraClients = omraBookings
      .filter((b) => (b.totalPrice || 0) > (b.paidAmount || 0))
      .map((b) => ({
        id: `omra-${b.id}`,
        sourceType: "OMRA",
        partyName: `${b.client?.firstName || ""} ${b.client?.lastName || ""}`.trim() || "Client",
        partyPhone: b.client?.phone || "",
        label: `Omra — ${b.program?.title || "Programme"}`,
        totalAmount: b.totalPrice || 0,
        paidAmount: b.paidAmount || 0,
        remaining: Math.max(0, (b.totalPrice || 0) - (b.paidAmount || 0)),
        createdAt: b.createdAt ? b.createdAt.toISOString() : new Date().toISOString(),
      }));
  } catch (e) {
    console.error("DettesPage omra error:", e);
  }

  try {
    const invoices = await prisma.invoice.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    });

    partialInvoices = invoices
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
        createdAt: inv.createdAt ? inv.createdAt.toISOString() : new Date().toISOString(),
      }));
  } catch (e) {
    console.error("DettesPage invoice error:", e);
  }

  return (
    <DebtsClient
      clients={clients}
      debts={serializedDebts}
      partialOmraClients={partialOmraClients}
      partialInvoices={partialInvoices}
    />
  );
}