"use server";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createOmraProgram(agencyId: string, data: any) {
  try {
    const program = await prisma.omraProgram.create({
      data: {
        title: data.title,
        departureDate: new Date(data.departureDate),
        returnDate: new Date(data.returnDate),
        agencyId: agencyId,
      },
    });
    revalidatePath("/dashboard/omra");
    return { success: true, programId: program.id };
  } catch (error) {
    return { success: false, error: "Erreur serveur" };
  }
}

export async function addRoomToProgram(
  programId: string,
  data: { hotelName: string; city: string; type: string; roomNumber?: string }
) {
  try {
    const capacity =
      data.type === "SINGLE" ? 1 : data.type === "DOUBLE" ? 2 : data.type === "TRIPLE" ? 3 : 4;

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
    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur création chambre" };
  }
}

export async function addBusToProgram(programId: string, name: string, capacity: number) {
  try {
    await prisma.bus.create({
      data: { name, capacity: Number(capacity) || 49, programId },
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
  }
) {
  try {
    await prisma.omraBooking.create({
      data: {
        programId,
        clientId: data.clientId,
        roomId: data.roomId || null,
        busId: data.busId || null,
        mahramId: data.mahramId || null,
        relationType: data.mahramId ? data.relationType || "Famille" : null,
        status: "INSCRIT",
      },
    });
    revalidatePath(`/dashboard/omra/${programId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur inscription pèlerin" };
  }
}