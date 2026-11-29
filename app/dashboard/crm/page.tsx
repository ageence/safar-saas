export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { CrmClient } from "./crm-client";

export default async function CrmPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  const [clients, notes, reminders] = await Promise.all([
    prisma.client.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, phone: true, status: true },
    }),
    prisma.clientNote.findMany({
      where: { agencyId },
      include: { client: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.clientReminder.findMany({
      where: { agencyId },
      include: { client: true },
      orderBy: [{ isDone: "asc" }, { dueAt: "asc" }],
      take: 100,
    }),
  ]);

  return (
    <CrmClient
      clients={clients}
      notes={notes.map((n) => ({
        id: n.id,
        type: n.type,
        summary: n.summary,
        outcome: n.outcome,
        createdAt: n.createdAt.toISOString(),
        clientName: `${n.client.firstName} ${n.client.lastName}`.trim(),
        clientPhone: n.client.phone,
      }))}
      reminders={reminders.map((r) => ({
        id: r.id,
        title: r.title,
        dueAt: r.dueAt.toISOString(),
        priority: r.priority,
        isDone: r.isDone,
        clientName: `${r.client.firstName} ${r.client.lastName}`.trim(),
        clientPhone: r.client.phone,
      }))}
    />
  );
}