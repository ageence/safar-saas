"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function createClient(formData: FormData) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;

  if (!agencyId) {
    throw new Error("Non autorisé");
  }

  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const passport = String(formData.get("passport") || "").trim() || null;
  const source = String(formData.get("source") || "AGENCE").trim();

  await prisma.client.create({
    data: {
      firstName,
      lastName,
      phone,
      passport,
      source,
      agencyId,
    },
  });

  await logActivity({
    action: "CREATE",
    module: "Clients",
    targetLabel: `Nouveau client : ${firstName} ${lastName}`,
    details: `Tél : ${phone} • Source : ${source}`,
    link: "/dashboard/clients",
  });

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/crm");
  revalidatePath("/dashboard/visas");
  revalidatePath("/dashboard/omra");
  revalidatePath("/dashboard/dettes");
  revalidatePath("/dashboard/facturation");
  revalidatePath("/dashboard");
}

export async function createClientAction(data: {
  firstName: string;
  lastName: string;
  phone: string;
  passport?: string;
  email?: string;
  source?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return { success: false, error: "Non autorisé." };
    }

    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const phone = data.phone.trim();
    const source = (data.source || "AGENCE").trim();

    if (!firstName || !lastName || !phone) {
      return {
        success: false,
        error: "Nom, prénom et téléphone sont obligatoires.",
      };
    }

    const created = await prisma.client.create({
      data: {
        firstName,
        lastName,
        phone,
        email: data.email?.trim() || null,
        passport: data.passport?.trim() || null,
        source,
        agencyId,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Clients",
      targetLabel: `Nouveau client : ${firstName} ${lastName}`,
      details: `Tél : ${phone}${data.passport?.trim() ? ` • Passeport : ${data.passport.trim()}` : ""} • Source : ${source}`,
      link: "/dashboard/clients",
    });

    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard/visas");
    revalidatePath("/dashboard/omra");
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard");

    return { success: true, clientId: created.id };
  } catch (err: any) {
    console.error("createClientAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de l'ajout du client.",
    };
  }
}

export async function updateClientBookingAction(data: {
  clientId: string;
  bookingId?: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  passport?: string;
  nationality?: string;
  source?: string;
  notes?: string;
  bookingStatus?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return { success: false, error: "Non autorisé" };
    }

    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const phone = data.phone.trim();

    if (!firstName || !lastName || !phone) {
      return {
        success: false,
        error: "Nom, prénom et téléphone sont obligatoires.",
      };
    }

    await prisma.client.updateMany({
      where: { id: data.clientId, agencyId },
      data: {
        firstName,
        lastName,
        phone,
        email: data.email?.trim() || null,
        passport: data.passport?.trim() || null,
        nationality: data.nationality?.trim() || null,
        source: data.source?.trim() || "AGENCE",
        notes: data.notes?.trim() || null,
      },
    });

    if (data.bookingId && data.bookingStatus) {
      await prisma.booking.updateMany({
        where: { id: data.bookingId, agencyId },
        data: { status: data.bookingStatus },
      });
    }

    await logActivity({
      action: "UPDATE",
      module: "Clients",
      targetLabel: `Fiche client modifiée : ${firstName} ${lastName}`,
      details: `Tél : ${phone}${data.bookingStatus ? ` • Statut : ${data.bookingStatus}` : ""}`,
      link: "/dashboard/clients",
    });

    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("updateClientBookingAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la modification.",
    };
  }
}

export async function deleteClientBookingAction(data: {
  bookingId: string;
  clientId?: string;
  deleteClientAlso?: boolean;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return { success: false, error: "Non autorisé" };
    }

    const existingBooking = await prisma.booking.findFirst({
      where: { id: data.bookingId, agencyId },
      include: {
        client: { select: { firstName: true, lastName: true } },
        offer: { select: { title: true } },
      },
    });

    const fullName = existingBooking?.client
      ? `${existingBooking.client.firstName} ${existingBooking.client.lastName}`
      : "Client";

    if (data.deleteClientAlso && data.clientId) {
      await prisma.client.deleteMany({
        where: { id: data.clientId, agencyId },
      });
    } else {
      await prisma.booking.deleteMany({
        where: { id: data.bookingId, agencyId },
      });
    }

    await logActivity({
      action: "DELETE",
      module: "Clients",
      targetLabel: data.deleteClientAlso
        ? `Suppression définitive client : ${fullName}`
        : `Suppression réservation : ${fullName}`,
      details: existingBooking?.offer?.title
        ? `Voyage : ${existingBooking.offer.title}`
        : undefined,
      link: "/dashboard/clients",
    });

    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteClientBookingAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la suppression.",
    };
  }
}