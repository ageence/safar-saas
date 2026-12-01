export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import ClientsClient from "./clients-client";

export default async function ClientsPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  const [rawBookings, rawClients, rawOffers] = await Promise.all([
    prisma.booking.findMany({
      where: { agencyId },
      include: { client: true, offer: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.client.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.offer.findMany({
      where: { agencyId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, destination: true, price: true },
    }),
  ]);

  const bookings = rawBookings.map((b) => ({
    id: b.id,
    status: b.status,
    createdAt: b.createdAt.toISOString(),
    clientId: b.clientId,
    offerId: b.offerId,
    client: b.client
      ? {
          id: b.client.id,
          firstName: b.client.firstName,
          lastName: b.client.lastName,
          phone: b.client.phone,
          email: b.client.email,
          passport: b.client.passport,
          nationality: b.client.nationality,
          source: b.client.source,
          status: b.client.status,
          notes: b.client.notes,
        }
      : null,
    offer: b.offer
      ? {
          id: b.offer.id,
          title: b.offer.title,
          destination: b.offer.destination,
          price: b.offer.price,
        }
      : null,
  }));

  const clients = rawClients.map((c) => ({
    id: c.id,
    firstName: c.firstName,
    lastName: c.lastName,
    phone: c.phone,
    email: c.email,
    passport: c.passport,
    nationality: c.nationality,
    source: c.source,
    status: c.status,
    notes: c.notes,
    createdAt: c.createdAt.toISOString(),
  }));

  const offers = rawOffers.map((o) => ({
    id: o.id,
    title: o.title,
    destination: o.destination,
    price: o.price,
  }));

  return (
    <ClientsClient bookings={bookings} clients={clients} offers={offers} />
  );
}