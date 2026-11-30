"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import {
  parseAgencyAddressMeta,
  serializeAgencyMeta,
} from "@/lib/agency-license-meta";
import { logActivity } from "@/lib/audit-log";

export async function updateAgency(formData: FormData) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) throw new Error("Non autorisé");

  const nextName = String(formData.get("name") || "").trim();
  const nextPhone = String(formData.get("phone") || "").trim();
  const nextLocation = String(formData.get("address") || "").trim();

  const existing = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: { id: true, name: true, address: true, createdAt: true },
  });
  if (!existing) throw new Error("Agence introuvable");

  // Préserve intact le JSON de licence /owner tout en mettant à jour l'adresse physique (location)
  let nextAddressValue: string | null = nextLocation || null;
  if (existing.address && existing.address.trim().startsWith("{")) {
    const currentMeta = parseAgencyAddressMeta(
      existing.address,
      existing.id,
      existing.createdAt
    );
    nextAddressValue = serializeAgencyMeta({
      ...currentMeta,
      location: nextLocation,
    });
  }

  await prisma.agency.update({
    where: { id: agencyId },
    data: {
      name: nextName || existing.name,
      phone: nextPhone || null,
      address: nextAddressValue,
    },
  });

  await logActivity({
    action: "UPDATE",
    module: "Paramètres",
    targetLabel: `Profil agence mis à jour : ${nextName || existing.name}`,
    details: `Tél : ${nextPhone || "—"} • Adresse : ${nextLocation || "—"}`,
    link: "/dashboard/parametres",
  });

  revalidatePath("/dashboard/parametres");
  revalidatePath("/dashboard/facturation");
  revalidatePath("/dashboard/marketplace");
}