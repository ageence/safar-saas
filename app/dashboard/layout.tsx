export const instant = false;

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { evaluateAgencyLicense } from "@/lib/agency-license-meta";
import {
  SubscriptionBlockedScreen,
  SubscriptionWarningBanner,
} from "@/components/subscription-guard";
import LayoutClient from "./layout-client";
import { NotificationBell } from "@/components/notification-bell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const agencyId = (session.user as any)?.agencyId as string | undefined;
  const userRole = (session.user as any)?.role as string | undefined;

  let warningDaysLeft: number | null = null;
  let warningEndDate: string | null = null;

  if (agencyId && userRole !== "SUPER_ADMIN") {
    try {
      const agency = await prisma.agency.findUnique({
        where: { id: agencyId },
        select: { id: true, name: true, address: true, createdAt: true },
      });

      const license = evaluateAgencyLicense(agency);

      if (license.isBlocked) {
        return (
          <SubscriptionBlockedScreen
            reason={license.isSuspended ? "SUSPENDED" : "EXPIRED"}
            agencyName={agency?.name}
            endDate={license.endDate}
          />
        );
      }

      if (license.showWarning && license.daysLeft !== null) {
        warningDaysLeft = license.daysLeft;
        warningEndDate = license.endDate;
      }
    } catch (err) {
      console.error("DashboardLayout license check error:", err);
    }
  }

  return (
    <>
      {warningDaysLeft !== null && (
        <SubscriptionWarningBanner
          daysLeft={warningDaysLeft}
          endDate={warningEndDate}
        />
      )}
      <LayoutClient session={session}>
        {children}
        <NotificationBell />
      </LayoutClient>
    </>
  );
}