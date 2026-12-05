"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function completeReminderFromCalendarAction(reminderId: string) {
  try {
    const session = await auth();
    const agencyId = (session?.user as any)?.agencyId as string | undefined;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    await prisma.clientReminder.updateMany({
      where: { id: reminderId, agencyId },
      data: { isDone: true, doneAt: new Date() },
    });

    revalidatePath("/dashboard/crm/calendrier");
    revalidatePath("/dashboard/crm");
    return { success: true };
  } catch (error) {
    console.error("Erreur validation rappel calendrier :", error);
    return { success: false, error: "Impossible de valider ce rappel." };
  }
}