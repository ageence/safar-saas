"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function assignBusSeatAction(params: {
  programId: string;
  busId: string;
  seatNumber: number;
  bookingId: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const program = await prisma.omraProgram.findFirst({
      where: { id: params.programId, agencyId },
    });
    if (!program) return { success: false, error: "Programme introuvable." };

    // Libérer ce siège s'il était déjà occupé par un autre pèlerin du même bus
    await prisma.omraBooking.updateMany({
      where: {
        programId: params.programId,
        busId: params.busId,
        seatNumber: params.seatNumber,
        NOT: { id: params.bookingId },
      },
      data: { seatNumber: null },
    });

    await prisma.omraBooking.update({
      where: { id: params.bookingId },
      data: {
        busId: params.busId,
        seatNumber: params.seatNumber,
      },
    });

    revalidatePath(`/dashboard/omra/${params.programId}`);
    revalidatePath("/dashboard/outils");
    return { success: true };
  } catch (error) {
    console.error("assignBusSeatAction error:", error);
    return { success: false, error: "Erreur lors de l'attribution du siège." };
  }
}

export async function releaseBusSeatAction(programId: string, bookingId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const booking = await prisma.omraBooking.findFirst({
      where: { id: bookingId, program: { agencyId } },
    });
    if (!booking) return { success: false, error: "Réservation introuvable." };

    await prisma.omraBooking.update({
      where: { id: booking.id },
      data: { seatNumber: null },
    });

    revalidatePath(`/dashboard/omra/${programId}`);
    revalidatePath("/dashboard/outils");
    return { success: true };
  } catch (error) {
    console.error("releaseBusSeatAction error:", error);
    return { success: false, error: "Erreur lors de la libération du siège." };
  }
}