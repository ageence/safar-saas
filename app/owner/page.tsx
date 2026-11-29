export const instant = false;

import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { isOwnerAuthenticated } from "@/lib/owner-auth";
import { parseAgencyAddressMeta } from "@/lib/agency-license-meta";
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

    agenciesData = agencies.map((a) => {
      const meta = parseAgencyAddressMeta(a.address, a.id, a.createdAt);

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
        logs: meta.logs,
      };
    });
  } catch (err: any) {
    console.error("OwnerPage DB error:", err);
    dbError = `Erreur Prisma : ${err?.message || "Erreur inconnue"}`;
  }

  return <OwnerClient agencies={agenciesData} dbError={dbError} />;
}