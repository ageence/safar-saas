export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { InteractiveToolsClient } from "./interactive-tools-client";

export default async function OutilsPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  let agencyName = "Agence de Voyage";
  let serializedPrograms: any[] = [];
  let clients: any[] = [];

  try {
    const [agency, programs, rawClients] = await Promise.all([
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

    agencyName = agency?.name || "Agence de Voyage";
    clients = rawClients;

    serializedPrograms = programs.map((p) => ({
      id: p.id,
      title: p.title,
      departureDate: p.departureDate.toISOString(),
      buses: (p.buses || []).map((b) => ({
        id: b.id,
        name: b.name,
        capacity: b.capacity || 49,
      })),
      bookings: (p.bookings || []).map((bk: any) => ({
        id: bk.id,
        busId: bk.busId,
        seatNumber: bk.seatNumber ?? null,
        totalPrice: bk.totalPrice || 0,
        paidAmount: bk.paidAmount || 0,
        visaStatus: bk.visaStatus || "EN_ATTENTE",
        clientName: `${bk.client?.firstName || ""} ${bk.client?.lastName || ""}`.trim() || "Pèlerin",
        clientPhone: bk.client?.phone || "",
      })),
    }));
  } catch (err) {
    console.error("OutilsPage error:", err);
  }

  return (
    <InteractiveToolsClient
      agencyName={agencyName}
      programs={serializedPrograms}
      clients={clients}
    />
  );
}