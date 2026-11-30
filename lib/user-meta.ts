import prisma from "@/lib/prisma";
import { extractCleanPermissions } from "@/lib/modules-registry";

export interface UserMetaRecord {
  permissions: string[];
  isActive: boolean;
  encryptedPassword: string;
  lastSeenAt: string | null;
  lastLoginAt: string | null;
}

const DEFAULT_META: UserMetaRecord = {
  permissions: [],
  isActive: true,
  encryptedPassword: "",
  lastSeenAt: null,
  lastLoginAt: null,
};

function parseMetaJson(raw?: string | null): UserMetaRecord {
  if (!raw) return { ...DEFAULT_META };
  try {
    const parsed = JSON.parse(raw);
    return {
      permissions: extractCleanPermissions(parsed.permissions),
      isActive: parsed.isActive !== false,
      encryptedPassword:
        typeof parsed.encryptedPassword === "string"
          ? parsed.encryptedPassword
          : "",
      lastSeenAt:
        typeof parsed.lastSeenAt === "string" ? parsed.lastSeenAt : null,
      lastLoginAt:
        typeof parsed.lastLoginAt === "string" ? parsed.lastLoginAt : null,
    };
  } catch {
    return { ...DEFAULT_META };
  }
}

export async function getUserMeta(
  agencyId: string,
  userId: string
): Promise<UserMetaRecord> {
  const row = await prisma.notification.findFirst({
    where: { agencyId, type: "USER_META", link: userId },
    orderBy: { createdAt: "desc" },
    select: { message: true },
  });
  return parseMetaJson(row?.message);
}

export async function getAgencyUsersMetaMap(
  agencyId: string
): Promise<Record<string, UserMetaRecord>> {
  const rows = await prisma.notification.findMany({
    where: { agencyId, type: "USER_META" },
    orderBy: { createdAt: "desc" },
    select: { link: true, message: true },
  });

  const map: Record<string, UserMetaRecord> = {};
  for (const row of rows) {
    if (row.link && !map[row.link]) {
      map[row.link] = parseMetaJson(row.message);
    }
  }
  return map;
}

export async function upsertUserMeta(
  agencyId: string,
  userId: string,
  updater: (current: UserMetaRecord) => UserMetaRecord
): Promise<UserMetaRecord> {
  const existing = await prisma.notification.findFirst({
    where: { agencyId, type: "USER_META", link: userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, message: true },
  });

  const current = parseMetaJson(existing?.message);
  const next = updater(current);
  const payload = JSON.stringify(next);

  if (existing) {
    await prisma.notification.update({
      where: { id: existing.id },
      data: { message: payload, isRead: true },
    });
  } else {
    await prisma.notification.create({
      data: {
        agencyId,
        type: "USER_META",
        isRead: true,
        title: "USER_META",
        link: userId,
        message: payload,
      },
    });
  }

  return next;
}

export async function deleteUserMeta(agencyId: string, userId: string) {
  await prisma.notification.deleteMany({
    where: { agencyId, type: "USER_META", link: userId },
  });
}