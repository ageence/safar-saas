"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export type LineItem = {
  label: string;
  qty: number;
  unitPrice: number;
};

function computeTotal(items: LineItem[]) {
  return items.reduce((sum, item) => {
    const qty = Number(item.qty) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    return sum + qty * unitPrice;
  }, 0);
}

async function generateNextNumber(prefix: "DEV" | "FAC") {
  const year = new Date().getFullYear();
  const count =
    prefix === "DEV" ? await prisma.quote.count() : await prisma.invoice.count();
  const seq = String(count + 1).padStart(4, "0");
  return `${prefix}-${year}-${seq}`;
}

export async function createQuoteAction(data: {
  clientName: string;
  clientPhone?: string;
  clientId?: string;
  subject: string;
  items: LineItem[];
  validUntil?: string;
  notes?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const validItems = data.items.filter((i) => i.label.trim().length > 0);
    if (validItems.length === 0) {
      return { success: false, error: "Ajoute au moins une ligne au devis." };
    }

    const totalAmount = computeTotal(validItems);
    const number = await generateNextNumber("DEV");

    const quote = await prisma.quote.create({
      data: {
        number,
        clientName: data.clientName.trim(),
        clientPhone: data.clientPhone?.trim() || null,
        clientId: data.clientId || null,
        subject: data.subject.trim(),
        itemsJson: JSON.stringify(validItems),
        totalAmount,
        status: "ENVOYE",
        validUntil: data.validUntil ? new Date(data.validUntil) : null,
        notes: data.notes?.trim() || null,
        agencyId,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Facturation",
      targetLabel: `Devis ${number} — ${quote.clientName}`,
      details: `${quote.subject} • Total : ${new Intl.NumberFormat("fr-DZ").format(totalAmount)} DA`,
      link: "/dashboard/facturation",
    });

    revalidatePath("/dashboard/facturation");
    return { success: true, quoteId: quote.id };
  } catch (error) {
    console.error("createQuoteAction error:", error);
    return { success: false, error: "Erreur lors de la création du devis." };
  }
}

export async function createInvoiceAction(data: {
  docType?: "FACTURE" | "RECU" | "CONTRAT";
  clientName: string;
  clientPhone?: string;
  clientId?: string;
  subject: string;
  items: LineItem[];
  paidAmount: number;
  notes?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const validItems = data.items.filter((i) => i.label.trim().length > 0);
    if (validItems.length === 0) {
      return { success: false, error: "Ajoute au moins une ligne à la facture." };
    }

    const totalAmount = computeTotal(validItems);
    const paidAmount = Math.max(0, Number(data.paidAmount) || 0);
    const status =
      paidAmount >= totalAmount && totalAmount > 0
        ? "PAYEE"
        : paidAmount > 0
        ? "PARTIELLE"
        : "IMPAYEE";

    const number = await generateNextNumber("FAC");

    const invoice = await prisma.invoice.create({
      data: {
        number,
        docType: data.docType || "FACTURE",
        clientName: data.clientName.trim(),
        clientPhone: data.clientPhone?.trim() || null,
        clientId: data.clientId || null,
        subject: data.subject.trim(),
        itemsJson: JSON.stringify(validItems),
        totalAmount,
        paidAmount,
        status,
        notes: data.notes?.trim() || null,
        agencyId,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Facturation",
      targetLabel: `${invoice.docType} ${number} — ${invoice.clientName}`,
      details: `${invoice.subject} • Total : ${new Intl.NumberFormat("fr-DZ").format(totalAmount)} DA • Versé : ${new Intl.NumberFormat("fr-DZ").format(paidAmount)} DA`,
      link: "/dashboard/facturation",
    });

    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true, invoiceId: invoice.id };
  } catch (error) {
    console.error("createInvoiceAction error:", error);
    return { success: false, error: "Erreur lors de la création de la facture." };
  }
}

export async function convertQuoteToInvoiceAction(quoteId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const quote = await prisma.quote.findFirst({
      where: { id: quoteId, agencyId },
    });
    if (!quote) return { success: false, error: "Devis introuvable." };

    const number = await generateNextNumber("FAC");

    await prisma.invoice.create({
      data: {
        number,
        docType: "FACTURE",
        clientName: quote.clientName,
        clientPhone: quote.clientPhone,
        clientId: quote.clientId,
        subject: quote.subject,
        itemsJson: quote.itemsJson,
        totalAmount: quote.totalAmount,
        paidAmount: 0,
        status: "IMPAYEE",
        notes: quote.notes || `Converti depuis le devis ${quote.number}`,
        quoteId: quote.id,
        agencyId,
      },
    });

    await prisma.quote.update({
      where: { id: quote.id },
      data: { status: "CONVERTI" },
    });

    await logActivity({
      action: "UPDATE",
      module: "Facturation",
      targetLabel: `Devis ${quote.number} converti en ${number}`,
      details: `Client : ${quote.clientName} • Montant : ${new Intl.NumberFormat("fr-DZ").format(quote.totalAmount)} DA`,
      link: "/dashboard/facturation",
    });

    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard/finances");
    return { success: true };
  } catch (error) {
    console.error("convertQuoteToInvoiceAction error:", error);
    return { success: false, error: "Erreur lors de la conversion en facture." };
  }
}

export async function recordInvoicePaymentAction(
  invoiceId: string,
  additionalAmount: number
) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const amountToAdd = Number(additionalAmount) || 0;
    if (amountToAdd <= 0) {
      return { success: false, error: "Montant invalide." };
    }

    const invoice = await prisma.invoice.findFirst({
      where: { id: invoiceId, agencyId },
    });
    if (!invoice) return { success: false, error: "Facture introuvable." };

    const newPaid = invoice.paidAmount + amountToAdd;
    const newStatus = newPaid >= invoice.totalAmount ? "PAYEE" : "PARTIELLE";

    await prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        paidAmount: newPaid,
        status: newStatus,
      },
    });

    await logActivity({
      action: "PAYMENT",
      module: "Facturation",
      targetLabel: `Encaissement ${invoice.number} — ${invoice.clientName}`,
      details: `+${new Intl.NumberFormat("fr-DZ").format(amountToAdd)} DA • Statut : ${newStatus}`,
      link: "/dashboard/facturation",
    });

    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("recordInvoicePaymentAction error:", error);
    return { success: false, error: "Erreur enregistrement règlement." };
  }
}

export async function addCashExpenseAction(data: {
  amount: number;
  category: string;
  description: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const amount = Number(data.amount) || 0;
    if (amount <= 0 || !data.description.trim()) {
      return { success: false, error: "Montant et motif obligatoires." };
    }

    await prisma.expense.create({
      data: {
        amount,
        category: data.category || "CAISSE_JOUR",
        description: data.description.trim(),
        agencyId,
      },
    });

    await logActivity({
      action: "PAYMENT",
      module: "Caisse",
      targetLabel: `Sortie de caisse : -${new Intl.NumberFormat("fr-DZ").format(amount)} DA`,
      details: `${data.category || "CAISSE_JOUR"} — ${data.description.trim()}`,
      link: "/dashboard/facturation",
    });

    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard/finances");
    return { success: true };
  } catch (error) {
    console.error("addCashExpenseAction error:", error);
    return { success: false, error: "Erreur enregistrement sortie de caisse." };
  }
}