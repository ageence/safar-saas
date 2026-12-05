import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { formatAgencyAddress } from "@/lib/agency-address";
import { RentabiliteClient } from "./rentabilite-client";

export default async function RentabilitePage() {
  const session = await auth();
  const agencyId = (session?.user as any)?.agencyId as string | undefined;

  if (!agencyId) {
    return (
      <div className="p-10 text-center font-bold text-slate-600">
        Non autorisé.
      </div>
    );
  }

  const [agency, offers, omraPrograms] = await Promise.all([
    prisma.agency.findUnique({
      where: { id: agencyId },
      select: { id: true, name: true, phone: true, address: true },
    }),
    prisma.offer.findMany({
      where: { agencyId },
      select: {
        id: true,
        title: true,
        destination: true,
        price: true,
        totalSeats: true,
        totalSpots: true,
        bookings: { select: { id: true } },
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
        bookings: { select: { id: true } },
      },
      orderBy: { departureDate: "desc" },
    }),
  ]);

  const formattedOffers = offers.map((o) => ({
    id: o.id,
    kind: "VOYAGE" as const,
    title: o.title,
    subtitle: o.destination || "Voyage organisé",
    sellingPrice: Number(o.price) || 0,
    bookedCount: o.bookings.length,
    capacity: o.totalSeats || o.totalSpots || Math.max(20, o.bookings.length),
  }));

  const formattedOmra = omraPrograms.map((p) => ({
    id: p.id,
    kind: "OMRA" as const,
    title: p.title,
    subtitle: `Départ ${new Date(p.departureDate).toLocaleDateString("fr-FR")}`,
    sellingPrice: Number(p.price) || 0,
    bookedCount: p.bookings.length,
    capacity: Math.max(30, p.bookings.length),
  }));

  return (
    <RentabiliteClient
      agency={{
        id: agency?.id || agencyId,
        name: agency?.name || "Agence",
        phone: agency?.phone || null,
        address: formatAgencyAddress(agency?.address),
      }}
      programs={[...formattedOmra, ...formattedOffers]}
    />
  );
}