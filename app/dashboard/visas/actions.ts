"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function createVisaApplication(formData: FormData) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) throw new Error("Non autorisé");

  const clientId = String(formData.get("clientId") || "");
  const country = String(formData.get("country") || "").trim();
  const status = String(formData.get("status") || "EN_ATTENTE");
  const notes = String(formData.get("missingDocs") || "").trim();
  const appointmentDateStr = formData.get("appointmentDate") as string;
  const appointmentDate = appointmentDateStr ? new Date(appointmentDateStr) : null;

  const client = await prisma.client.findFirst({
    where: { id: clientId, agencyId },
    select: { firstName: true, lastName: true },
  });

  await prisma.visaApplication.create({
    data: {
      agencyId,
      clientId,
      country,
      status,
      notes,
      appointmentDate,
    },
  });

  await logActivity({
    action: "CREATE",
    module: "Visas",
    targetLabel: `Dossier Visa ${country} — ${client ? `${client.firstName} ${client.lastName}` : "Client"}`,
    details: `Statut : ${status}${appointmentDateStr ? ` • RDV : ${appointmentDateStr}` : ""}`,
    link: "/dashboard/visas",
  });

  revalidatePath("/dashboard/visas");
}

export async function updateVisaApplicationAction(data: {
  visaId: string;
  country: string;
  type: string;
  price: number;
  status: string;
  appointmentDate?: string;
  appointmentLink?: string;
  notes?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const country = data.country.trim();
    if (!country) {
      return { success: false, error: "Le pays de destination est obligatoire." };
    }

    const existing = await prisma.visaApplication.findFirst({
      where: { id: data.visaId, agencyId },
      include: { client: { select: { firstName: true, lastName: true } } },
    });

    await prisma.visaApplication.updateMany({
      where: { id: data.visaId, agencyId },
      data: {
        country,
        type: data.type.trim() || "Touristique",
        price: Math.max(0, Number(data.price) || 0),
        status: data.status || "EN_ATTENTE",
        appointmentDate: data.appointmentDate
          ? new Date(data.appointmentDate)
          : null,
        appointmentLink: data.appointmentLink?.trim() || null,
        notes: data.notes?.trim() || null,
      },
    });

    await logActivity({
      action: "UPDATE",
      module: "Visas",
      targetLabel: `Visa ${country} modifié — ${existing?.client ? `${existing.client.firstName} ${existing.client.lastName}` : "Client"}`,
      details: `Statut : ${data.status || "EN_ATTENTE"} • Tarif : ${new Intl.NumberFormat("fr-DZ").format(Math.max(0, Number(data.price) || 0))} DA`,
      link: `/dashboard/visas/${data.visaId}`,
    });

    revalidatePath("/dashboard/visas");
    revalidatePath(`/dashboard/visas/${data.visaId}`);
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("updateVisaApplicationAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la modification.",
    };
  }
}

export async function deleteVisaApplicationAction(visaId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const existing = await prisma.visaApplication.findFirst({
      where: { id: visaId, agencyId },
      include: { client: { select: { firstName: true, lastName: true } } },
    });

    await prisma.visaApplication.deleteMany({
      where: { id: visaId, agencyId },
    });

    if (existing) {
      await logActivity({
        action: "DELETE",
        module: "Visas",
        targetLabel: `Dossier Visa ${existing.country} supprimé`,
        details: existing.client
          ? `Client : ${existing.client.firstName} ${existing.client.lastName}`
          : undefined,
        link: "/dashboard/visas",
      });
    }

    revalidatePath("/dashboard/visas");
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteVisaApplicationAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la suppression.",
    };
  }
}