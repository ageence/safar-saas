"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { formatDestinationWithWilaya } from "@/lib/wilayas";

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

export async function bookB2bSeatsAction(data: {
  listingId: string;
  seatsCount: number;
  notes?: string;
}) {
  try {
    const session = await auth();
    const buyerAgencyId = session?.user?.agencyId;
    if (!buyerAgencyId) return { success: false, error: "Non autorisé." };

    const seatsCount = Math.max(1, Number(data.seatsCount) || 1);

    const listing = await prisma.b2bListing.findUnique({
      where: { id: data.listingId },
    });

    if (!listing) return { success: false, error: "Offre B2B introuvable." };
    if (listing.sellerAgencyId === buyerAgencyId) {
      return {
        success: false,
        error: "Tu ne peux pas réserver ta propre offre B2B.",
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
    const nextAvailable = listing.availableSeats - seatsCount;

    await prisma.$transaction([
      prisma.b2bOrder.create({
        data: {
          listingId: listing.id,
          buyerAgencyId,
          seatsCount,
          unitPrice: listing.netPrice,
          totalAmount,
          commission: totalCommission,
          status: "CONFIRME",
          notes: data.notes?.trim() || null,
        },
      }),
      prisma.b2bListing.update({
        where: { id: listing.id },
        data: {
          availableSeats: nextAvailable,
          status: nextAvailable <= 0 ? "EPUISE" : "DISPONIBLE",
        },
      }),
    ]);

    revalidatePath("/dashboard/marketplace");
    return { success: true };
  } catch (error) {
    console.error("bookB2bSeatsAction error:", error);
    return { success: false, error: "Erreur lors de la réservation B2B." };
  }
}