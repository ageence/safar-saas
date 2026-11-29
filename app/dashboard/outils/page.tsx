export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { InteractiveToolsClient } from "./interactive-tools-client";

export default async function OutilsPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  const [agency, programs, clients] = await Promise.all([
    prisma.agency.findUnique({ where: { id: agencyId } }),
    prisma.omraProgram.findMany({
      where: { agencyId },
      orderBy: { departureDate: "desc" },
      include: {
        buses: { orderBy: { name: "asc" } },
        bookings: {
          include: { client: true, bus: true },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    prisma.client.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, phone: true },
    }),
  ]);

  const serializedPrograms = programs.map((p) => ({
    id: p.id,
    title: p.title,
    departureDate: p.departureDate.toISOString(),
    buses: p.buses.map((b) => ({
      id: b.id,
      name: b.name,
      capacity: b.capacity,
    })),
    bookings: p.bookings.map((bk) => ({
      id: bk.id,
      busId: bk.busId,
      seatNumber: bk.seatNumber,
      totalPrice: bk.totalPrice,
      paidAmount: bk.paidAmount,
      visaStatus: bk.visaStatus,
      clientName: `${bk.client.firstName} ${bk.client.lastName}`.trim(),
      clientPhone: bk.client.phone,
    })),
  }));

  return (
    <InteractiveToolsClient
      agencyName={agency?.name || "Agence de Voyage"}
      programs={serializedPrograms}
      clients={clients}
    />
  );
}