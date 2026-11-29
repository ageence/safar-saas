"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createDebtAction(data: {
  direction: "CLIENT_OWES" | "AGENCY_OWES";
  partyName: string;
  partyPhone?: string;
  clientId?: string;
  createNewClientIfMissing?: boolean;
  label: string;
  totalAmount: number;
  paidAmount: number;
  dueDate?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const totalAmount = Math.max(0, Number(data.totalAmount) || 0);
    const paidAmount = Math.max(0, Number(data.paidAmount) || 0);
    if (!data.partyName.trim() || !data.label.trim() || totalAmount <= 0) {
      return { success: false, error: "Nom, motif et montant total sont obligatoires." };
    }

    let linkedClientId = data.clientId || null;

    // Si c'est un client et qu'il n'est pas encore dans la table Client, on peut l'ajouter directement
    if (data.direction === "CLIENT_OWES" && !linkedClientId && data.createNewClientIfMissing) {
      const parts = data.partyName.trim().split(/\s+/);
      const lastName = parts[0] || data.partyName.trim();
      const firstName = parts.slice(1).join(" ") || "Client";

      const createdClient = await prisma.client.create({
        data: {
          firstName,
          lastName,
          phone: data.partyPhone?.trim() || "Non renseigné",
          source: "DETTE_DIRECTE",
          status: "ACTIF",
          agencyId,
        },
      });
      linkedClientId = createdClient.id;
    }

    const status =
      paidAmount >= totalAmount ? "SOLDE" : paidAmount > 0 ? "PARTIEL" : "EN_COURS";

    await prisma.debt.create({
      data: {
        direction: data.direction,
        partyName: data.partyName.trim(),
        partyPhone: data.partyPhone?.trim() || null,
        clientId: linkedClientId,
        label: data.label.trim(),
        totalAmount,
        paidAmount,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        status,
        agencyId,
      },
    });

    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/finances");
    return { success: true };
  } catch (error) {
    console.error("createDebtAction error:", error);
    return { success: false, error: "Erreur lors de l'enregistrement de la dette." };
  }
}

export async function addDebtPaymentAction(debtId: string, amount: number) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const addVal = Number(amount) || 0;
    if (addVal <= 0) return { success: false, error: "Montant invalide." };

    const debt = await prisma.debt.findFirst({
      where: { id: debtId, agencyId },
    });
    if (!debt) return { success: false, error: "Dette introuvable." };

    const newPaid = debt.paidAmount + addVal;
    const newStatus = newPaid >= debt.totalAmount ? "SOLDE" : "PARTIEL";

    await prisma.debt.update({
      where: { id: debt.id },
      data: {
        paidAmount: newPaid,
        status: newStatus,
      },
    });

    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    return { success: true };
  } catch (error) {
    console.error("addDebtPaymentAction error:", error);
    return { success: false, error: "Erreur lors de l'ajout du versement." };
  }
}

export async function recordInvoicePartialPaymentAction(invoiceId: string, amount: number) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const addVal = Number(amount) || 0;
    if (addVal <= 0) return { success: false, error: "Montant invalide." };

    const inv = await prisma.invoice.findFirst({
      where: { id: invoiceId, agencyId },
    });
    if (!inv) return { success: false, error: "Facture introuvable." };

    const newPaid = inv.paidAmount + addVal;
    const newStatus = newPaid >= inv.totalAmount ? "PAYEE" : "PARTIELLE";

    await prisma.invoice.update({
      where: { id: inv.id },
      data: { paidAmount: newPaid, status: newStatus },
    });

    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard/finances");
    return { success: true };
  } catch (error) {
    console.error("recordInvoicePartialPaymentAction error:", error);
    return { success: false, error: "Erreur mise à jour paiement." };
  }
}