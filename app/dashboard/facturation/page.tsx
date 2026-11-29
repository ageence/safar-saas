export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BillingClient } from "./billing-client";

export default async function FacturationPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [agency, clients, quotes, invoices, todayPayments, todayExpenses] = await Promise.all([
    prisma.agency.findUnique({ where: { id: agencyId } }),
    prisma.client.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, phone: true },
    }),
    prisma.quote.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.invoice.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { agencyId, createdAt: { gte: startOfToday } },
    }),
    prisma.expense.findMany({
      where: { agencyId, createdAt: { gte: startOfToday } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const todayPaymentsTotal = todayPayments.reduce((s, p) => s + p.amount, 0);
  const todayInvoicesPaidTotal = invoices
    .filter((inv) => new Date(inv.updatedAt) >= startOfToday)
    .reduce((s, inv) => s + inv.paidAmount, 0);
  const todayInflows = Math.max(todayPaymentsTotal, todayInvoicesPaidTotal);
  const todayOutflows = todayExpenses.reduce((s, e) => s + e.amount, 0);
  const todayNetCash = todayInflows - todayOutflows;

  return (
    <BillingClient
      agency={{
        name: agency?.name || "Agence de Voyage",
        phone: agency?.phone || null,
        address: agency?.address || null,
      }}
      clients={clients}
      quotes={quotes.map((q) => ({
        ...q,
        createdAt: q.createdAt.toISOString(),
        validUntil: q.validUntil ? q.validUntil.toISOString() : null,
      }))}
      invoices={invoices.map((inv) => ({
        ...inv,
        createdAt: inv.createdAt.toISOString(),
      }))}
      todayExpenses={todayExpenses.map((ex) => ({
        id: ex.id,
        amount: ex.amount,
        category: ex.category,
        description: ex.description,
        createdAt: ex.createdAt.toISOString(),
      }))}
      cashSummary={{
        todayInflows,
        todayOutflows,
        todayNetCash,
      }}
    />
  );
}