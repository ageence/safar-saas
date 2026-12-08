"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function updateOmraProgramAction(data: {
  programId: string;
  title: string;
  departureDate: string;
  returnDate: string;
  price: number;
  guideName?: string;
  guidePhone?: string;
  status: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const title = data.title.trim();
    if (!title || !data.departureDate || !data.returnDate) {
      return {
        success: false,
        error: "Titre, date de départ et date de retour requis.",
      };
    }

    await prisma.omraProgram.updateMany({
      where: { id: data.programId, agencyId },
      data: {
        title,
        departureDate: new Date(data.departureDate),
        returnDate: new Date(data.returnDate),
        price: Math.max(0, Number(data.price) || 0),
        guideName: data.guideName?.trim() || null,
        guidePhone: data.guidePhone?.trim() || null,
        status: data.status || "OUVERT",
      },
    });

    await logActivity({
      action: "UPDATE",
      module: "Omra",
      targetLabel: `Programme Omra modifié : ${title}`,
      details: `Tarif : ${new Intl.NumberFormat("fr-DZ").format(
        Math.max(0, Number(data.price) || 0)
      )} DA • Statut : ${data.status || "OUVERT"}`,
      link: `/dashboard/omra/${data.programId}`,
    });

    revalidatePath("/dashboard/omra");
    revalidatePath(`/dashboard/omra/${data.programId}`);
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("updateOmraProgramAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la modification.",
    };
  }
}

export async function deleteOmraProgramAction(programId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const program = await prisma.omraProgram.findFirst({
      where: { id: programId, agencyId },
      select: { id: true, title: true },
    });
    if (!program) return { success: false, error: "Programme introuvable." };

    await prisma.omraBooking.updateMany({
      where: { programId: program.id },
      data: { mahramId: null },
    });

    await prisma.omraProgram.delete({
      where: { id: program.id },
    });

    await logActivity({
      action: "DELETE",
      module: "Omra",
      targetLabel: `Programme Omra supprimé : ${program.title}`,
      link: "/dashboard/omra",
    });

    revalidatePath("/dashboard/omra");
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteOmraProgramAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la suppression.",
    };
  }
}

export async function updatePilgrimFullAction(
  programId: string,
  bookingId: string,
  data: {
    firstName: string;
    lastName: string;
    phone: string;
    passport?: string;
    passportExpiry?: string;
    birthDate?: string;
    nationality?: string;
    roomId?: string | null;
    createNewRoom?: boolean;
    newHotelName?: string;
    newHotelCity?: string;
    newRoomType?: string;
    newRoomNumber?: string;
    busId?: string | null;
    seatNumber?: number | null;
    mahramId?: string | null;
    relationType?: string | null;
    totalPrice: number;
    paidAmount: number;
    visaStatus: string;
    passportReady: boolean;
    status?: string;
  }
) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const existingBooking = await prisma.omraBooking.findFirst({
      where: { id: bookingId, programId, program: { agencyId } },
      select: { id: true, clientId: true },
    });
    if (!existingBooking) {
      return { success: false, error: "Inscription pèlerin introuvable." };
    }

    const cleanFirstName = data.firstName.trim();
    const cleanLastName = data.lastName.trim();
    const cleanPhone = data.phone.trim();
    if (!cleanFirstName || !cleanLastName || !cleanPhone) {
      return {
        success: false,
        error: "Prénom, nom et téléphone du client sont obligatoires.",
      };
    }

    const capacityMap: Record<string, number> = {
      SINGLE: 1,
      DOUBLE: 2,
      TRIPLE: 3,
      QUADRUPLE: 4,
    };

    const safeMahramId =
      data.mahramId && data.mahramId !== bookingId ? data.mahramId : null;

    await prisma.$transaction(async (tx) => {
      // 1. Créer une nouvelle chambre/hôtel à la volée si demandé
      let resolvedRoomId: string | null = data.roomId || null;
      if (data.createNewRoom && data.newHotelName?.trim()) {
        const rType = data.newRoomType || "QUADRUPLE";
        const createdRoom = await tx.room.create({
          data: {
            programId,
            hotelName: data.newHotelName.trim(),
            city: data.newHotelCity || "MAKKAH",
            type: rType,
            capacity: capacityMap[rType] || 4,
            roomNumber: data.newRoomNumber?.trim() || null,
          },
        });
        resolvedRoomId = createdRoom.id;
      }

      // 2. Mettre à jour la fiche Client
      await tx.client.update({
        where: { id: existingBooking.clientId },
        data: {
          firstName: cleanFirstName,
          lastName: cleanLastName,
          phone: cleanPhone,
          passport: data.passport?.trim().toUpperCase() || null,
          passportExpiry: data.passportExpiry
            ? new Date(data.passportExpiry)
            : null,
          birthDate: data.birthDate ? new Date(data.birthDate) : null,
          nationality: data.nationality?.trim() || null,
        },
      });

      // 3. Mettre à jour l'inscription Omra (chambre, bus, siège, mahram, prix, visa)
      await tx.omraBooking.update({
        where: { id: bookingId },
        data: {
          roomId: resolvedRoomId,
          busId: data.busId || null,
          seatNumber:
            typeof data.seatNumber === "number" && data.seatNumber > 0
              ? data.seatNumber
              : null,
          mahramId: safeMahramId,
          relationType: safeMahramId ? data.relationType || "Épouse" : null,
          totalPrice: Math.max(0, Number(data.totalPrice) || 0),
          paidAmount: Math.max(0, Number(data.paidAmount) || 0),
          visaStatus: data.visaStatus || "EN_ATTENTE",
          passportReady: Boolean(data.passportReady),
          status: data.status || "INSCRIT",
        },
      });

      // 4. Synchroniser nom & téléphone sur Factures, Devis et Dettes liés au client
      const fullName = `${cleanFirstName} ${cleanLastName}`.trim();
      await Promise.all([
        tx.invoice.updateMany({
          where: { agencyId, clientId: existingBooking.clientId },
          data: { clientName: fullName, clientPhone: cleanPhone },
        }),
        tx.quote.updateMany({
          where: { agencyId, clientId: existingBooking.clientId },
          data: { clientName: fullName, clientPhone: cleanPhone },
        }),
        tx.debt.updateMany({
          where: { agencyId, clientId: existingBooking.clientId },
          data: { partyName: fullName, partyPhone: cleanPhone },
        }),
      ]);
    });

    await logActivity({
      action: "UPDATE",
      module: "Omra",
      targetLabel: `Pèlerin modifié : ${cleanFirstName} ${cleanLastName}`,
      details: `Tarif : ${new Intl.NumberFormat("fr-DZ").format(
        Math.max(0, Number(data.totalPrice) || 0)
      )} DA • Payé : ${new Intl.NumberFormat("fr-DZ").format(
        Math.max(0, Number(data.paidAmount) || 0)
      )} DA`,
      link: `/dashboard/omra/${programId}`,
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    revalidatePath("/dashboard/omra");
    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard/dettes");
    revalidatePath("/suivi");
    return { success: true };
  } catch (err: any) {
    console.error("updatePilgrimFullAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la modification du pèlerin.",
    };
  }
}

export async function updateRoomAction(
  programId: string,
  roomId: string,
  data: {
    hotelName: string;
    city: string;
    type: string;
    roomNumber?: string;
  }
) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    const capacityMap: Record<string, number> = {
      SINGLE: 1,
      DOUBLE: 2,
      TRIPLE: 3,
      QUADRUPLE: 4,
    };

    await prisma.room.updateMany({
      where: { id: roomId, programId },
      data: {
        hotelName: data.hotelName.trim(),
        city: data.city,
        type: data.type,
        capacity: capacityMap[data.type] || 4,
        roomNumber: data.roomNumber?.trim() || null,
      },
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (err: any) {
    console.error("updateRoomAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la modification de la chambre.",
    };
  }
}

export async function updateBusAction(
  programId: string,
  busId: string,
  data: { name: string; capacity: number }
) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé" };

    await prisma.bus.updateMany({
      where: { id: busId, programId },
      data: {
        name: data.name.trim(),
        capacity: Math.max(1, Number(data.capacity) || 49),
      },
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (err: any) {
    console.error("updateBusAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la modification du bus.",
    };
  }
}