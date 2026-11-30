"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import {
  createOwnerSession,
  clearOwnerSession,
  isOwnerAuthenticated,
  encryptOwnerSecret,
} from "@/lib/owner-auth";
import {
  type AgencyLicenseMeta,
  parseAgencyAddressMeta,
  serializeAgencyMeta,
} from "@/lib/agency-license-meta";

function generateLicenseKey() {
  const chunk = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SAFAR-${chunk()}-${chunk()}-${chunk()}`;
}

export async function ownerLoginAction(username: string, password: string) {
  const expectedUser = (process.env.OWNER_PANEL_USER || "owner")
    .trim()
    .toLowerCase();
  const expectedPass = (
    process.env.OWNER_PANEL_PASSWORD || "SafarMaster2026!"
  ).trim();

  if (
    username.trim().toLowerCase() === expectedUser &&
    password.trim() === expectedPass
  ) {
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

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanPass ||
      !data.startDate ||
      !data.endDate
    ) {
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
      adminPasswordEnc: encryptOwnerSecret(cleanPass),
      logs: [
        {
          id: `log-${Date.now()}`,
          action: "CREATION",
          durationDays,
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          note: `Création licence ${licenseKey} (${data.planName || durationDays + "j"})`,
          createdAt: new Date().toISOString(),
        },
      ],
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

    const agency = await prisma.agency.findUnique({
      where: { id: data.agencyId },
    });
    if (!agency) return { success: false, error: "Agence introuvable." };

    const currentMeta = parseAgencyAddressMeta(
      agency.address,
      agency.id,
      agency.createdAt
    );

    let nextStart = new Date(currentMeta.startDate);
    let nextEnd = new Date(currentMeta.endDate);
    let days = 0;

    if (
      data.mode === "SET_CUSTOM_DATES" &&
      data.customStartDate &&
      data.customEndDate
    ) {
      nextStart = new Date(data.customStartDate);
      nextEnd = new Date(data.customEndDate);
      days = Math.max(
        1,
        Math.ceil(
          (nextEnd.getTime() - nextStart.getTime()) / (1000 * 60 * 60 * 24)
        )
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

    const actionType =
      data.mode === "SET_CUSTOM_DATES" ? "MODIFICATION_DUREE" : "RENOUVELLEMENT";

    const nextMeta: AgencyLicenseMeta = {
      ...currentMeta,
      status: "ACTIVE",
      startDate: nextStart.toISOString(),
      endDate: nextEnd.toISOString(),
      logs: [
        {
          id: `log-${Date.now()}`,
          action: actionType,
          durationDays: days,
          startDate: nextStart.toISOString(),
          endDate: nextEnd.toISOString(),
          note: data.note?.trim() || `+${days} jours`,
          createdAt: new Date().toISOString(),
        },
        ...currentMeta.logs.slice(0, 24),
      ],
    };

    await prisma.agency.update({
      where: { id: agency.id },
      data: { address: serializeAgencyMeta(nextMeta) },
    });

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

    const currentMeta = parseAgencyAddressMeta(
      agency.address,
      agency.id,
      agency.createdAt
    );
    const nextMeta: AgencyLicenseMeta = {
      ...currentMeta,
      status: nextStatus,
      logs: [
        {
          id: `log-${Date.now()}`,
          action: nextStatus === "SUSPENDED" ? "SUSPENSION" : "REACTIVATION",
          durationDays: 0,
          startDate: currentMeta.startDate,
          endDate: currentMeta.endDate,
          note:
            nextStatus === "SUSPENDED"
              ? "Abonnement suspendu"
              : "Abonnement réactivé",
          createdAt: new Date().toISOString(),
        },
        ...currentMeta.logs.slice(0, 24),
      ],
    };

    await prisma.agency.update({
      where: { id: agency.id },
      data: { address: serializeAgencyMeta(nextMeta) },
    });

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
    const cleanPass = (newPassword || "").trim();
    if (cleanPass.length < 4) {
      return {
        success: false,
        error: "Mot de passe trop court (min 4 caractères).",
      };
    }

    const [agency, adminUser] = await Promise.all([
      prisma.agency.findUnique({ where: { id: agencyId } }),
      prisma.user.findFirst({ where: { agencyId, role: "AGENCY_ADMIN" } }),
    ]);

    if (!agency || !adminUser) {
      return { success: false, error: "Administrateur introuvable." };
    }

    const hashedPassword = await bcrypt.hash(cleanPass, 10);
    const currentMeta = parseAgencyAddressMeta(
      agency.address,
      agency.id,
      agency.createdAt
    );
    const nextMeta: AgencyLicenseMeta = {
      ...currentMeta,
      adminPasswordEnc: encryptOwnerSecret(cleanPass),
    };

    await prisma.$transaction([
      prisma.user.update({
        where: { id: adminUser.id },
        data: { password: hashedPassword },
      }),
      prisma.agency.update({
        where: { id: agency.id },
        data: { address: serializeAgencyMeta(nextMeta) },
      }),
    ]);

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