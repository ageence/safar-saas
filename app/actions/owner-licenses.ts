"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import {
  createOwnerSession,
  clearOwnerSession,
  isOwnerAuthenticated,
} from "@/lib/owner-auth";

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

function generateLicenseKey() {
  const chunk = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SAFAR-${chunk()}-${chunk()}-${chunk()}`;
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

    const agency = await prisma.agency.create({
      data: {
        name: cleanName,
        slug,
        phone: data.phone?.trim() || null,
        licenseKey,
        subscriptionPlan: data.planName || `${durationDays} JOURS`,
        subscriptionStatus: "ACTIVE",
        subscriptionStart: start,
        subscriptionEnd: end,
      },
    });

    await prisma.user.create({
      data: {
        name: data.adminName.trim() || "Administrateur",
        email: cleanEmail,
        password: hashedPassword,
        role: "AGENCY_ADMIN",
        permissions: JSON.stringify(["*"]),
        isActive: true,
        agencyId: agency.id,
      },
    });

    await prisma.subscriptionHistory.create({
      data: {
        agencyId: agency.id,
        action: "CREATION",
        durationDays,
        startDate: start,
        endDate: end,
        note: `Création licence ${licenseKey} (${data.planName || durationDays + "j"})`,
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

    let nextStart = agency.subscriptionStart || new Date();
    let nextEnd = new Date();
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
        Math.ceil((nextEnd.getTime() - nextStart.getTime()) / (1000 * 60 * 60 * 24))
      );
    } else {
      days = Math.max(1, Number(data.addDays) || 30);
      const base =
        agency.subscriptionEnd &&
        new Date(agency.subscriptionEnd).getTime() > Date.now()
          ? new Date(agency.subscriptionEnd)
          : new Date();
      nextEnd = new Date(base);
      nextEnd.setDate(nextEnd.getDate() + days);
    }

    await prisma.$transaction([
      prisma.agency.update({
        where: { id: agency.id },
        data: {
          subscriptionStatus: "ACTIVE",
          subscriptionStart: nextStart,
          subscriptionEnd: nextEnd,
        },
      }),
      prisma.subscriptionHistory.create({
        data: {
          agencyId: agency.id,
          action:
            data.mode === "SET_CUSTOM_DATES"
              ? "MODIFICATION_DUREE"
              : "RENOUVELLEMENT",
          durationDays: days,
          startDate: nextStart,
          endDate: nextEnd,
          note: data.note?.trim() || `+${days} jours`,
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

    await prisma.$transaction([
      prisma.agency.update({
        where: { id: agency.id },
        data: { subscriptionStatus: nextStatus },
      }),
      prisma.subscriptionHistory.create({
        data: {
          agencyId: agency.id,
          action: nextStatus === "SUSPENDED" ? "SUSPENSION" : "REACTIVATION",
          durationDays: 0,
          startDate: agency.subscriptionStart,
          endDate: agency.subscriptionEnd || new Date(),
          note:
            nextStatus === "SUSPENDED"
              ? "Abonnement suspendu"
              : "Abonnement réactivé",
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
      where: { agencyId, role: { in: ["AGENCY_ADMIN", "ADMIN"] } },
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