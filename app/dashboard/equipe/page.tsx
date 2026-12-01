export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdminRole } from "@/lib/modules-registry";
import { decryptOwnerSecret } from "@/lib/owner-auth";
import { getAgencyUsersMetaMap, type UserMetaRecord } from "@/lib/user-meta";
import { parseAuditNotification, type AuditLogRecord } from "@/lib/audit-log";
import { TeamClient } from "./team-client";

function safeDecryptPassword(encrypted?: string | null): string {
  if (!encrypted || typeof encrypted !== "string" || encrypted.trim() === "") {
    return "";
  }
  try {
    return decryptOwnerSecret(encrypted) || "";
  } catch (err) {
    console.error("EquipePage safeDecryptPassword error:", err);
    return "";
  }
}

export default async function EquipePage() {
  const session = await auth();
  const user = session?.user as any;

  if (!user?.agencyId || !isAdminRole(user.role)) {
    redirect("/dashboard");
  }

  const agencyId = String(user.agencyId);

  let members: {
    id: string;
    name: string | null;
    email: string | null;
    role: any;
  }[] = [];
  let metaMap: Record<string, UserMetaRecord> = {};
  let auditLogs: AuditLogRecord[] = [];
  let loadError = "";

  try {
    members = await prisma.user.findMany({
      where: { agencyId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  } catch (err: any) {
    console.error("EquipePage prisma.user error:", err);
    loadError = err?.message || "Failed to load team members.";
  }

  try {
    metaMap = await getAgencyUsersMetaMap(agencyId);
  } catch (err) {
    console.error("EquipePage getAgencyUsersMetaMap error:", err);
  }

  try {
    const rawLogs = await prisma.notification.findMany({
      where: { agencyId, type: "AUDIT_LOG" },
      orderBy: { createdAt: "desc" },
      take: 400,
      select: {
        id: true,
        title: true,
        message: true,
        link: true,
        createdAt: true,
      },
    });
    auditLogs = rawLogs.map((row) => parseAuditNotification(row));
  } catch (err) {
    console.error("EquipePage auditLogs error:", err);
  }

  const now = Date.now();

  const formattedMembers = members
    .map((m) => {
      const roleStr = String(m.role || "EMPLOYEE");
      const isAdmin = isAdminRole(roleStr);
      const meta = metaMap[m.id];
      const lastSeenAt = meta?.lastSeenAt || null;
      const lastSeenMs = lastSeenAt ? new Date(lastSeenAt).getTime() : NaN;
      const isOnline =
        !Number.isNaN(lastSeenMs) && now - lastSeenMs < 2 * 60 * 1000;

      return {
        id: m.id,
        name: m.name || "Utilisateur",
        email: m.email || "",
        role: roleStr,
        isAdmin,
        permissions: isAdmin ? ["*"] : meta?.permissions || [],
        visiblePassword: isAdmin
          ? ""
          : safeDecryptPassword(meta?.encryptedPassword),
        isActive: meta ? meta.isActive : true,
        isOnline,
        lastSeenAt,
        lastLoginAt: meta?.lastLoginAt || null,
      };
    })
    .sort((a, b) => {
      if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  return (
    <>
      {loadError && (
        <div className="max-w-7xl mx-auto mb-4 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold">
          Erreur chargement équipe : {loadError}
        </div>
      )}
      <TeamClient members={formattedMembers} auditLogs={auditLogs} />
    </>
  );
}