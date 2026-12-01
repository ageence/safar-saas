"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function updateDebtAction(data: {
  debtId: string;
  direction: "CLIENT_OWES" | "AGENCY_OWES";
  partyName: string;
  partyPhone?: string;
  label: string;
  totalAmount: number;
  paidAmount: number;
  dueDate?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const partyName = data.partyName.trim();
    const label = data.label.trim();
    const totalAmount = Math.max(0, Number(data.totalAmount) || 0);
    const paidAmount = Math.max(0, Number(data.paidAmount) || 0);

    if (!partyName || !label || totalAmount <= 0) {
      return {
        success: false,
        error: "Nom, motif et montant total (> 0) obligatoires.",
      };
    }

    const status =
      paidAmount >= totalAmount
        ? "SOLDE"
        : paidAmount > 0
        ? "PARTIEL"
        : "EN_COURS";

    await prisma.debt.updateMany({
      where: { id: data.debtId, agencyId },
      data: {
        direction: data.direction,
        partyName,
        partyPhone: data.partyPhone?.trim() || null,
        label,
        totalAmount,
        paidAmount,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        status,
      },
    });

    await logActivity({
      action: "UPDATE",
      module: "Dettes",
      targetLabel: `Modification dette : ${partyName} (${label})`,
      details: `Total : ${new Intl.NumberFormat("fr-DZ").format(totalAmount)} DA • Payé : ${new Intl.NumberFormat("fr-DZ").format(paidAmount)} DA • Statut : ${status}`,
      link: "/dashboard/dettes",
    });

    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("updateDebtAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la modification.",
    };
  }
}

export async function deleteDebtAction(debtId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const existing = await prisma.debt.findFirst({
      where: { id: debtId, agencyId },
      select: { id: true, partyName: true, label: true, totalAmount: true },
    });

    await prisma.debt.deleteMany({
      where: { id: debtId, agencyId },
    });

    if (existing) {
      await logActivity({
        action: "DELETE",
        module: "Dettes",
        targetLabel: `Suppression dette : ${existing.partyName}`,
        details: `${existing.label} (${new Intl.NumberFormat("fr-DZ").format(existing.totalAmount)} DA)`,
        link: "/dashboard/dettes",
      });
    }

    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteDebtAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la suppression.",
    };
  }
}