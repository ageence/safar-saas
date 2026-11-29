export const instant = false;

import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { isOwnerAuthenticated } from "@/lib/owner-auth";
import { OwnerClient } from "./owner-client";

export default async function OwnerPage() {
  const authed = await isOwnerAuthenticated();
  if (!authed) {
    redirect("/owner/login");
  }

  let agenciesData: any[] = [];
  let dbError: string | null = null;

  try {
    const agencies = await prisma.agency.findMany({
      include: {
        users: {
          where: { role: { in: ["AGENCY_ADMIN", "ADMIN"] } },
          take: 1,
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            lastLoginAt: true,
          },
        },
        subscriptionLogs: {
          orderBy: { createdAt: "desc" },
          take: 15,
        },
        _count: {
          select: {
            users: true,
            clients: true,
            bookings: true,
            omraPrograms: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    agenciesData = agencies.map((a) => ({
      id: a.id,
      name: a.name,
      slug: a.slug,
      phone: a.phone || "",
      licenseKey: a.licenseKey || "NON-GENEREE",
      subscriptionPlan: a.subscriptionPlan || "STANDARD",
      subscriptionStatus: a.subscriptionStatus || "ACTIVE",
      subscriptionStart: a.subscriptionStart
        ? a.subscriptionStart.toISOString()
        : null,
      subscriptionEnd: a.subscriptionEnd
        ? a.subscriptionEnd.toISOString()
        : null,
      adminName: a.users[0]?.name || "Admin",
      adminEmail: a.users[0]?.email || "",
      adminActive: a.users[0]?.isActive ?? true,
      lastLoginAt: a.users[0]?.lastLoginAt
        ? a.users[0].lastLoginAt.toISOString()
        : null,
      counts: {
        users: a._count.users,
        clients: a._count.clients,
        bookings: a._count.bookings,
        omraPrograms: a._count.omraPrograms,
      },
      logs: (a.subscriptionLogs || []).map((log) => ({
        id: log.id,
        action: log.action,
        durationDays: log.durationDays,
        startDate: log.startDate.toISOString(),
        endDate: log.endDate.toISOString(),
        note: log.note || "",
        createdAt: log.createdAt.toISOString(),
      })),
    }));
  } catch (err: any) {
    console.error("OwnerPage DB error:", err);
    dbError =
      "Erreur de lecture base de données. Vérifiez que `npx prisma db push && npx prisma generate` a bien été exécuté.";
  }

  return <OwnerClient agencies={agenciesData} dbError={dbError} />;
}