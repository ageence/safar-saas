"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function createOffer(formData: FormData) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) throw new Error("Non autorisé");

  const title = String(formData.get("title") || "").trim();
  const destination = String(formData.get("destination") || "").trim();
  const type = String(formData.get("type") || "VOYAGE");
  const price = parseFloat(String(formData.get("price") || "0")) || 0;
  const totalSeats = parseInt(String(formData.get("totalSeats") || "0"), 10) || 0;

  await prisma.offer.create({
    data: {
      title,
      destination,
      type,
      price,
      totalSeats,
      availableSeats: totalSeats,
      agencyId,
    },
  });

  await logActivity({
    action: "CREATE",
    module: "Voyages",
    targetLabel: `Nouveau voyage : ${title}`,
    details: `${destination} • ${new Intl.NumberFormat("fr-DZ").format(price)} DA • ${totalSeats} places`,
    link: "/dashboard/offres",
  });

  revalidatePath("/dashboard/offres");
}