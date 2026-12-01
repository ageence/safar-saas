"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function createOmraProgram(
  agencyId: string,
  data: {
    title: string;
    departureDate: string;
    returnDate: string;
    price: number;
    guideName?: string;
    guidePhone?: string;
  }
) {
  try {
    const program = await prisma.omraProgram.create({
      data: {
        title: data.title,
        departureDate: new Date(data.departureDate),
        returnDate: new Date(data.returnDate),
        price: Number(data.price) || 0,
        guideName: data.guideName || null,
        guidePhone: data.guidePhone || null,
        agencyId,
        guides: data.guideName
          ? {
              create: {
                name: data.guideName,
                phone: data.guidePhone || null,
                isPrincipal: true,
              },
            }
          : undefined,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Omra",
      targetLabel: `Nouveau programme Omra : ${program.title}`,
      details: `Tarif : ${new Intl.NumberFormat("fr-DZ").format(program.price)} DA • Départ : ${data.departureDate}`,
      link: `/dashboard/omra/${program.id}`,
    });

    revalidatePath("/dashboard/omra");
    return { success: true, programId: program.id };
  } catch (error) {
    return { success: false, error: "Erreur création programme" };
  }
}

export async function addGuideToProgram(
  programId: string,
  data: { name: string; phone?: string; isPrincipal: boolean }
) {
  try {
    if (data.isPrincipal) {
      await prisma.omraGuide.updateMany({
        where: { programId },
        data: { isPrincipal: false },
      });
    }
    await prisma.omraGuide.create({
      data: {
        name: data.name,
        phone: data.phone || null,
        isPrincipal: Boolean(data.isPrincipal),
        programId,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Omra",
      targetLabel: `Guide / Mourafiq ajouté : ${data.name}`,
      details: data.isPrincipal ? "Chef de groupe" : "Accompagnateur",
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur ajout guide" };
  }
}

export async function setPrincipalGuide(
  programId: string,
  guideId: string,
  isPrincipal: boolean
) {
  try {
    if (isPrincipal) {
      await prisma.omraGuide.updateMany({
        where: { programId },
        data: { isPrincipal: false },
      });
    }
    const updated = await prisma.omraGuide.update({
      where: { id: guideId },
      data: { isPrincipal },
    });

    await logActivity({
      action: "UPDATE",
      module: "Omra",
      targetLabel: `Rôle guide mis à jour : ${updated.name}`,
      details: isPrincipal ? "Défini comme guide principal" : "Retiré de principal",
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur mise à jour chef" };
  }
}

export async function deleteGuideFromProgram(programId: string, guideId: string) {
  try {
    const guide = await prisma.omraGuide.findUnique({
      where: { id: guideId },
      select: { name: true },
    });
    await prisma.omraGuide.delete({ where: { id: guideId } });

    await logActivity({
      action: "DELETE",
      module: "Omra",
      targetLabel: `Guide supprimé : ${guide?.name || guideId}`,
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur suppression guide" };
  }
}

export async function addRoomToProgram(
  programId: string,
  data: { hotelName: string; city: string; type: string; roomNumber?: string }
) {
  try {
    const capacity =
      data.type === "SINGLE"
        ? 1
        : data.type === "DOUBLE"
        ? 2
        : data.type === "TRIPLE"
        ? 3
        : 4;

    await prisma.room.create({
      data: {
        hotelName: data.hotelName,
        city: data.city,
        type: data.type,
        capacity,
        roomNumber: data.roomNumber || null,
        programId,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Omra",
      targetLabel: `Chambre ajoutée : ${data.hotelName} (${data.city})`,
      details: `Type : ${data.type}${data.roomNumber ? ` • N° ${data.roomNumber}` : ""}`,
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur création chambre" };
  }
}

export async function addBusToProgram(
  programId: string,
  name: string,
  capacity: number
) {
  try {
    await prisma.bus.create({
      data: { name, capacity: Number(capacity) || 49, programId },
    });

    await logActivity({
      action: "CREATE",
      module: "Omra",
      targetLabel: `Bus ajouté : ${name}`,
      details: `Capacité : ${Number(capacity) || 49} places`,
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur création bus" };
  }
}

export async function addPilgrimToProgram(
  programId: string,
  data: {
    clientId: string;
    roomId?: string;
    busId?: string;
    mahramId?: string;
    relationType?: string;
    totalPrice: number;
    paidAmount: number;
    visaStatus: string;
    passportReady: boolean;
  }
) {
  try {
    const [client, program] = await Promise.all([
      prisma.client.findUnique({
        where: { id: data.clientId },
        select: { firstName: true, lastName: true },
      }),
      prisma.omraProgram.findUnique({
        where: { id: programId },
        select: { title: true },
      }),
    ]);

    await prisma.omraBooking.create({
      data: {
        programId,
        clientId: data.clientId,
        roomId: data.roomId || null,
        busId: data.busId || null,
        mahramId: data.mahramId || null,
        relationType: data.mahramId ? data.relationType || "Famille" : null,
        totalPrice: Number(data.totalPrice) || 0,
        paidAmount: Number(data.paidAmount) || 0,
        visaStatus: data.visaStatus || "EN_ATTENTE",
        passportReady: Boolean(data.passportReady),
        status: "INSCRIT",
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Omra",
      targetLabel: `Pèlerin inscrit : ${client?.firstName || ""} ${client?.lastName || ""}`.trim(),
      details: `${program?.title || "Omra"} • Tarif : ${new Intl.NumberFormat("fr-DZ").format(Number(data.totalPrice) || 0)} DA • Versé : ${new Intl.NumberFormat("fr-DZ").format(Number(data.paidAmount) || 0)} DA`,
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur inscription pèlerin" };
  }
}

export async function updatePilgrimPaymentAndStatus(
  programId: string,
  bookingId: string,
  data: { paidAmount: number; visaStatus: string; passportReady: boolean }
) {
  try {
    const existing = await prisma.omraBooking.findUnique({
      where: { id: bookingId },
      include: { client: { select: { firstName: true, lastName: true } } },
    });

    await prisma.omraBooking.update({
      where: { id: bookingId },
      data: {
        paidAmount: Number(data.paidAmount) || 0,
        visaStatus: data.visaStatus,
        passportReady: data.passportReady,
      },
    });

    const paidChanged =
      existing && Number(data.paidAmount) !== Number(existing.paidAmount);

    await logActivity({
      action: paidChanged ? "PAYMENT" : "UPDATE",
      module: "Omra",
      targetLabel: `Dossier pèlerin mis à jour : ${existing?.client?.firstName || ""} ${existing?.client?.lastName || ""}`.trim(),
      details: `Payé : ${new Intl.NumberFormat("fr-DZ").format(Number(data.paidAmount) || 0)} DA • Visa : ${data.visaStatus} • Passeport : ${data.passportReady ? "Prêt" : "En attente"}`,
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur mise à jour pèlerin" };
  }
}

export async function deletePilgrimFromProgram(
  programId: string,
  bookingId: string
) {
  try {
    const existing = await prisma.omraBooking.findUnique({
      where: { id: bookingId },
      include: { client: { select: { firstName: true, lastName: true } } },
    });

    await prisma.omraBooking.delete({ where: { id: bookingId } });

    await logActivity({
      action: "DELETE",
      module: "Omra",
      targetLabel: `Pèlerin retiré : ${existing?.client?.firstName || ""} ${existing?.client?.lastName || ""}`.trim(),
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur suppression" };
  }
}