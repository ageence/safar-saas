"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function submitVisaApplication(agencyId: string, formData: FormData) {
  try {
    const firstName = String(formData.get("firstName") || "").trim();
    const lastName = String(formData.get("lastName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const passport = String(formData.get("passport") || "").trim().toUpperCase();
    const country = String(formData.get("country") || "").trim() || "À définir";
    const visaType = String(formData.get("type") || "").trim() || "Touristique";
    const userNotes = String(formData.get("notes") || "").trim();

    if (!firstName || !lastName || !phone) {
      return { success: false, error: "Veuillez remplir tous les champs obligatoires." };
    }

    // 1. Cherche si le client existe déjà avec ce téléphone dans cette agence
    let client = await prisma.client.findFirst({
      where: { phone, agencyId },
    });

    // 2. Sinon on le crée (ou on complète son passeport s'il manquait)
    if (!client) {
      client = await prisma.client.create({
        data: {
          firstName,
          lastName,
          phone,
          passport: passport || null,
          agencyId,
          source: "Vitrine Web",
        },
      });
    } else if (passport && !client.passport) {
      await prisma.client.update({
        where: { id: client.id },
        data: { passport },
      });
    }

    // 3. Création du dossier Visa avec les champs exacts attendus par Prisma
    const visa = await prisma.visaApplication.create({
      data: {
        clientId: client.id,
        agencyId,
        status: "EN_ATTENTE",
        country,
        type: visaType,
        notes: userNotes || "Demande soumise depuis la vitrine en ligne.",
      },
    });

    // 4. Notification dashboard (isolée pour ne jamais bloquer la soumission)
    try {
      await prisma.notification.create({
        data: {
          title: "✈️ Nouvelle Demande Visa (Vitrine)",
          message: `${firstName} ${lastName} — ${country} (${visaType})`,
          type: "VISA",
          agencyId,
          link: `/dashboard/visas/${visa.id}`,
        },
      });
    } catch (notifErr) {
      console.error("Notification non créée :", notifErr);
    }

    revalidatePath("/dashboard/visas");
    revalidatePath("/dashboard", "layout");

    return { success: true, ref: visa.id.slice(-6).toUpperCase() };
  } catch (error) {
    console.error("Erreur lors de la sauvegarde Visa :", error);
    return { success: false, error: "Une erreur est survenue lors de l'enregistrement." };
  }
}