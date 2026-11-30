export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { parseDestinationWithWilaya } from "@/lib/wilayas";
import { MarketplaceClient } from "./marketplace-client";

export default async function MarketplacePage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  let listings: any[] = [];
  let myPurchases: any[] = [];
  let mySales: any[] = [];

  try {
    const [rawListings, rawPurchases, rawSales] = await Promise.all([
      prisma.b2bListing.findMany({
        include: { sellerAgency: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.b2bOrder.findMany({
        where: { buyerAgencyId: agencyId },
        include: { listing: { include: { sellerAgency: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.b2bOrder.findMany({
        where: { listing: { sellerAgencyId: agencyId } },
        include: { listing: true, buyerAgency: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    listings = rawListings.map((l) => {
      const parsed = parseDestinationWithWilaya(l.destination);
      return {
        id: l.id,
        title: l.title,
        category: l.category,
        destination: parsed.cleanDestination,
        wilayaCode: parsed.wilayaCode,
        wilayaNameFr: parsed.wilayaNameFr,
        wilayaNameAr: parsed.wilayaNameAr,
        wilayaLabel: parsed.wilayaLabel,
        departureDate: l.departureDate ? l.departureDate.toISOString() : null,
        createdAt: l.createdAt.toISOString(),
        netPrice: l.netPrice || 0,
        suggestedPrice: l.suggestedPrice || null,
        commission: l.commission || 0,
        totalSeats: l.totalSeats || 0,
        availableSeats: l.availableSeats || 0,
        status: l.status,
        sellerAgencyId: l.sellerAgencyId,
        sellerName: l.sellerAgency?.name || "Agence",
        sellerPhone: l.sellerAgency?.phone || null,
      };
    });

    myPurchases = rawPurchases.map((p) => ({
      id: p.id,
      seatsCount: p.seatsCount || 0,
      totalAmount: p.totalAmount || 0,
      commission: p.commission || 0,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
      listingTitle: p.listing?.title || "Offre B2B",
      sellerName: p.listing?.sellerAgency?.name || "Agence",
    }));

    mySales = rawSales.map((s) => ({
      id: s.id,
      seatsCount: s.seatsCount || 0,
      totalAmount: s.totalAmount || 0,
      commission: s.commission || 0,
      status: s.status,
      createdAt: s.createdAt.toISOString(),
      listingTitle: s.listing?.title || "Offre B2B",
      buyerName: s.buyerAgency?.name || "Agence",
    }));
  } catch (err) {
    console.error("MarketplacePage error:", err);
  }

  return (
    <MarketplaceClient
      currentAgencyId={agencyId}
      listings={listings}
      myPurchases={myPurchases}
      mySales={mySales}
    />
  );
}