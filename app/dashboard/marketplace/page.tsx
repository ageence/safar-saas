export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { MarketplaceClient } from "./marketplace-client";

export default async function MarketplacePage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  const [listings, myPurchases, mySales] = await Promise.all([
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

  return (
    <MarketplaceClient
      currentAgencyId={agencyId}
      listings={listings.map((l) => ({
        id: l.id,
        title: l.title,
        category: l.category,
        destination: l.destination,
        departureDate: l.departureDate ? l.departureDate.toISOString() : null,
        netPrice: l.netPrice,
        suggestedPrice: l.suggestedPrice,
        commission: l.commission,
        totalSeats: l.totalSeats,
        availableSeats: l.availableSeats,
        status: l.status,
        sellerAgencyId: l.sellerAgencyId,
        sellerName: l.sellerAgency.name,
        sellerPhone: l.sellerAgency.phone,
      }))}
      myPurchases={myPurchases.map((p) => ({
        id: p.id,
        seatsCount: p.seatsCount,
        totalAmount: p.totalAmount,
        commission: p.commission,
        status: p.status,
        createdAt: p.createdAt.toISOString(),
        listingTitle: p.listing.title,
        sellerName: p.listing.sellerAgency.name,
      }))}
      mySales={mySales.map((s) => ({
        id: s.id,
        seatsCount: s.seatsCount,
        totalAmount: s.totalAmount,
        commission: s.commission,
        status: s.status,
        createdAt: s.createdAt.toISOString(),
        listingTitle: s.listing.title,
        buyerName: s.buyerAgency.name,
      }))}
    />
  );
}