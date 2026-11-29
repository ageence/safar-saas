"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function saveClientFromPassport(data: {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  passport: string;
  birthDate?: string;
  passportExpiry?: string;
  nationality?: string;
  notes?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return { success: false, error: "Session invalide." };
    }

    if (!data.firstName.trim() || !data.lastName.trim() || !data.phone.trim()) {
      return { success: false, error: "Nom, prénom et téléphone sont obligatoires." };
    }

    const birthDate =
      data.birthDate && !isNaN(Date.parse(data.birthDate)) ? new Date(data.birthDate) : null;
    const passportExpiry =
      data.passportExpiry && !isNaN(Date.parse(data.passportExpiry))
        ? new Date(data.passportExpiry)
        : null;

    const cleanPassport = data.passport.trim().toUpperCase();

    const existing = cleanPassport
      ? await prisma.client.findFirst({
          where: { agencyId, passport: cleanPassport },
        })
      : null;

    if (existing) {
      await prisma.client.update({
        where: { id: existing.id },
        data: {
          firstName: data.firstName.trim().toUpperCase(),
          lastName: data.lastName.trim().toUpperCase(),
          phone: data.phone.trim(),
          email: data.email?.trim() || existing.email,
          birthDate: birthDate ?? existing.birthDate,
          passportExpiry: passportExpiry ?? existing.passportExpiry,
          nationality: data.nationality?.trim() || existing.nationality,
          notes: data.notes?.trim() || existing.notes,
        },
      });
      revalidatePath("/dashboard/clients");
      return { success: true, mode: "updated" };
    }

    await prisma.client.create({
      data: {
        firstName: data.firstName.trim().toUpperCase(),
        lastName: data.lastName.trim().toUpperCase(),
        phone: data.phone.trim(),
        email: data.email?.trim() || null,
        passport: cleanPassport || null,
        birthDate,
        passportExpiry,
        nationality: data.nationality?.trim() || null,
        notes: data.notes?.trim() || "Scanné via Passport OCR (Groq)",
        source: "PASSPORT_OCR",
        status: "ACTIF",
        agencyId,
      },
    });

    revalidatePath("/dashboard/clients");
    return { success: true, mode: "created" };
  } catch (error) {
    console.error("saveClientFromPassport error:", error);
    return { success: false, error: "Erreur lors de l'enregistrement du client." };
  }
}