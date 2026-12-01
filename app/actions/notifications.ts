"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { unstable_noStore as noStore } from "next/cache";

const TECHNICAL_NOTIFICATION_TYPES = ["AUDIT_LOG", "USER_META"];

export async function getUnreadNotifications(timestamp?: number) {
  noStore();

  try {
    const session = await auth();
    if (!session?.user?.agencyId) return [];

    return await prisma.notification.findMany({
      where: {
        agencyId: session.user.agencyId,
        isRead: false,
        type: { notIn: TECHNICAL_NOTIFICATION_TYPES },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    });
  } catch (error) {
    console.error("Erreur Notifications (Vérifiez la BDD):", error);
    return [];
  }
}

export async function markAsRead(notificationId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false };

    await prisma.notification.updateMany({
      where: { id: notificationId, agencyId },
      data: { isRead: true },
    });
    return { success: true };
  } catch (error) {
    return { success: false };
  }
}