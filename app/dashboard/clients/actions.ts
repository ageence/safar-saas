"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

export async function createClient(formData: FormData) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;

  if (!agencyId) {
    throw new Error("Non autorisé");
  }

  await prisma.client.create({
    data: {
      firstName: formData.get("firstName") as string,
      lastName: formData.get("lastName") as string,
      phone: formData.get("phone") as string,
      source: formData.get("source") as string,
      agencyId: agencyId,
    },
  });

  revalidatePath("/dashboard/clients");
}

export async function updateClientBookingAction(data: {
  clientId: string;
  bookingId?: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  passport?: string;
  nationality?: string;
  source?: string;
  notes?: string;
  bookingStatus?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return { success: false, error: "Non autorisé" };
    }

    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const phone = data.phone.trim();

    if (!firstName || !lastName || !phone) {
      return { success: false, error: "Nom, prénom et téléphone sont obligatoires." };
    }

    await prisma.client.updateMany({
      where: { id: data.clientId, agencyId },
      data: {
        firstName,
        lastName,
        phone,
        email: data.email?.trim() || null,
        passport: data.passport?.trim() || null,
        nationality: data.nationality?.trim() || null,
        source: data.source?.trim() || "AGENCE",
        notes: data.notes?.trim() || null,
      },
    });

    if (data.bookingId && data.bookingStatus) {
      await prisma.booking.updateMany({
        where: { id: data.bookingId, agencyId },
        data: { status: data.bookingStatus },
      });
    }

    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("updateClientBookingAction error:", err);
    return { success: false, error: err?.message || "Erreur lors de la modification." };
  }
}

export async function deleteClientBookingAction(data: {
  bookingId: string;
  clientId?: string;
  deleteClientAlso?: boolean;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return { success: false, error: "Non autorisé" };
    }

    if (data.deleteClientAlso && data.clientId) {
      await prisma.client.deleteMany({
        where: { id: data.clientId, agencyId },
      });
    } else {
      await prisma.booking.deleteMany({
        where: { id: data.bookingId, agencyId },
      });
    }

    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteClientBookingAction error:", err);
    return { success: false, error: err?.message || "Erreur lors de la suppression." };
  }
}