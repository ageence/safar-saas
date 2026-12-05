export const instant = false;

import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { formatAgencyAddress } from "@/lib/agency-address";
import { SuiviClient } from "./suivi-client";

export const metadata: Metadata = {
  title: "Suivi de Dossier en Ligne — Safar by Inventra Tech",
  description:
    "Consultez en temps réel l'avancement de votre dossier Visa, votre réservation Voyage ou Omra et votre solde.",
};

export default async function SuiviPage({
  searchParams,
}: {
  searchParams: Promise<{ agencyId?: string }>;
}) {
  const resolved = await searchParams;
  const agencyId = resolved?.agencyId?.trim() || undefined;

  let preloadedAgency: {
    id: string;
    name: string;
    phone: string | null;
    address: string;
  } | null = null;

  if (agencyId) {
    const found = await prisma.agency.findUnique({
      where: { id: agencyId },
      select: { id: true, name: true, phone: true, address: true },
    });
    if (found) {
      preloadedAgency = {
        id: found.id,
        name: found.name,
        phone: found.phone || null,
        address: formatAgencyAddress(found.address),
      };
    }
  }

  return <SuiviClient preloadedAgency={preloadedAgency} />;
}