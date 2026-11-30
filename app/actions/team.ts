"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { isAdminRole, extractCleanPermissions } from "@/lib/modules-registry";
import { encryptOwnerSecret } from "@/lib/owner-auth";
import { upsertUserMeta, deleteUserMeta } from "@/lib/user-meta";
import { logActivity } from "@/lib/audit-log";

async function requireAgencyAdmin() {
  const session = await auth();
  const user = session?.user as any;
  if (!user?.agencyId || !isAdminRole(user.role)) {
    throw new Error("Accès réservé à l'administrateur principal de l'agence.");
  }
  return { userId: user.id as string, agencyId: user.agencyId as string };
}

export async function createEmployeeAction(data: {
  name: string;
  email: string;
  password: string;
  permissions: string[];
}) {
  try {
    const { agencyId } = await requireAgencyAdmin();

    const cleanName = data.name.trim();
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPassword = data.password.trim();
    const cleanPermissions = extractCleanPermissions(data.permissions);

    if (!cleanName || !cleanEmail || cleanPassword.length < 4) {
      return {
        success: false,
        error: "Nom, identifiant et mot de passe (min 4 caractères) requis.",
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

    const hashedPassword = await bcrypt.hash(cleanPassword, 10);
    const encPwd = encryptOwnerSecret(cleanPassword);

    const createdUser = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        password: hashedPassword,
        role: "EMPLOYEE",
        agencyId,
      },
    });

    await upsertUserMeta(agencyId, createdUser.id, () => ({
      permissions: cleanPermissions,
      isActive: true,
      encryptedPassword: encPwd,
      lastSeenAt: null,
      lastLoginAt: null,
    }));

    await logActivity({
      action: "CREATE",
      module: "Équipe",
      targetLabel: `Nouvel employé : ${cleanName}`,
      details: `Identifiant : ${cleanEmail} • ${cleanPermissions.length} droit(s) accordé(s)`,
      link: "/dashboard/equipe",
    });

    revalidatePath("/dashboard/equipe");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Erreur création employé." };
  }
}

export async function updateEmployeeAction(data: {
  employeeId: string;
  name: string;
  email: string;
  permissions: string[];
  isActive: boolean;
}) {
  try {
    const { agencyId } = await requireAgencyAdmin();

    const employee = await prisma.user.findFirst({
      where: { id: data.employeeId, agencyId },
    });
    if (!employee || isAdminRole(String(employee.role))) {
      return { success: false, error: "Employé introuvable." };
    }

    const cleanPermissions = extractCleanPermissions(data.permissions);

    await prisma.user.update({
      where: { id: employee.id },
      data: {
        name: data.name.trim() || employee.name,
        email: data.email.trim().toLowerCase() || employee.email,
      },
    });

    await upsertUserMeta(agencyId, employee.id, (current) => ({
      ...current,
      permissions: cleanPermissions,
      isActive: data.isActive,
    }));

    await logActivity({
      action: "UPDATE",
      module: "Équipe",
      targetLabel: `Modification employé : ${data.name.trim() || employee.name}`,
      details: `Statut : ${data.isActive ? "Actif" : "Désactivé"} • ${cleanPermissions.length} droit(s)`,
      link: "/dashboard/equipe",
    });

    revalidatePath("/dashboard/equipe");
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur mise à jour employé.",
    };
  }
}

export async function resetEmployeePasswordAction(
  employeeId: string,
  newPassword: string
) {
  try {
    const { agencyId } = await requireAgencyAdmin();

    const cleanPwd = (newPassword || "").trim();
    if (cleanPwd.length < 4) {
      return {
        success: false,
        error: "Le nouveau mot de passe doit contenir au moins 4 caractères.",
      };
    }

    const employee = await prisma.user.findFirst({
      where: { id: employeeId, agencyId },
    });
    if (!employee || isAdminRole(String(employee.role))) {
      return { success: false, error: "Employé introuvable." };
    }

    const hashedPassword = await bcrypt.hash(cleanPwd, 10);
    const encPwd = encryptOwnerSecret(cleanPwd);

    await prisma.user.update({
      where: { id: employee.id },
      data: { password: hashedPassword },
    });

    await upsertUserMeta(agencyId, employee.id, (current) => ({
      ...current,
      encryptedPassword: encPwd,
    }));

    await logActivity({
      action: "UPDATE",
      module: "Équipe",
      targetLabel: `Mot de passe modifié : ${employee.name}`,
      details: `Compte : ${employee.email}`,
      link: "/dashboard/equipe",
    });

    revalidatePath("/dashboard/equipe");
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur réinitialisation mot de passe.",
    };
  }
}

export async function deleteEmployeeAction(employeeId: string) {
  try {
    const { agencyId } = await requireAgencyAdmin();

    const employee = await prisma.user.findFirst({
      where: { id: employeeId, agencyId },
    });
    if (!employee || isAdminRole(String(employee.role))) {
      return { success: false, error: "Impossible de supprimer ce compte." };
    }

    await deleteUserMeta(agencyId, employee.id);
    await prisma.user.delete({ where: { id: employee.id } });

    await logActivity({
      action: "DELETE",
      module: "Équipe",
      targetLabel: `Suppression employé : ${employee.name}`,
      details: `Compte supprimé : ${employee.email}`,
      link: "/dashboard/equipe",
    });

    revalidatePath("/dashboard/equipe");
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Erreur suppression employé.",
    };
  }
}

export async function pingPresenceAction() {
  try {
    const session = await auth();
    const user = session?.user as any;
    const userId = user?.id as string | undefined;
    const agencyId = user?.agencyId as string | undefined;
    if (!userId || !agencyId) return;

    const nowIso = new Date().toISOString();
    await upsertUserMeta(agencyId, userId, (current) => ({
      ...current,
      lastSeenAt: nowIso,
    }));
  } catch {
    // Non bloquant
  }
}