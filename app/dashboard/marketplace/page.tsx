export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { parseDestinationWithWilaya } from "@/lib/wilayas";
import { getCleanAgencyLocation, parseB2bOrderMeta } from "@/lib/b2b-contract";
import { MarketplaceClient } from "./marketplace-client";

export default async function MarketplacePage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  let listings: any[] = [];
  let myPurchases: any[] = [];
  let mySales: any[] = [];

  try {
    const [rawListings, rawPurchases, rawSales, confirmedStats] =
      await Promise.all([
        prisma.b2bListing.findMany({
          include: {
            sellerAgency: {
              select: { id: true, name: true, phone: true, address: true },
            },
            _count: { select: { orders: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.b2bOrder.findMany({
          where: { buyerAgencyId: agencyId },
          include: {
            buyerAgency: {
              select: { id: true, name: true, phone: true, address: true },
            },
            listing: {
              include: {
                sellerAgency: {
                  select: { id: true, name: true, phone: true, address: true },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.b2bOrder.findMany({
          where: { listing: { sellerAgencyId: agencyId } },
          include: {
            listing: {
              include: {
                sellerAgency: {
                  select: { id: true, name: true, phone: true, address: true },
                },
              },
            },
            buyerAgency: {
              select: { id: true, name: true, phone: true, address: true },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.b2bOrder.findMany({
          where: { status: "CONFIRME" },
          select: { listing: { select: { sellerAgencyId: true } } },
        }),
      ]);

    const sellerTrustCount: Record<string, number> = {};
    for (const row of confirmedStats) {
      const sid = row.listing?.sellerAgencyId;
      if (sid) {
        sellerTrustCount[sid] = (sellerTrustCount[sid] || 0) + 1;
      }
    }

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
        ordersCount: l._count.orders,
        sellerAgencyId: l.sellerAgencyId,
        sellerName: l.sellerAgency?.name || "Agence",
        sellerPhone: l.sellerAgency?.phone || null,
        sellerAddress: getCleanAgencyLocation(l.sellerAgency?.address),
        sellerConfirmedDeals: sellerTrustCount[l.sellerAgencyId] || 0,
      };
    });

    const mapOrder = (o: any) => {
      const parsedDest = parseDestinationWithWilaya(o.listing?.destination || "");
      const meta = parseB2bOrderMeta(o.notes, o.createdAt.toISOString());
      return {
        id: o.id,
        seatsCount: o.seatsCount || 0,
        unitPrice: o.unitPrice || 0,
        totalAmount: o.totalAmount || 0,
        commission: o.commission || 0,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
        listingId: o.listingId,
        listingTitle: o.listing?.title || "Offre B2B",
        listingCategory: o.listing?.category || "OMRA",
        listingDestination: parsedDest.cleanDestination,
        listingWilaya: parsedDest.wilayaLabel,
        listingDepartureDate: o.listing?.departureDate
          ? o.listing.departureDate.toISOString()
          : null,
        sellerName: o.listing?.sellerAgency?.name || "Agence Vendeuse",
        sellerPhone: o.listing?.sellerAgency?.phone || "",
        sellerAddress: getCleanAgencyLocation(o.listing?.sellerAgency?.address),
        buyerName: o.buyerAgency?.name || "Agence Acheteuse",
        buyerPhone: o.buyerAgency?.phone || "",
        buyerAddress: getCleanAgencyLocation(o.buyerAgency?.address),
        meta,
      };
    };

    myPurchases = rawPurchases.map(mapOrder);
    mySales = rawSales.map(mapOrder);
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