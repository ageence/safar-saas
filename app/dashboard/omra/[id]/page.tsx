import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import { formatAgencyAddress } from "@/lib/agency-address";
import { OmraDetailClient } from "./omra-detail-client";

export const instant = false;

export default async function OmraDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const program = await prisma.omraProgram.findUnique({
    where: { id: resolvedParams.id },
    include: {
      agency: true,
      guides: { orderBy: [{ isPrincipal: "desc" }, { createdAt: "asc" }] },
      rooms: { include: { bookings: { include: { client: true } } } },
      buses: { include: { bookings: { include: { client: true } } } },
      bookings: {
        include: {
          client: true,
          mahram: { include: { client: true } },
          dependents: { include: { client: true } },
          room: true,
          bus: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!program) return notFound();

  const clients = await prisma.client.findMany({
    where: { agencyId: program.agencyId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      passport: true,
      passportExpiry: true,
      birthDate: true,
      nationality: true,
    },
  });

  return (
    <OmraDetailClient
      agency={{
        name: program.agency.name,
        phone: program.agency.phone,
        address: formatAgencyAddress(program.agency.address),
      }}
      program={{
        id: program.id,
        title: program.title,
        price: program.price,
        departureDate: program.departureDate.toISOString(),
        returnDate: program.returnDate.toISOString(),
        guides: program.guides.map((g) => ({
          id: g.id,
          name: g.name,
          phone: g.phone,
          isPrincipal: g.isPrincipal,
        })),
        rooms: program.rooms.map((r) => ({
          id: r.id,
          hotelName: r.hotelName,
          city: r.city,
          type: r.type,
          capacity: r.capacity,
          roomNumber: r.roomNumber,
          occupied: r.bookings.length,
        })),
        buses: program.buses.map((b) => ({
          id: b.id,
          name: b.name,
          capacity: b.capacity,
          occupied: b.bookings.length,
        })),
        bookings: program.bookings.map((bk) => ({
          id: bk.id,
          status: bk.status,
          relationType: bk.relationType,
          seatNumber: bk.seatNumber ?? null,
          totalPrice: bk.totalPrice,
          paidAmount: bk.paidAmount,
          visaStatus: bk.visaStatus,
          passportReady: bk.passportReady,
          client: {
            id: bk.client.id,
            firstName: bk.client.firstName,
            lastName: bk.client.lastName,
            phone: bk.client.phone,
            passport: bk.client.passport,
            birthDate: bk.client.birthDate
              ? bk.client.birthDate.toISOString()
              : null,
            passportExpiry: bk.client.passportExpiry
              ? bk.client.passportExpiry.toISOString()
              : null,
            nationality: bk.client.nationality || null,
          },
          mahram: bk.mahram
            ? {
                id: bk.mahram.id,
                firstName: bk.mahram.client.firstName,
                lastName: bk.mahram.client.lastName,
              }
            : null,
          room: bk.room
            ? {
                id: bk.room.id,
                type: bk.room.type,
                hotelName: bk.room.hotelName,
                roomNumber: bk.room.roomNumber,
                city: bk.room.city,
              }
            : null,
          bus: bk.bus ? { id: bk.bus.id, name: bk.bus.name } : null,
        })),
      }}
      clients={clients.map((c) => ({
        ...c,
        passportExpiry: c.passportExpiry
          ? c.passportExpiry.toISOString()
          : null,
        birthDate: c.birthDate ? c.birthDate.toISOString() : null,
      }))}
    />
  );
}