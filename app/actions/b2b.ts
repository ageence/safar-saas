"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { formatDestinationWithWilaya } from "@/lib/wilayas";
import {
  generateContractCodes,
  parseB2bOrderMeta,
  serializeB2bOrderMeta,
  type B2bOrderMeta,
} from "@/lib/b2b-contract";
import { logActivity } from "@/lib/audit-log";

export async function createB2bListingAction(data: {
  title: string;
  category: "OMRA" | "VOYAGE" | "QUOTA";
  destination: string;
  wilayaCode?: string;
  departureDate?: string;
  netPrice: number;
  suggestedPrice?: number;
  commission?: number;
  totalSeats: number;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const totalSeats = Math.max(1, Number(data.totalSeats) || 1);
    const netPrice = Math.max(0, Number(data.netPrice) || 0);
    const commission = Math.max(0, Number(data.commission) || 0);

    if (!data.title.trim() || !data.destination.trim()) {
      return {
        success: false,
        error: "Titre et destination sont obligatoires.",
      };
    }

    const formattedDestination = formatDestinationWithWilaya(
      data.destination,
      data.wilayaCode
    );

    await prisma.b2bListing.create({
      data: {
        title: data.title.trim(),
        category: data.category || "OMRA",
        destination: formattedDestination,
        departureDate: data.departureDate ? new Date(data.departureDate) : null,
        netPrice,
        suggestedPrice: data.suggestedPrice ? Number(data.suggestedPrice) : null,
        commission,
        totalSeats,
        availableSeats: totalSeats,
        status: "DISPONIBLE",
        sellerAgencyId: agencyId,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "B2B",
      targetLabel: `Publication B2B : ${data.title.trim()}`,
      details: `${formattedDestination} • ${totalSeats} places • Net : ${new Intl.NumberFormat("fr-DZ").format(netPrice)} DA`,
      link: "/dashboard/marketplace",
    });

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("createB2bListingAction error:", error);
    return {
      success: false,
      error: "Erreur lors de la publication de l'offre B2B.",
    };
  }
}

export async function updateB2bListingAction(data: {
  listingId: string;
  title: string;
  category: "OMRA" | "VOYAGE" | "QUOTA";
  destination: string;
  wilayaCode?: string;
  departureDate?: string;
  netPrice: number;
  suggestedPrice?: number;
  commission?: number;
  totalSeats: number;
  status: "DISPONIBLE" | "FERME";
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const existing = await prisma.b2bListing.findFirst({
      where: { id: data.listingId, sellerAgencyId: agencyId },
    });
    if (!existing) {
      return { success: false, error: "Offre introuvable ou accès refusé." };
    }

    const usedSeats = Math.max(0, existing.totalSeats - existing.availableSeats);
    const nextTotalSeats = Math.max(1, Number(data.totalSeats) || 1);
    if (nextTotalSeats < usedSeats) {
      return {
        success: false,
        error: `Impossible : ${usedSeats} place(s) sont déjà confirmées sur cette offre.`,
      };
    }

    const nextAvailable = nextTotalSeats - usedSeats;
    const nextStatus =
      data.status === "FERME"
        ? "FERME"
        : nextAvailable <= 0
        ? "EPUISE"
        : "DISPONIBLE";

    const formattedDestination = formatDestinationWithWilaya(
      data.destination,
      data.wilayaCode
    );

    await prisma.b2bListing.update({
      where: { id: existing.id },
      data: {
        title: data.title.trim(),
        category: data.category || "OMRA",
        destination: formattedDestination,
        departureDate: data.departureDate ? new Date(data.departureDate) : null,
        netPrice: Math.max(0, Number(data.netPrice) || 0),
        suggestedPrice: data.suggestedPrice ? Number(data.suggestedPrice) : null,
        commission: Math.max(0, Number(data.commission) || 0),
        totalSeats: nextTotalSeats,
        availableSeats: nextAvailable,
        status: nextStatus,
      },
    });

    await logActivity({
      action: "UPDATE",
      module: "B2B",
      targetLabel: `Offre B2B modifiée : ${data.title.trim()}`,
      details: `Statut : ${nextStatus} • Places libres : ${nextAvailable}/${nextTotalSeats}`,
      link: "/dashboard/marketplace",
    });

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("updateB2bListingAction error:", error);
    return {
      success: false,
      error: "Erreur lors de la modification de l'offre B2B.",
    };
  }
}

export async function deleteB2bListingAction(listingId: string) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return { success: false, error: "Non autorisé." };

    const existing = await prisma.b2bListing.findFirst({
      where: { id: listingId, sellerAgencyId: agencyId },
    });
    if (!existing) {
      return { success: false, error: "Offre introuvable ou accès refusé." };
    }

    const confirmedCount = await prisma.b2bOrder.count({
      where: { listingId: existing.id, status: "CONFIRME" },
    });
    if (confirmedCount > 0) {
      return {
        success: false,
        error: `Suppression bloquée : ${confirmedCount} contrat(s) confirmé(s) dépendent de cette offre. Modifiez son statut en "FERMÉ" pour conserver les preuves légales.`,
      };
    }

    await prisma.b2bListing.delete({ where: { id: existing.id } });

    await logActivity({
      action: "DELETE",
      module: "B2B",
      targetLabel: `Offre B2B supprimée : ${existing.title}`,
      link: "/dashboard/marketplace",
    });

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("deleteB2bListingAction error:", error);
    return {
      success: false,
      error: "Erreur lors de la suppression de l'offre B2B.",
    };
  }
}

export async function bookB2bSeatsAction(data: {
  listingId: string;
  seatsCount: number;
  notes?: string;
  passengers?: string;
}) {
  try {
    const session = await auth();
    const buyerAgencyId = session?.user?.agencyId;
    if (!buyerAgencyId) return { success: false, error: "Non autorisé." };

    const seatsCount = Math.max(1, Number(data.seatsCount) || 1);

    const [listing, buyerAgency] = await Promise.all([
      prisma.b2bListing.findUnique({ where: { id: data.listingId } }),
      prisma.agency.findUnique({
        where: { id: buyerAgencyId },
        select: { id: true, name: true, phone: true },
      }),
    ]);

    if (!listing) return { success: false, error: "Offre B2B introuvable." };
    if (listing.sellerAgencyId === buyerAgencyId) {
      return {
        success: false,
        error: "Tu ne peux pas réserver ta propre offre B2B.",
      };
    }
    if (listing.status === "FERME") {
      return {
        success: false,
        error: "Cette offre B2B est fermée par l'agence vendeuse.",
      };
    }
    if (listing.availableSeats < seatsCount) {
      return {
        success: false,
        error: `Seulement ${listing.availableSeats} place(s) disponible(s).`,
      };
    }

    const totalAmount = seatsCount * listing.netPrice;
    const totalCommission = seatsCount * (listing.commission || 0);
    const nowIso = new Date().toISOString();

    const meta: B2bOrderMeta = {
      buyerNotes: data.notes?.trim() || "",
      passengers: data.passengers?.trim() || "",
      contractNumber: "",
      verificationCode: "",
      requestedAt: nowIso,
      acceptedAt: "",
      rejectedAt: "",
      rejectionReason: "",
      sellerNote: "",
      paymentStatus: "NON_PAYE",
      paidAmount: 0,
      paymentMethod: "",
      paymentRef: "",
      paymentUpdatedAt: "",
    };

    await prisma.$transaction([
      prisma.b2bOrder.create({
        data: {
          listingId: listing.id,
          buyerAgencyId,
          seatsCount,
          unitPrice: listing.netPrice,
          totalAmount,
          commission: totalCommission,
          status: "EN_ATTENTE",
          notes: serializeB2bOrderMeta(meta),
        },
      }),
      prisma.notification.create({
        data: {
          agencyId: listing.sellerAgencyId,
          type: "B2B_REQUEST",
          title: "Nouvelle demande de réservation B2B",
          message: `${buyerAgency?.name || "Une agence"} demande ${seatsCount} place(s) sur "${listing.title}" (${new Intl.NumberFormat("fr-DZ").format(totalAmount)} DA). Validation requise.`,
          link: "/dashboard/marketplace",
        },
      }),
    ]);

    await logActivity({
      action: "CREATE",
      module: "B2B",
      targetLabel: `Demande B2B envoyée : ${listing.title}`,
      details: `${seatsCount} place(s) • Total Net : ${new Intl.NumberFormat("fr-DZ").format(totalAmount)} DA`,
      link: "/dashboard/marketplace",
    });

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("bookB2bSeatsAction error:", error);
    return {
      success: false,
      error: "Erreur lors de l'envoi de la demande B2B.",
    };
  }
}

export async function respondB2bOrderAction(data: {
  orderId: string;
  decision: "ACCEPT" | "REJECT";
  reasonOrNote?: string;
}) {
  try {
    const session = await auth();
    const sellerAgencyId = session?.user?.agencyId;
    if (!sellerAgencyId) return { success: false, error: "Non autorisé." };

    const order = await prisma.b2bOrder.findUnique({
      where: { id: data.orderId },
      include: {
        listing: { include: { sellerAgency: true } },
        buyerAgency: true,
      },
    });

    if (!order || order.listing.sellerAgencyId !== sellerAgencyId) {
      return { success: false, error: "Commande introuvable ou accès refusé." };
    }
    if (order.status !== "EN_ATTENTE") {
      return {
        success: false,
        error: "Cette demande a déjà été traitée.",
      };
    }

    const currentMeta = parseB2bOrderMeta(
      order.notes,
      order.createdAt.toISOString()
    );
    const nowIso = new Date().toISOString();

    if (data.decision === "ACCEPT") {
      const codes = generateContractCodes(order.id);
      const nextMeta: B2bOrderMeta = {
        ...currentMeta,
        contractNumber: codes.contractNumber,
        verificationCode: codes.verificationCode,
        acceptedAt: nowIso,
        sellerNote: data.reasonOrNote?.trim() || "",
      };

      const txResult = await prisma.$transaction(async (tx) => {
        const updatedListing = await tx.b2bListing.updateMany({
          where: {
            id: order.listingId,
            availableSeats: { gte: order.seatsCount },
          },
          data: {
            availableSeats: { decrement: order.seatsCount },
          },
        });

        if (updatedListing.count === 0) {
          return { ok: false as const };
        }

        const refreshed = await tx.b2bListing.findUnique({
          where: { id: order.listingId },
          select: { availableSeats: true },
        });

        if (refreshed && refreshed.availableSeats <= 0) {
          await tx.b2bListing.update({
            where: { id: order.listingId },
            data: { status: "EPUISE" },
          });
        }

        await tx.b2bOrder.update({
          where: { id: order.id },
          data: {
            status: "CONFIRME",
            notes: serializeB2bOrderMeta(nextMeta),
          },
        });

        await tx.notification.create({
          data: {
            agencyId: order.buyerAgencyId,
            type: "B2B_ACCEPTED",
            title: `Contrat B2B confirmé (${codes.contractNumber})`,
            message: `${order.listing.sellerAgency?.name || "L'agence vendeuse"} a accepté votre réservation de ${order.seatsCount} place(s) sur "${order.listing.title}". Votre contrat PDF est prêt.`,
            link: "/dashboard/marketplace",
          },
        });

        return { ok: true as const };
      });

      if (!txResult.ok) {
        return {
          success: false,
          error: "Stock insuffisant pour accepter cette demande.",
        };
      }

      await logActivity({
        action: "APPROVE",
        module: "B2B",
        targetLabel: `Contrat B2B accepté (${codes.contractNumber})`,
        details: `${order.buyerAgency?.name || "Agence"} • ${order.seatsCount} place(s) sur ${order.listing.title}`,
        link: "/dashboard/marketplace",
      });

      revalidatePath("/dashboard/marketplace");
      return { success: true };
    }

    const reason = data.reasonOrNote?.trim() || "Places non disponibles.";
    const rejectedMeta: B2bOrderMeta = {
      ...currentMeta,
      rejectedAt: nowIso,
      rejectionReason: reason,
    };

    await prisma.$transaction([
      prisma.b2bOrder.update({
        where: { id: order.id },
        data: {
          status: "REFUSE",
          notes: serializeB2bOrderMeta(rejectedMeta),
        },
      }),
      prisma.notification.create({
        data: {
          agencyId: order.buyerAgencyId,
          type: "B2B_REJECTED",
          title: "Demande B2B refusée",
          message: `${order.listing.sellerAgency?.name || "L'agence vendeuse"} a refusé votre demande sur "${order.listing.title}". Motif : ${reason}`,
          link: "/dashboard/marketplace",
        },
      }),
    ]);

    await logActivity({
      action: "REJECT",
      module: "B2B",
      targetLabel: `Demande B2B refusée : ${order.listing.title}`,
      details: `${order.buyerAgency?.name || "Agence"} • Motif : ${reason}`,
      link: "/dashboard/marketplace",
    });

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("respondB2bOrderAction error:", error);
    return {
      success: false,
      error: "Erreur lors du traitement de la demande B2B.",
    };
  }
}

export async function cancelPendingB2bOrderAction(orderId: string) {
  try {
    const session = await auth();
    const buyerAgencyId = session?.user?.agencyId;
    if (!buyerAgencyId) return { success: false, error: "Non autorisé." };

    const order = await prisma.b2bOrder.findUnique({
      where: { id: orderId },
      include: { listing: true, buyerAgency: true },
    });

    if (!order || order.buyerAgencyId !== buyerAgencyId) {
      return { success: false, error: "Commande introuvable." };
    }
    if (order.status !== "EN_ATTENTE") {
      return {
        success: false,
        error: "Seule une demande en attente peut être annulée directement.",
      };
    }

    await prisma.$transaction([
      prisma.b2bOrder.update({
        where: { id: order.id },
        data: { status: "ANNULE" },
      }),
      prisma.notification.create({
        data: {
          agencyId: order.listing.sellerAgencyId,
          type: "B2B_CANCELLED",
          title: "Demande B2B annulée",
          message: `${order.buyerAgency?.name || "L'agence acheteuse"} a annulé sa demande de ${order.seatsCount} place(s) sur "${order.listing.title}".`,
          link: "/dashboard/marketplace",
        },
      }),
    ]);

    await logActivity({
      action: "DELETE",
      module: "B2B",
      targetLabel: `Demande B2B annulée : ${order.listing.title}`,
      details: `${order.seatsCount} place(s)`,
      link: "/dashboard/marketplace",
    });

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("cancelPendingB2bOrderAction error:", error);
    return { success: false, error: "Erreur lors de l'annulation." };
  }
}

export async function updateB2bOrderPaymentAction(data: {
  orderId: string;
  paidAmount: number;
  paymentMethod: string;
  paymentRef?: string;
}) {
  try {
    const session = await auth();
    const sellerAgencyId = session?.user?.agencyId;
    if (!sellerAgencyId) return { success: false, error: "Non autorisé." };

    const order = await prisma.b2bOrder.findUnique({
      where: { id: data.orderId },
      include: { listing: { include: { sellerAgency: true } } },
    });

    if (!order || order.listing.sellerAgencyId !== sellerAgencyId) {
      return { success: false, error: "Commande introuvable ou accès refusé." };
    }
    if (order.status !== "CONFIRME") {
      return {
        success: false,
        error: "Le paiement ne peut être enregistré que sur un contrat confirmé.",
      };
    }

    const paidAmount = Math.max(0, Number(data.paidAmount) || 0);
    const paymentStatus =
      paidAmount >= order.totalAmount
        ? "PAYE"
        : paidAmount > 0
        ? "ACOMPTE"
        : "NON_PAYE";

    const currentMeta = parseB2bOrderMeta(
      order.notes,
      order.createdAt.toISOString()
    );

    const nextMeta: B2bOrderMeta = {
      ...currentMeta,
      paidAmount,
      paymentStatus,
      paymentMethod: data.paymentMethod.trim() || "Espèces / Virement",
      paymentRef: data.paymentRef?.trim() || "",
      paymentUpdatedAt: new Date().toISOString(),
    };

    await prisma.$transaction([
      prisma.b2bOrder.update({
        where: { id: order.id },
        data: { notes: serializeB2bOrderMeta(nextMeta) },
      }),
      prisma.notification.create({
        data: {
          agencyId: order.buyerAgencyId,
          type: "B2B_PAYMENT",
          title: `Paiement B2B mis à jour (${paymentStatus})`,
          message: `${order.listing.sellerAgency?.name || "Le vendeur"} a confirmé ${new Intl.NumberFormat("fr-DZ").format(paidAmount)} DA sur le contrat ${currentMeta.contractNumber || ""} (${order.listing.title}).`,
          link: "/dashboard/marketplace",
        },
      }),
    ]);

    await logActivity({
      action: "PAYMENT",
      module: "B2B",
      targetLabel: `Paiement contrat ${currentMeta.contractNumber || "B2B"} (${paymentStatus})`,
      details: `${new Intl.NumberFormat("fr-DZ").format(paidAmount)} DA via ${data.paymentMethod.trim() || "Virement"}`,
      link: "/dashboard/marketplace",
    });

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("updateB2bOrderPaymentAction error:", error);
    return {
      success: false,
      error: "Erreur lors de la mise à jour du paiement.",
    };
  }
}