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
      details: `Tarif : ${new Intl.NumberFormat("fr-DZ").format(Math.max(0, Number(data.price) || 0))} DA • Statut : ${data.status || "OUVERT"}`,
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