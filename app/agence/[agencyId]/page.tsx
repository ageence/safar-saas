export const instant = false;

import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import { formatAgencyAddress } from "@/lib/agency-address";
import { AgencyStorefrontClient } from "./agency-storefront-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ agencyId: string }>;
}): Promise<Metadata> {
  const { agencyId } = await params;
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: { name: true, address: true },
  });

  if (!agency) {
    return { title: "Agence introuvable — Safar by Inventra Tech" };
  }

  const cleanAddr = formatAgencyAddress(agency.address);
  return {
    title: `${agency.name} — Voyages, Omra & Visas`,
    description: `Découvrez les offres voyages, programmes Omra & Hajj et services Visas de ${agency.name}${
      cleanAddr ? ` (${cleanAddr})` : ""
    }. Propulsé par Safar by Inventra Tech.`,
  };
}

async function fetchVisaCampaignsSafe(agencyId: string) {
  const db = prisma as any;
  const candidates = ["visaOffer", "visaCampaign"];
  for (const modelName of candidates) {
    if (db[modelName]?.findMany) {
      try {
        const rows = await db[modelName].findMany({
          where: { agencyId },
        });
        if (Array.isArray(rows)) {
          return rows.map((v: any) => ({
            id: String(v.id),
            slug: String(v.slug || ""),
            title: String(v.title || v.country || "Service Visa"),
            country: String(v.country || ""),
            price: Number(v.price) || 0,
            description: v.description ? String(v.description) : "",
          }));
        }
      } catch {
        // Ignore si le modèle porte un autre nom
      }
    }
  }
  return [];
}

export default async function AgencyStorefrontPage({
  params,
}: {
  params: Promise<{ agencyId: string }>;
}) {
  const { agencyId } = await params;

  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
  });

  if (!agency) return notFound();

  const [rawOffers, rawOmraPrograms, visaCampaigns] = await Promise.all([
    prisma.offer.findMany({
      where: { agencyId: agency.id },
    }),
    prisma.omraProgram.findMany({
      where: { agencyId: agency.id },
      orderBy: { departureDate: "asc" },
    }),
    fetchVisaCampaignsSafe(agency.id),
  ]);

  const offers = (rawOffers as any[])
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    })
    .map((o) => ({
      id: String(o.id),
      title: String(o.title || "Offre Voyage"),
      destination: String(o.destination || ""),
      price: Number(o.price) || 0,
      imageUrl: o.imageUrl ? String(o.imageUrl) : null,
      availableSeats:
        typeof o.availableSeats === "number"
          ? o.availableSeats
          : typeof o.availableSpots === "number"
          ? o.availableSpots
          : null,
      totalSpots: typeof o.totalSpots === "number" ? o.totalSpots : null,
      startDate: o.startDate ? new Date(o.startDate).toISOString() : null,
      endDate: o.endDate ? new Date(o.endDate).toISOString() : null,
    }));

  const omraPrograms = (rawOmraPrograms as any[]).map((p) => ({
    id: String(p.id),
    title: String(p.title || "Programme Omra"),
    price: Number(p.price) || 0,
    departureDate: p.departureDate ? new Date(p.departureDate).toISOString() : null,
    returnDate: p.returnDate ? new Date(p.returnDate).toISOString() : null,
  }));

  const agencyAny = agency as any;

  return (
    <AgencyStorefrontClient
      agency={{
        id: agency.id,
        name: agency.name,
        phone: agency.phone || null,
        email: agencyAny.email ? String(agencyAny.email) : null,
        address: formatAgencyAddress(agency.address),
      }}
      offers={offers}
      omraPrograms={omraPrograms}
      visaCampaigns={visaCampaigns.filter((v) => v.slug)}
    />
  );
}