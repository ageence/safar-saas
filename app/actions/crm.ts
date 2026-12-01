"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function addClientInteractionAction(data: {
  clientId: string;
  type: "APPEL" | "NOTE" | "WHATSAPP" | "VISITE";
  summary: string;
  outcome?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    if (!data.clientId || !data.summary.trim()) {
      return { success: false, error: "Client et résumé sont obligatoires." };
    }

    const client = await prisma.client.findFirst({
      where: { id: data.clientId, agencyId },
    });
    if (!client) return { success: false, error: "Client introuvable." };

    await prisma.clientNote.create({
      data: {
        clientId: client.id,
        agencyId,
        type: data.type || "APPEL",
        summary: data.summary.trim(),
        outcome: data.outcome?.trim() || null,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "CRM",
      targetLabel: `${data.type || "APPEL"} — ${client.firstName} ${client.lastName}`,
      details: data.summary.trim().slice(0, 140),
      link: "/dashboard/crm",
    });

    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard/clients");
    return { success: true };
  } catch (error) {
    console.error("addClientInteractionAction error:", error);
    return { success: false, error: "Erreur lors de l'ajout de l'interaction." };
  }
}

export async function createClientReminderAction(data: {
  clientId: string;
  title: string;
  dueAt: string;
  priority?: "BASSE" | "NORMALE" | "HAUTE";
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    if (!data.clientId || !data.title.trim() || !data.dueAt) {
      return {
        success: false,
        error: "Client, objet et date de rappel sont obligatoires.",
      };
    }

    const parsedDate = new Date(data.dueAt);
    if (isNaN(parsedDate.getTime())) {
      return { success: false, error: "Date de rappel invalide." };
    }

    const client = await prisma.client.findFirst({
      where: { id: data.clientId, agencyId },
    });
    if (!client) return { success: false, error: "Client introuvable." };

    await prisma.clientReminder.create({
      data: {
        clientId: client.id,
        agencyId,
        title: data.title.trim(),
        dueAt: parsedDate,
        priority: data.priority || "NORMALE",
        isDone: false,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "CRM",
      targetLabel: `Rappel planifié : ${data.title.trim()}`,
      details: `Client : ${client.firstName} ${client.lastName} • Priorité : ${data.priority || "NORMALE"}`,
      link: "/dashboard/crm",
    });

    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("createClientReminderAction error:", error);
    return { success: false, error: "Erreur lors de la création du rappel." };
  }
}

export async function toggleReminderDoneAction(
  reminderId: string,
  isDone: boolean
) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const reminder = await prisma.clientReminder.findFirst({
      where: { id: reminderId, agencyId },
      include: { client: { select: { firstName: true, lastName: true } } },
    });
    if (!reminder) return { success: false, error: "Rappel introuvable." };

    await prisma.clientReminder.update({
      where: { id: reminder.id },
      data: {
        isDone,
        doneAt: isDone ? new Date() : null,
      },
    });

    await logActivity({
      action: "UPDATE",
      module: "CRM",
      targetLabel: `Rappel ${isDone ? "terminé" : "réouvert"} : ${reminder.title}`,
      details: `Client : ${reminder.client?.firstName || ""} ${reminder.client?.lastName || ""}`.trim(),
      link: "/dashboard/crm",
    });

    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("toggleReminderDoneAction error:", error);
    return { success: false, error: "Erreur mise à jour du rappel." };
  }
}