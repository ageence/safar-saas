"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import {
  createOwnerSession,
  clearOwnerSession,
  isOwnerAuthenticated,
} from "@/lib/owner-auth";

export interface AgencyLicenseMeta {
  licenseKey: string;
  planName: string;
  status: "ACTIVE" | "SUSPENDED";
  startDate: string;
  endDate: string;
  location?: string;
}

export function parseAgencyAddressMeta(
  rawAddress: string | null | undefined,
  fallbackId: string,
  fallbackCreatedAt: Date
): AgencyLicenseMeta {
  const defaultEnd = new Date(fallbackCreatedAt.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const fallback: AgencyLicenseMeta = {
    licenseKey: `SAFAR-${fallbackId.slice(-4).toUpperCase()}-PRO`,
    planName: "30 JOURS",
    status: "ACTIVE",
    startDate: fallbackCreatedAt.toISOString(),
    endDate: defaultEnd,
    location: rawAddress || "",
  };

  if (!rawAddress) return fallback;

  try {
    if (rawAddress.startsWith("{")) {
      const parsed = JSON.parse(rawAddress);
      return {
        licenseKey: parsed.licenseKey || fallback.licenseKey,
        planName: parsed.planName || fallback.planName,
        status: parsed.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
        startDate: parsed.startDate || fallback.startDate,
        endDate: parsed.endDate || fallback.endDate,
        location: parsed.location || "",
      };
    }
  } catch {
    // Plain text address fallback
  }

  return fallback;
}

function serializeAgencyMeta(meta: AgencyLicenseMeta): string {
  return JSON.stringify(meta);
}

function generateLicenseKey() {
  const chunk = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SAFAR-${chunk()}-${chunk()}-${chunk()}`;
}

export async function ownerLoginAction(username: string, password: string) {
  const expectedUser = (process.env.OWNER_PANEL_USER || "owner").trim().toLowerCase();
  const expectedPass = (process.env.OWNER_PANEL_PASSWORD || "SafarMaster2026!").trim();

  if (username.trim().toLowerCase() === expectedUser && password.trim() === expectedPass) {
    await createOwnerSession();
    return { success: true };
  }
  return { success: false, error: "Identifiants propriétaire invalides." };
}

export async function ownerLogoutAction() {
  await clearOwnerSession();
}

export async function createLicensedAgencyAction(data: {
  agencyName: string;
  phone?: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  startDate: string;
  endDate: string;
  planName: string;
}) {
  try {
    if (!(await isOwnerAuthenticated())) {
      return { success: false, error: "Session propriétaire expirée." };
    }

    const cleanName = data.agencyName.trim();
    const cleanEmail = data.adminEmail.trim().toLowerCase();
    const cleanPass = data.adminPassword.trim();

    if (!cleanName || !cleanEmail || !cleanPass || !data.startDate || !data.endDate) {
      return {
        success: false,
        error: "Tous les champs obligatoires doivent être remplis.",
      };
    }

    const exists = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: "insensitive" } },
    });
    if (exists) {
      return {
        success: false,
        error: "Cet identifiant / email est déjà utilisé.",
      };
    }

    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    const durationDays = Math.max(
      1,
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    );

    const slug = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

    const hashedPassword = await bcrypt.hash(cleanPass, 10);
    const licenseKey = generateLicenseKey();

    const meta: AgencyLicenseMeta = {
      licenseKey,
      planName: data.planName || `${durationDays} JOURS`,
      status: "ACTIVE",
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      location: "",
    };

    const agency = await prisma.agency.create({
      data: {
        name: cleanName,
        slug,
        phone: data.phone?.trim() || null,
        address: serializeAgencyMeta(meta),
      },
    });

    await prisma.user.create({
      data: {
        name: data.adminName.trim() || "Administrateur",
        email: cleanEmail,
        password: hashedPassword,
        role: "AGENCY_ADMIN",
        agencyId: agency.id,
      },
    });

    await prisma.notification.create({
      data: {
        agencyId: agency.id,
        title: "CREATION",
        message: `Licence ${licenseKey} (${durationDays}j) du ${start.toLocaleDateString("fr-FR")} au ${end.toLocaleDateString("fr-FR")}`,
        type: "LICENSE_LOG",
        isRead: true,
      },
    });

    revalidatePath("/owner");
    return { success: true, licenseKey };
  } catch (err: any) {
    console.error("createLicensedAgencyAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur création agence.",
    };
  }
}

export async function renewOrUpdateSubscriptionAction(data: {
  agencyId: string;
  mode: "RENEW_DAYS" | "SET_CUSTOM_DATES";
  addDays?: number;
  customStartDate?: string;
  customEndDate?: string;
  note?: string;
}) {
  try {
    if (!(await isOwnerAuthenticated())) {
      return { success: false, error: "Accès refusé." };
    }

    const agency = await prisma.agency.findUnique({ where: { id: data.agencyId } });
    if (!agency) return { success: false, error: "Agence introuvable." };

    const currentMeta = parseAgencyAddressMeta(agency.address, agency.id, agency.createdAt);

    let nextStart = new Date(currentMeta.startDate);
    let nextEnd = new Date(currentMeta.endDate);
    let days = 0;

    if (data.mode === "SET_CUSTOM_DATES" && data.customStartDate && data.customEndDate) {
      nextStart = new Date(data.customStartDate);
      nextEnd = new Date(data.customEndDate);
      days = Math.max(
        1,
        Math.ceil((nextEnd.getTime() - nextStart.getTime()) / (1000 * 60 * 60 * 24))
      );
    } else {
      days = Math.max(1, Number(data.addDays) || 30);
      const base =
        new Date(currentMeta.endDate).getTime() > Date.now()
          ? new Date(currentMeta.endDate)
          : new Date();
      nextEnd = new Date(base);
      nextEnd.setDate(nextEnd.getDate() + days);
    }

    const nextMeta: AgencyLicenseMeta = {
      ...currentMeta,
      status: "ACTIVE",
      startDate: nextStart.toISOString(),
      endDate: nextEnd.toISOString(),
    };

    const actionType = data.mode === "SET_CUSTOM_DATES" ? "MODIFICATION_DUREE" : "RENOUVELLEMENT";

    await prisma.$transaction([
      prisma.agency.update({
        where: { id: agency.id },
        data: { address: serializeAgencyMeta(nextMeta) },
      }),
      prisma.notification.create({
        data: {
          agencyId: agency.id,
          title: actionType,
          message: `${data.note?.trim() || `+${days} jours`} — Valide jusqu'au ${nextEnd.toLocaleDateString("fr-FR")}`,
          type: "LICENSE_LOG",
          isRead: true,
        },
      }),
    ]);

    revalidatePath("/owner");
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur mise à jour abonnement.",
    };
  }
}

export async function toggleAgencySubscriptionStatusAction(
  agencyId: string,
  nextStatus: "ACTIVE" | "SUSPENDED"
) {
  try {
    if (!(await isOwnerAuthenticated())) {
      return { success: false, error: "Accès refusé." };
    }

    const agency = await prisma.agency.findUnique({ where: { id: agencyId } });
    if (!agency) return { success: false, error: "Agence introuvable." };

    const currentMeta = parseAgencyAddressMeta(agency.address, agency.id, agency.createdAt);
    const nextMeta: AgencyLicenseMeta = {
      ...currentMeta,
      status: nextStatus,
    };

    await prisma.$transaction([
      prisma.agency.update({
        where: { id: agency.id },
        data: { address: serializeAgencyMeta(nextMeta) },
      }),
      prisma.notification.create({
        data: {
          agencyId: agency.id,
          title: nextStatus === "SUSPENDED" ? "SUSPENSION" : "REACTIVATION",
          message: nextStatus === "SUSPENDED" ? "Abonnement suspendu" : "Abonnement réactivé",
          type: "LICENSE_LOG",
          isRead: true,
        },
      }),
    ]);

    revalidatePath("/owner");
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur changement statut.",
    };
  }
}

export async function resetAgencyAdminPasswordAction(
  agencyId: string,
  newPassword: string
) {
  try {
    if (!(await isOwnerAuthenticated())) {
      return { success: false, error: "Accès refusé." };
    }
    if (!newPassword || newPassword.trim().length < 4) {
      return {
        success: false,
        error: "Mot de passe trop court (min 4 caractères).",
      };
    }

    const adminUser = await prisma.user.findFirst({
      where: { agencyId, role: "AGENCY_ADMIN" },
    });
    if (!adminUser) return { success: false, error: "Administrateur introuvable." };

    const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);
    await prisma.user.update({
      where: { id: adminUser.id },
      data: { password: hashedPassword },
    });

    revalidatePath("/owner");
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur réinitialisation mot de passe.",
    };
  }
}

export async function deleteLicensedAgencyAction(agencyId: string) {
  try {
    if (!(await isOwnerAuthenticated())) {
      return { success: false, error: "Accès refusé." };
    }
    await prisma.agency.delete({ where: { id: agencyId } });
    revalidatePath("/owner");
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur suppression agence.",
    };
  }
}