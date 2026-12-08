"use server";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function fileToDataUrl(raw: FormDataEntryValue | null): Promise<{
  dataUrl: string;
  fileName: string;
} | null> {
  if (!raw || !(raw instanceof File) || raw.size === 0) return null;
  const buffer = await raw.arrayBuffer();
  const base64 = Buffer.from(buffer).toString("base64");

  let mimeType = raw.type;
  if (!mimeType || mimeType === "application/octet-stream") {
    const low = raw.name.toLowerCase();
    if (low.endsWith(".pdf")) mimeType = "application/pdf";
    else if (low.endsWith(".png")) mimeType = "image/png";
    else if (low.endsWith(".webp")) mimeType = "image/webp";
    else mimeType = "image/jpeg";
  }

  return {
    dataUrl: `data:${mimeType};base64,${base64}`,
    fileName: raw.name,
  };
}

export async function submitVisaApplication(
  agencyId: string,
  offerId: string,
  formData: FormData
) {
  try {
    const firstName = String(formData.get("firstName") || "").trim();
    const lastName = String(formData.get("lastName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const passport = String(formData.get("passport") || "").trim().toUpperCase();
    const country = String(formData.get("country") || "").trim();

    const occupation = String(formData.get("occupation") || "").trim();
    const visaHistory = String(formData.get("visaHistory") || "").trim();
    const userNotes = String(formData.get("notes") || "").trim();

    const finalNotes = `Profession: ${occupation}\nHistorique: ${visaHistory}\nRemarques: ${
      userNotes || "Aucune"
    }`;

    const [photoData, passportData] = await Promise.all([
      fileToDataUrl(formData.get("photoFile")),
      fileToDataUrl(formData.get("passportFile")),
    ]);

    let client = await prisma.client.findFirst({ where: { phone, agencyId } });
    if (!client) {
      client = await prisma.client.create({
        data: {
          firstName,
          lastName,
          phone,
          passport: passport || null,
          agencyId,
          source: "Plateforme Visa",
        },
      });
    } else if (passport && !client.passport) {
      await prisma.client.update({
        where: { id: client.id },
        data: { passport },
      });
    }

    const visa = await prisma.visaApplication.create({
      data: {
        clientId: client.id,
        agencyId,
        status: "EN_ATTENTE",
        country: country || "Non spécifié",
        type: "Touristique/Étude",
        notes: finalNotes,
        identityPhoto: photoData?.dataUrl || null,
      },
    });

    // Enregistrement des documents dans prisma.document pour qu'ils apparaissent dans /dashboard/visas/[id]
    const docsToCreate: { name: string; fileUrl: string; visaId: string }[] = [];
    if (photoData) {
      docsToCreate.push({
        name: `Photo d'identité (${photoData.fileName})`,
        fileUrl: photoData.dataUrl,
        visaId: visa.id,
      });
    }
    if (passportData) {
      docsToCreate.push({
        name: `Copie du Passeport (${passportData.fileName})`,
        fileUrl: passportData.dataUrl,
        visaId: visa.id,
      });
    }

    if (docsToCreate.length > 0) {
      await prisma.document.createMany({ data: docsToCreate });
    }

    try {
      await prisma.notification.create({
        data: {
          title: "✈️ Nouveau Dossier Visa",
          message: `${firstName} ${lastName} a soumis un dossier. (${visaHistory})`,
          type: "VISA",
          agencyId,
          link: `/dashboard/visas/${visa.id}`,
        },
      });
    } catch (notifErr) {
      console.error("Notification non créée :", notifErr);
    }

    revalidatePath("/dashboard/visas");
    revalidatePath(`/dashboard/visas/${visa.id}`);
    revalidatePath("/dashboard", "layout");

    return { success: true, ref: visa.id.slice(-6).toUpperCase() };
  } catch (error) {
    console.error("Erreur submitVisaApplication :", error);
    return { success: false, error: "Erreur serveur" };
  }
}