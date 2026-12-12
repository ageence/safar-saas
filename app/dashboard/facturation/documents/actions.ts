"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export async function publishOfficialDocumentAction(input: {
  reference: string;
  docKind: "VOUCHER" | "ATTESTATION" | "CONTRAT";
  pdfLang: "fr" | "en" | "ar";
  clientName: string;
  clientPhone?: string;
  htmlContent: string;
}) {
  try {
    const session = await auth();
    const agencyId = (session?.user as any)?.agencyId as string | undefined;

    if (!agencyId) {
      return { success: false, error: "Session expirée. Veuillez vous reconnecter." };
    }

    const baseRef = String(input.reference || "")
      .trim()
      .replace(/[^a-zA-Z0-9-_]+/g, "-")
      .slice(0, 40);

    if (!baseRef || !input.htmlContent) {
      return { success: false, error: "Document incomplet." };
    }

    let finalRef = baseRef;
    const existing = await prisma.officialDocument.findUnique({
      where: { reference: finalRef },
      select: { id: true, agencyId: true },
    });

    // Si une autre agence utilise déjà la même référence, on génère un suffixe unique
    if (existing && existing.agencyId !== agencyId) {
      finalRef = `${baseRef}-${Math.floor(100 + Math.random() * 900)}`;
    }

    await prisma.officialDocument.upsert({
      where: { reference: finalRef },
      update: {
        docKind: input.docKind,
        pdfLang: input.pdfLang,
        clientName: input.clientName.trim() || "Client",
        clientPhone: input.clientPhone?.trim() || null,
        htmlContent: input.htmlContent,
      },
      create: {
        reference: finalRef,
        agencyId,
        docKind: input.docKind,
        pdfLang: input.pdfLang,
        clientName: input.clientName.trim() || "Client",
        clientPhone: input.clientPhone?.trim() || null,
        htmlContent: input.htmlContent,
      },
    });

    return {
      success: true,
      reference: finalRef,
      publicPath: `/doc/${encodeURIComponent(finalRef)}`,
    };
  } catch (error) {
    console.error("Erreur publishOfficialDocumentAction:", error);
    return {
      success: false,
      error: "Impossible d'enregistrer le document en ligne.",
    };
  }
}