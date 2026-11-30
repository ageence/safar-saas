import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export type AuditActionType =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "PAYMENT"
  | "APPROVE"
  | "REJECT"
  | "LOGIN";

export interface AuditLogRecord {
  id: string;
  action: AuditActionType;
  module: string;
  targetLabel: string;
  details: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  link: string;
  createdAt: string;
}

export async function logActivity(params: {
  action: AuditActionType;
  module: string;
  targetLabel: string;
  details?: string;
  link?: string;
  overrideActor?: {
    id: string;
    name: string;
    email: string;
    role: string;
    agencyId: string;
  };
}) {
  try {
    let actor = params.overrideActor;
    if (!actor) {
      const session = await auth();
      const u = session?.user as any;
      if (!u?.agencyId) return;
      actor = {
        id: String(u.id || ""),
        name: String(u.name || "Utilisateur"),
        email: String(u.email || ""),
        role: String(u.role || "EMPLOYEE"),
        agencyId: String(u.agencyId),
      };
    }

    const payload = {
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: params.action,
      module: params.module,
      targetLabel: params.targetLabel,
      details: params.details || "",
    };

    await prisma.notification.create({
      data: {
        agencyId: actor.agencyId,
        type: "AUDIT_LOG",
        isRead: true,
        title: `[${params.action}] ${params.module} — ${params.targetLabel}`.slice(
          0,
          180
        ),
        message: JSON.stringify(payload),
        link: params.link || "/dashboard/equipe",
      },
    });
  } catch (err) {
    console.error("logActivity non-blocking error:", err);
  }
}

export function parseAuditNotification(row: {
  id: string;
  title: string;
  message: string;
  link: string | null;
  createdAt: Date;
}): AuditLogRecord {
  try {
    const parsed = JSON.parse(row.message);
    return {
      id: row.id,
      action: parsed.action || "UPDATE",
      module: parsed.module || "Système",
      targetLabel: parsed.targetLabel || row.title,
      details: parsed.details || "",
      actorId: parsed.actorId || "",
      actorName: parsed.actorName || "Utilisateur",
      actorEmail: parsed.actorEmail || "",
      actorRole: parsed.actorRole || "EMPLOYEE",
      link: row.link || "/dashboard",
      createdAt: row.createdAt.toISOString(),
    };
  } catch {
    return {
      id: row.id,
      action: "UPDATE",
      module: "Système",
      targetLabel: row.title,
      details: row.message,
      actorId: "",
      actorName: "Système",
      actorEmail: "",
      actorRole: "EMPLOYEE",
      link: row.link || "/dashboard",
      createdAt: row.createdAt.toISOString(),
    };
  }
}