export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdminRole } from "@/lib/modules-registry";
import { decryptOwnerSecret } from "@/lib/owner-auth";
import { getAgencyUsersMetaMap } from "@/lib/user-meta";
import { parseAuditNotification } from "@/lib/audit-log";
import { TeamClient } from "./team-client";

export default async function EquipePage() {
  const session = await auth();
  const user = session?.user as any;

  if (!user?.agencyId || !isAdminRole(user.role)) {
    redirect("/dashboard");
  }

  const [members, metaMap, rawLogs] = await Promise.all([
    prisma.user.findMany({
      where: { agencyId: user.agencyId },
      orderBy: { createdAt: "asc" },
    }),
    getAgencyUsersMetaMap(user.agencyId),
    prisma.notification.findMany({
      where: { agencyId: user.agencyId, type: "AUDIT_LOG" },
      orderBy: { createdAt: "desc" },
      take: 400,
    }),
  ]);

  const now = Date.now();

  const formattedMembers = members.map((m) => {
    const isAdmin = isAdminRole(String(m.role));
    const meta = metaMap[m.id];
    const lastSeenAt = meta?.lastSeenAt || null;
    const isOnline = lastSeenAt
      ? now - new Date(lastSeenAt).getTime() < 2 * 60 * 1000
      : false;

    return {
      id: m.id,
      name: m.name,
      email: m.email,
      role: m.role,
      isAdmin,
      permissions: isAdmin ? ["*"] : meta?.permissions || [],
      visiblePassword: isAdmin
        ? ""
        : decryptOwnerSecret(meta?.encryptedPassword),
      isActive: meta ? meta.isActive : true,
      isOnline,
      lastSeenAt,
      lastLoginAt: meta?.lastLoginAt || null,
    };
  });

  const auditLogs = rawLogs.map(parseAuditNotification);

  return <TeamClient members={formattedMembers} auditLogs={auditLogs} />;
}