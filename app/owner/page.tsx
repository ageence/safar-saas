export const instant = false;

import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { isOwnerAuthenticated, decryptOwnerSecret } from "@/lib/owner-auth";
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
    const agencyUsers =
      agencyIds.length > 0
        ? await prisma.user.findMany({
            where: { agencyId: { in: agencyIds } },
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              agencyId: true,
            },
          })
        : [];

    agenciesData = agencies.map((a) => {
      const meta = parseAgencyAddressMeta(a.address, a.id, a.createdAt);
      const matchedAdmin =
        agencyUsers.find(
          (u) => u.agencyId === a.id && String(u.role) === "AGENCY_ADMIN"
        ) || agencyUsers.find((u) => u.agencyId === a.id);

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
        adminName: matchedAdmin?.name || "Admin",
        adminEmail: matchedAdmin?.email || "",
        adminPassword: decryptOwnerSecret(meta.adminPasswordEnc),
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