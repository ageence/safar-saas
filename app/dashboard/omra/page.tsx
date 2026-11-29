export const instant = false;

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { OmraListClient } from "./omra-list-client";

export default async function OmraPage() {
  const session = await auth();
  if (!session?.user?.agencyId) redirect("/login");

  const programs = await prisma.omraProgram.findMany({
    where: { agencyId: session.user.agencyId },
    include: {
      _count: {
        select: { bookings: true, rooms: true, buses: true },
      },
    },
    orderBy: { departureDate: "desc" },
  });

  const serializedPrograms = programs.map((p) => ({
    id: p.id,
    title: p.title,
    status: p.status,
    price: p.price,
    guideName: p.guideName,
    guidePhone: p.guidePhone,
    departureDate: p.departureDate.toISOString(),
    returnDate: p.returnDate.toISOString(),
    bookingsCount: p._count.bookings,
    roomsCount: p._count.rooms,
    busesCount: p._count.buses,
  }));

  return (
    <OmraListClient
      agencyId={session.user.agencyId}
      programs={serializedPrograms}
    />
  );
}