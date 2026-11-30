"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

export async function createVisaApplication(formData: FormData) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) throw new Error("Non autorisé");

  const appointmentDateStr = formData.get("appointmentDate") as string;
  const appointmentDate = appointmentDateStr ? new Date(appointmentDateStr) : null;

  await prisma.visaApplication.create({
    data: {
      agencyId,
      clientId: formData.get("clientId") as string,
      country: formData.get("country") as string,
      status: formData.get("status") as string,
      notes: formData.get("missingDocs") as string,
      appointmentDate,
    },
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

    await prisma.visaApplication.updateMany({
      where: { id: data.visaId, agencyId },
      data: {
        country,
        type: data.type.trim() || "Touristique",
        price: Math.max(0, Number(data.price) || 0),
        status: data.status || "EN_ATTENTE",
        appointmentDate: data.appointmentDate ? new Date(data.appointmentDate) : null,
        appointmentLink: data.appointmentLink?.trim() || null,
        notes: data.notes?.trim() || null,
      },
    });

    revalidatePath("/dashboard/visas");
    revalidatePath(`/dashboard/visas/${data.visaId}`);
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("updateVisaApplicationAction error:", err);
    return { success: false, error: err?.message || "Erreur lors de la modification." };
  }
}

export async function deleteVisaApplicationAction(visaId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    await prisma.visaApplication.deleteMany({
      where: { id: visaId, agencyId },
    });

    revalidatePath("/dashboard/visas");
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteVisaApplicationAction error:", err);
    return { success: false, error: err?.message || "Erreur lors de la suppression." };
  }
}