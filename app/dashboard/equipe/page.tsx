export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  isAdminRole,
  extractCleanPermissions,
  extractEncryptedPassword,
} from "@/lib/modules-registry";
import { decryptOwnerSecret } from "@/lib/owner-auth";
import { parseAuditNotification } from "@/lib/audit-log";
import { TeamClient } from "./team-client";

export default async function EquipePage() {
  const session = await auth();
  const user = session?.user as any;

  if (!user?.agencyId || !isAdminRole(user.role)) {
    redirect("/dashboard");
  }

  const [members, rawLogs] = await Promise.all([
    prisma.user.findMany({
      where: { agencyId: user.agencyId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.notification.findMany({
      where: { agencyId: user.agencyId, type: "AUDIT_LOG" },
      orderBy: { createdAt: "desc" },
      take: 400,
    }),
  ]);

  const now = Date.now();

  const formattedMembers = members.map((m) => {
    const perms = extractCleanPermissions(m.permissions);
    const encPwd = extractEncryptedPassword(m.permissions);
    const visiblePassword = isAdminRole(m.role)
      ? ""
      : decryptOwnerSecret(encPwd);
    const isOnline = m.lastSeenAt
      ? now - new Date(m.lastSeenAt).getTime() < 2 * 60 * 1000
      : false;

    return {
      id: m.id,
      name: m.name,
      email: m.email,
      role: m.role,
      isAdmin: isAdminRole(m.role),
      permissions: perms,
      visiblePassword,
      isActive: m.isActive,
      isOnline,
      lastSeenAt: m.lastSeenAt ? m.lastSeenAt.toISOString() : null,
      lastLoginAt: m.lastLoginAt ? m.lastLoginAt.toISOString() : null,
    };
  });

  const auditLogs = rawLogs.map(parseAuditNotification);

  return <TeamClient members={formattedMembers} auditLogs={auditLogs} />;
}