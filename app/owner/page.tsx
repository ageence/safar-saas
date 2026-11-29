export const instant = false;

import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { isOwnerAuthenticated } from "@/lib/owner-auth";
import { parseAgencyAddressMeta } from "@/app/actions/owner-licenses";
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
          where: { role: "AGENCY_ADMIN" },
          take: 1,
          select: { id: true, name: true, email: true, createdAt: true },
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

    const agencyIds = agencies.map((a) => a.id);
    const logs =
      agencyIds.length > 0
        ? await prisma.notification.findMany({
            where: { agencyId: { in: agencyIds }, type: "LICENSE_LOG" },
            orderBy: { createdAt: "desc" },
            take: 100,
          })
        : [];

    agenciesData = agencies.map((a) => {
      const meta = parseAgencyAddressMeta(a.address, a.id, a.createdAt);
      const agencyLogs = logs
        .filter((l) => l.agencyId === a.id)
        .map((l) => ({
          id: l.id,
          action: l.title,
          durationDays: 0,
          startDate: meta.startDate,
          endDate: meta.endDate,
          note: l.message,
          createdAt: l.createdAt.toISOString(),
        }));

      return {
        id: a.id,
        name: a.name,
        slug: a.slug,
        phone: a.phone || "",
        licenseKey: meta.licenseKey,
        subscriptionPlan: meta.planName,
        subscriptionStatus: meta.status,
        subscriptionStart: meta.startDate,
        subscriptionEnd: meta.endDate,
        adminName: a.users[0]?.name || "Admin",
        adminEmail: a.users[0]?.email || "",
        adminActive: true,
        lastLoginAt: null,
        counts: {
          users: a._count.users,
          clients: a._count.clients,
          bookings: a._count.bookings,
          omraPrograms: a._count.omraPrograms,
        },
        logs: agencyLogs,
      };
    });
  } catch (err: any) {
    console.error("OwnerPage DB error:", err);
    dbError =
      "Erreur de lecture base de données. Vérifiez votre connexion DATABASE_URL.";
  }

  return <OwnerClient agencies={agenciesData} dbError={dbError} />;
}