import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { formatAgencyAddress } from "@/lib/agency-address";
import { DocumentsGeneratorClient } from "./documents-client";

export default async function OfficialDocumentsPage() {
  const session = await auth();
  const agencyId = (session?.user as any)?.agencyId as string | undefined;

  if (!agencyId) {
    return (
      <div className="p-10 text-center font-bold text-slate-600">
        Non autorisé.
      </div>
    );
  }

  const [agency, clients, offers, omraPrograms] = await Promise.all([
    prisma.agency.findUnique({
      where: { id: agencyId },
      select: { id: true, name: true, phone: true, address: true },
    }),
    prisma.client.findMany({
      where: { agencyId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        passport: true,
        nationality: true,
        birthDate: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.offer.findMany({
      where: { agencyId },
      select: {
        id: true,
        title: true,
        destination: true,
        price: true,
        startDate: true,
        endDate: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.omraProgram.findMany({
      where: { agencyId },
      select: {
        id: true,
        title: true,
        price: true,
        departureDate: true,
        returnDate: true,
        rooms: {
          select: {
            hotelName: true,
            city: true,
            type: true,
          },
          take: 1,
        },
      },
      orderBy: { departureDate: "desc" },
    }),
  ]);

  const formattedClients = clients.map((c) => ({
    id: c.id,
    firstName: c.firstName,
    lastName: c.lastName,
    phone: c.phone || "",
    passport: c.passport || "",
    nationality: c.nationality || "Algérienne",
    birthDate: c.birthDate ? new Date(c.birthDate).toISOString().slice(0, 10) : "",
  }));

  const formattedPrograms = [
    ...omraPrograms.map((p) => ({
      id: `omra_${p.id}`,
      kind: "OMRA" as const,
      title: p.title,
      destination: p.rooms[0]?.city ? `${p.rooms[0].city}, Arabie Saoudite` : "Makkah & Madinah",
      hotelName: p.rooms[0]?.hotelName || "",
      roomType: p.rooms[0]?.type || "QUADRUPLE",
      price: Number(p.price) || 0,
      startDate: new Date(p.departureDate).toISOString().slice(0, 10),
      endDate: new Date(p.returnDate).toISOString().slice(0, 10),
    })),
    ...offers.map((o) => ({
      id: `offer_${o.id}`,
      kind: "VOYAGE" as const,
      title: o.title,
      destination: o.destination || "",
      hotelName: "",
      roomType: "DOUBLE",
      price: Number(o.price) || 0,
      startDate: o.startDate ? new Date(o.startDate).toISOString().slice(0, 10) : "",
      endDate: o.endDate ? new Date(o.endDate).toISOString().slice(0, 10) : "",
    })),
  ];

  return (
    <DocumentsGeneratorClient
      agency={{
        id: agency?.id || agencyId,
        name: agency?.name || "Agence de Voyage",
        phone: agency?.phone || null,
        address: formatAgencyAddress(agency?.address),
      }}
      clients={formattedClients}
      programs={formattedPrograms}
    />
  );
}