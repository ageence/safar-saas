"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function extractDocumentData(
  dataUrlEntry: FormDataEntryValue | null,
  fileEntry: FormDataEntryValue | null,
  fallbackName: string
): Promise<{ dataUrl: string; fileName: string } | null> {
  if (typeof dataUrlEntry === "string" && dataUrlEntry.startsWith("data:")) {
    return { dataUrl: dataUrlEntry, fileName: fallbackName };
  }

  if (fileEntry instanceof File && fileEntry.size > 0) {
    const buffer = await fileEntry.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");
    let mimeType = fileEntry.type;
    if (!mimeType || mimeType === "application/octet-stream") {
      const low = fileEntry.name.toLowerCase();
      if (low.endsWith(".pdf")) mimeType = "application/pdf";
      else if (low.endsWith(".png")) mimeType = "image/png";
      else if (low.endsWith(".webp")) mimeType = "image/webp";
      else mimeType = "image/jpeg";
    }
    return {
      dataUrl: `data:${mimeType};base64,${base64}`,
      fileName: fileEntry.name || fallbackName,
    };
  }

  return null;
}

export async function submitVisaApplication(
  agencyId: string,
  formData: FormData
) {
  try {
    const firstName = String(formData.get("firstName") || "").trim();
    const lastName = String(formData.get("lastName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const passport = String(formData.get("passport") || "").trim().toUpperCase();
    const country = String(formData.get("country") || "").trim() || "À définir";
    const visaType = String(formData.get("type") || "").trim() || "Touristique";
    const userNotes = String(formData.get("notes") || "").trim();

    if (!firstName || !lastName || !phone) {
      return {
        success: false,
        error: "Veuillez remplir tous les champs obligatoires.",
      };
    }

    const photoName = String(
      formData.get("photoName") || "photo-identite.jpg"
    ).trim();
    const passName = String(formData.get("passName") || "passeport.jpg").trim();

    const [photoData, passportData] = await Promise.all([
      extractDocumentData(
        formData.get("photoDataUrl"),
        formData.get("photoFile"),
        photoName
      ),
      extractDocumentData(
        formData.get("passportDataUrl"),
        formData.get("passportFile"),
        passName
      ),
    ]);

    let client = await prisma.client.findFirst({
      where: { phone, agencyId },
    });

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
    } else if (passport && client.passport !== passport) {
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
        country,
        type: visaType,
        notes: userNotes || "Demande soumise depuis la vitrine en ligne.",
        identityPhoto: photoData?.dataUrl || null,
      },
    });

    const docsToCreate: { name: string; fileUrl: string; visaId: string }[] = [];
    if (photoData?.dataUrl) {
      docsToCreate.push({
        name: `Photo d'identité (${photoName})`,
        fileUrl: photoData.dataUrl,
        visaId: visa.id,
      });
    }
    if (passportData?.dataUrl) {
      docsToCreate.push({
        name: `Copie du Passeport (${passName})`,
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
          title: "✈️ Nouvelle Demande Visa (Vitrine)",
          message: `${firstName} ${lastName} — ${country} (${visaType})${
            docsToCreate.length > 0
              ? ` • ${docsToCreate.length} document(s)`
              : ""
          }`,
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

    return {
      success: true,
      ref: visa.id.slice(-6).toUpperCase(),
      documentsSaved: docsToCreate.length,
    };
  } catch (error) {
    console.error("Erreur lors de la sauvegarde Visa :", error);
    return {
      success: false,
      error: "Une erreur est survenue lors de l'enregistrement.",
    };
  }
}