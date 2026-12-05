export const instant = false;

import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import {
  formatAgencyAddress,
  extractAgencySocials,
} from "@/lib/agency-address";
import { AgencyStorefrontClient } from "./agency-storefront-client";

export default async function AgencyStorefrontPage({
  params,
}: {
  params: Promise<{ agencyId: string }>;
}) {
  const { agencyId } = await params;

  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: {
      id: true,
      name: true,
      phone: true,
      address: true,
      users: {
        where: { role: "AGENCY_ADMIN" },
        select: { email: true },
        take: 1,
      },
    },
  });

  if (!agency) return notFound();

  const [offers, omraPrograms, visaOffers] = await Promise.all([
    prisma.offer.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.omraProgram.findMany({
      where: { agencyId, status: { not: "FERME" } },
      orderBy: { departureDate: "asc" },
    }),
    prisma.visaOffer.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const formattedOffers = offers.map((o) => ({
    id: o.id,
    title: o.title,
    destination: o.destination || "",
    price: Number(o.price) || 0,
    imageUrl: o.imageUrl || null,
    availableSeats: o.availableSeats ?? o.availableSpots ?? null,
    totalSpots: o.totalSeats ?? o.totalSpots ?? null,
    startDate: o.startDate ? new Date(o.startDate).toISOString() : null,
    endDate: o.endDate ? new Date(o.endDate).toISOString() : null,
  }));

  const formattedOmra = omraPrograms.map((p) => ({
    id: p.id,
    title: p.title,
    price: Number(p.price) || 0,
    departureDate: p.departureDate ? new Date(p.departureDate).toISOString() : null,
    returnDate: p.returnDate ? new Date(p.returnDate).toISOString() : null,
  }));

  const formattedVisas = visaOffers.map((v) => ({
    id: v.id,
    slug: v.slug,
    title: v.title,
    country: v.country || "Visa",
    price: 0,
    description: "",
  }));

  return (
    <AgencyStorefrontClient
      agency={{
        id: agency.id,
        name: agency.name,
        phone: agency.phone || null,
        email: agency.users[0]?.email || null,
        address: formatAgencyAddress(agency.address),
        socials: extractAgencySocials(agency.address),
      }}
      offers={formattedOffers}
      omraPrograms={formattedOmra}
      visaCampaigns={formattedVisas}
    />
  );
}