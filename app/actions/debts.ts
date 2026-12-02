"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

function revalidateAllFinancePaths() {
  revalidatePath("/dashboard/dettes");
  revalidatePath("/dashboard/facturation");
  revalidatePath("/dashboard/finances");
  revalidatePath("/dashboard/omra");
  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/visas");
  revalidatePath("/dashboard");
}

async function safeCreatePayment(data: {
  amount: number;
  method: string;
  reference?: string | null;
  agencyId: string;
  bookingId?: string | null;
  visaId?: string | null;
  clientId?: string | null;
}) {
  try {
    await prisma.payment.create({ data });
  } catch {
    const { clientId: _ignored, ...fallbackData } = data;
    await prisma.payment.create({ data: fallbackData });
  }
}

async function safeLogActivity(payload: Parameters<typeof logActivity>[0]) {
  try {
    await logActivity(payload);
  } catch (err) {
    console.error("safeLogActivity error:", err);
  }
}

function buildCandidateIds(rawId: string): string[] {
  const trimmed = String(rawId || "").trim();
  const stripped = trimmed.replace(
    /^(booking|voyage|omra|visa|invoice|facture)[-_:/]/i,
    ""
  );
  return Array.from(new Set([trimmed, stripped].filter(Boolean)));
}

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
      return {
        success: false,
        error: "Nom, motif et montant total sont obligatoires.",
      };
    }

    let linkedClientId = data.clientId || null;

    if (
      data.direction === "CLIENT_OWES" &&
      !linkedClientId &&
      data.createNewClientIfMissing
    ) {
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
      paidAmount >= totalAmount
        ? "SOLDE"
        : paidAmount > 0
        ? "PARTIEL"
        : "EN_COURS";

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

    if (paidAmount > 0) {
      await safeCreatePayment({
        amount: paidAmount,
        method: "ESPECES",
        agencyId,
        clientId: linkedClientId,
      });
    }

    await safeLogActivity({
      action: "CREATE",
      module: "Dettes",
      targetLabel: `Dette (${data.direction === "CLIENT_OWES" ? "Client doit" : "Agence doit"}) : ${data.partyName.trim()}`,
      details: `${data.label.trim()} • Total : ${new Intl.NumberFormat("fr-DZ").format(totalAmount)} DA • Avance : ${new Intl.NumberFormat("fr-DZ").format(paidAmount)} DA`,
      link: "/dashboard/dettes",
    });

    revalidateAllFinancePaths();
    return { success: true };
  } catch (error: any) {
    console.error("createDebtAction error:", error);
    return {
      success: false,
      error: error?.message || "Erreur lors de l'enregistrement de la dette.",
    };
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
      data: { paidAmount: newPaid, status: newStatus },
    });

    await safeCreatePayment({
      amount: addVal,
      method: "ESPECES",
      agencyId,
      clientId: debt.clientId || null,
    });

    await safeLogActivity({
      action: "PAYMENT",
      module: "Dettes",
      targetLabel: `Versement dette : ${debt.partyName} (${debt.label})`,
      details: `+${new Intl.NumberFormat("fr-DZ").format(addVal)} DA • Statut : ${newStatus}`,
      link: "/dashboard/dettes",
    });

    revalidateAllFinancePaths();
    return { success: true };
  } catch (error: any) {
    console.error("addDebtPaymentAction error:", error);
    return {
      success: false,
      error: error?.message || "Erreur lors de l'ajout du versement.",
    };
  }
}

export async function payLinkedItemAction(
  source: string,
  rawId: string,
  amount: number
) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const addVal = Number(amount) || 0;
    if (!Number.isFinite(addVal) || addVal <= 0) {
      return { success: false, error: "Montant invalide." };
    }

    const candidateIds = buildCandidateIds(rawId);
    if (candidateIds.length === 0) {
      return { success: false, error: "Identifiant de dossier manquant." };
    }

    const normalizedSource = String(source || "").trim().toUpperCase();
    const isInvoice =
      normalizedSource === "INVOICE" || normalizedSource === "FACTURE";
    const isOmra =
      normalizedSource === "OMRA" || normalizedSource === "OMRA_BOOKING";
    const isBooking =
      normalizedSource === "BOOKING" ||
      normalizedSource === "VOYAGE" ||
      normalizedSource === "RESERVATION" ||
      normalizedSource === "OFFER";
    const isVisa =
      normalizedSource === "VISA" || normalizedSource === "VISA_APPLICATION";

    let targetDesc = `${normalizedSource || "DOSSIER"} #${candidateIds[0].slice(-6)}`;

    if (isInvoice) {
      const inv = await prisma.invoice.findFirst({
        where: { id: { in: candidateIds }, agencyId },
      });
      if (!inv) return { success: false, error: "Facture introuvable." };

      const newPaid = (inv.paidAmount || 0) + addVal;
      await prisma.invoice.update({
        where: { id: inv.id },
        data: {
          paidAmount: newPaid,
          status: newPaid >= inv.totalAmount ? "PAYEE" : "PARTIELLE",
        },
      });

      await safeCreatePayment({
        amount: addVal,
        method: "ESPECES",
        reference: inv.number,
        agencyId,
        clientId: inv.clientId || null,
      });

      targetDesc = `Facture ${inv.number} (${inv.clientName})`;
    } else if (isOmra) {
      const ob = await prisma.omraBooking.findFirst({
        where: { id: { in: candidateIds }, program: { agencyId } },
        include: { client: true, program: true },
      });
      if (!ob) {
        return { success: false, error: "Inscription Omra introuvable." };
      }

      await prisma.omraBooking.update({
        where: { id: ob.id },
        data: { paidAmount: (ob.paidAmount || 0) + addVal },
      });

      await safeCreatePayment({
        amount: addVal,
        method: "ESPECES",
        reference: ob.program?.title || "OMRA",
        agencyId,
        clientId: ob.clientId,
      });

      revalidatePath(`/dashboard/omra/${ob.programId}`);
      targetDesc = `Omra ${ob.program?.title || ""} (${ob.client?.firstName || ""} ${ob.client?.lastName || ""})`;
    } else if (isBooking) {
      const bk = await prisma.booking.findFirst({
        where: { id: { in: candidateIds }, agencyId },
        include: { client: true, offer: true, payments: true },
      });
      if (!bk) return { success: false, error: "Réservation introuvable." };

      await safeCreatePayment({
        amount: addVal,
        method: "ESPECES",
        agencyId,
        bookingId: bk.id,
        clientId: bk.clientId,
      });

      const prevPaid = bk.payments.reduce((s, p) => s + (p.amount || 0), 0);
      const totalPrice = bk.offer?.price || 0;
      if (totalPrice > 0 && prevPaid + addVal >= totalPrice) {
        await prisma.booking.update({
          where: { id: bk.id },
          data: { status: "PAYE" },
        });
      }

      revalidatePath(`/dashboard/clients/${bk.id}`);
      targetDesc = `Voyage ${bk.offer?.title || ""} (${bk.client?.firstName || ""} ${bk.client?.lastName || ""})`;
    } else if (isVisa) {
      const vs = await prisma.visaApplication.findFirst({
        where: { id: { in: candidateIds }, agencyId },
        include: { client: true },
      });
      if (!vs) return { success: false, error: "Dossier Visa introuvable." };

      await safeCreatePayment({
        amount: addVal,
        method: "ESPECES",
        agencyId,
        visaId: vs.id,
        clientId: vs.clientId,
      });

      revalidatePath(`/dashboard/visas/${vs.id}`);
      targetDesc = `Visa ${vs.country} (${vs.client?.firstName || ""} ${vs.client?.lastName || ""})`;
    } else {
      return {
        success: false,
        error: `Type de dossier non reconnu (${source || "vide"}).`,
      };
    }

    await safeLogActivity({
      action: "PAYMENT",
      module: "Dettes",
      targetLabel: `Encaissement dossier partiel : ${targetDesc}`,
      details: `+${new Intl.NumberFormat("fr-DZ").format(addVal)} DA encaissés`,
      link: "/dashboard/dettes",
    });

    revalidateAllFinancePaths();
    return { success: true };
  } catch (error: any) {
    console.error("payLinkedItemAction error:", error);
    return {
      success: false,
      error: error?.message || "Erreur lors de l'encaissement.",
    };
  }
}