import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import {
  formatAgencyAddress,
  extractAgencySocials,
} from "@/lib/agency-address";
import { StudioPromoClient } from "./studio-promo-client";

export default async function StudioPromoPage() {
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
        imageUrl: true,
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
        rooms: { select: { hotelName: true, city: true }, take: 1 },
      },
      orderBy: { departureDate: "desc" },
    }),
  ]);

  const items = [
    ...omraPrograms.map((p) => {
      const dep = new Date(p.departureDate).toLocaleDateString("fr-FR");
      const ret = new Date(p.returnDate).toLocaleDateString("fr-FR");
      return {
        id: `omra_${p.id}`,
        category: "OMRA" as const,
        title: p.title,
        destination: p.rooms[0]?.city
          ? `${p.rooms[0].city} • Makkah & Madinah`
          : "Makkah & Madinah",
        price: Number(p.price) || 0,
        dates: `Du ${dep} au ${ret}`,
        imageUrl: null as string | null,
        highlights: [
          p.rooms[0]?.hotelName
            ? `Hôtel ${p.rooms[0].hotelName}`
            : "Hôtels proches des Haramain",
          "Vol Aller / Retour + Visa Omra inclus",
          "Encadrement & Mourafiq expérimenté",
        ],
      };
    }),
    ...offers.map((o) => {
      const start = o.startDate
        ? new Date(o.startDate).toLocaleDateString("fr-FR")
        : "";
      const end = o.endDate
        ? new Date(o.endDate).toLocaleDateString("fr-FR")
        : "";
      return {
        id: `offer_${o.id}`,
        category: "VOYAGE" as const,
        title: o.title,
        destination: o.destination || "Voyage Organisé",
        price: Number(o.price) || 0,
        dates: start ? (end ? `Du ${start} au ${end}` : `Départ ${start}`) : "",
        imageUrl: o.imageUrl || null,
        highlights: [
          "Billet d'avion Aller / Retour",
          "Hôtel sélectionné avec petit-déjeuner",
          "Transferts & excursions guidées",
        ],
      };
    }),
  ];

  const socials = extractAgencySocials(agency?.address);

  return (
    <StudioPromoClient
      agency={{
        id: agency?.id || agencyId,
        name: agency?.name || "Agence de Voyage",
        phone: agency?.phone || "",
        address: formatAgencyAddress(agency?.address),
        socials,
      }}
      items={items}
    />
  );
}