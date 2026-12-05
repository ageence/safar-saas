"use server";

import prisma from "@/lib/prisma";
import { formatAgencyAddress } from "@/lib/agency-address";

export type TrackedDossierResult = {
  agency: {
    id: string;
    name: string;
    phone: string | null;
    address: string;
  };
  client: {
    firstName: string;
    lastName: string;
    phone: string;
    passport: string | null;
  };
  visas: {
    id: string;
    ref: string;
    country: string;
    type: string;
    status: string;
    appointmentDate: string | null;
    totalPrice: number;
    paidAmount: number;
    remaining: number;
    createdAt: string;
  }[];
  bookings: {
    id: string;
    ref: string;
    title: string;
    destination: string;
    status: string;
    startDate: string | null;
    endDate: string | null;
    totalPrice: number;
    paidAmount: number;
    remaining: number;
  }[];
  omraBookings: {
    id: string;
    ref: string;
    programTitle: string;
    departureDate: string;
    returnDate: string;
    status: string;
    visaStatus: string;
    passportReady: boolean;
    hotelName: string | null;
    roomType: string | null;
    roomNumber: string | null;
    busName: string | null;
    totalPrice: number;
    paidAmount: number;
    remaining: number;
  }[];
  summary: {
    totalAmount: number;
    totalPaid: number;
    totalRemaining: number;
  };
};

export async function trackClientDossierAction(
  rawQuery: string,
  agencyId?: string
): Promise<{
  success: boolean;
  error?: string;
  results?: TrackedDossierResult[];
}> {
  try {
    const cleaned = rawQuery.trim();
    const digitsOnly = cleaned.replace(/\D/g, "");
    const last9Digits = digitsOnly.length >= 9 ? digitsOnly.slice(-9) : "";

    if (cleaned.length < 6) {
      return {
        success: false,
        error: "Veuillez saisir un numéro de passeport ou de téléphone complet (min. 6 caractères).",
      };
    }

    const orConditions: any[] = [
      { passport: { equals: cleaned, mode: "insensitive" } },
      { phone: { equals: cleaned } },
    ];

    if (last9Digits) {
      orConditions.push({ phone: { endsWith: last9Digits } });
    }

    const whereClause: any = {
      OR: orConditions,
    };

    if (agencyId && agencyId.trim()) {
      whereClause.agencyId = agencyId.trim();
    }

    const matchedClients = await prisma.client.findMany({
      where: whereClause,
      take: 5,
      include: {
        agency: {
          select: { id: true, name: true, phone: true, address: true },
        },
        visas: {
          include: { payments: { select: { amount: true } } },
          orderBy: { createdAt: "desc" },
        },
        bookings: {
          include: {
            offer: {
              select: {
                title: true,
                destination: true,
                price: true,
                startDate: true,
                endDate: true,
              },
            },
            payments: { select: { amount: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        omraBookings: {
          include: {
            program: {
              select: {
                title: true,
                departureDate: true,
                returnDate: true,
                price: true,
              },
            },
            room: {
              select: {
                hotelName: true,
                city: true,
                type: true,
                roomNumber: true,
              },
            },
            bus: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (matchedClients.length === 0) {
      return {
        success: false,
        error: "Aucun dossier trouvé pour ce numéro de passeport ou de téléphone.",
      };
    }

    const results: TrackedDossierResult[] = matchedClients.map((c) => {
      const visas = c.visas.map((v) => {
        const paid = v.payments.reduce((acc, p) => acc + (p.amount || 0), 0);
        const total = Number(v.price) || 0;
        return {
          id: v.id,
          ref: v.id.slice(-6).toUpperCase(),
          country: v.country,
          type: v.type || "Touristique",
          status: v.status,
          appointmentDate: v.appointmentDate
            ? new Date(v.appointmentDate).toISOString()
            : null,
          totalPrice: total,
          paidAmount: paid,
          remaining: Math.max(0, total - paid),
          createdAt: new Date(v.createdAt).toISOString(),
        };
      });

      const bookings = c.bookings.map((b) => {
        const paid = b.payments.reduce((acc, p) => acc + (p.amount || 0), 0);
        const total = Number(b.offer?.price) || 0;
        return {
          id: b.id,
          ref: b.id.slice(-6).toUpperCase(),
          title: b.offer?.title || "Voyage Organisé",
          destination: b.offer?.destination || "",
          status: b.status,
          startDate: b.offer?.startDate
            ? new Date(b.offer.startDate).toISOString()
            : null,
          endDate: b.offer?.endDate
            ? new Date(b.offer.endDate).toISOString()
            : null,
          totalPrice: total,
          paidAmount: paid,
          remaining: Math.max(0, total - paid),
        };
      });

      const omraBookings = c.omraBookings.map((o) => {
        const total = Number(o.totalPrice || o.program?.price) || 0;
        const paid = Number(o.paidAmount) || 0;
        return {
          id: o.id,
          ref: o.id.slice(-6).toUpperCase(),
          programTitle: o.program?.title || "Programme Omra",
          departureDate: new Date(o.program.departureDate).toISOString(),
          returnDate: new Date(o.program.returnDate).toISOString(),
          status: o.status,
          visaStatus: o.visaStatus,
          passportReady: o.passportReady,
          hotelName: o.room ? `${o.room.hotelName} (${o.room.city})` : null,
          roomType: o.room?.type || null,
          roomNumber: o.room?.roomNumber || null,
          busName: o.bus?.name || null,
          totalPrice: total,
          paidAmount: paid,
          remaining: Math.max(0, total - paid),
        };
      });

      const totalAmount =
        visas.reduce((s, x) => s + x.totalPrice, 0) +
        bookings.reduce((s, x) => s + x.totalPrice, 0) +
        omraBookings.reduce((s, x) => s + x.totalPrice, 0);

      const totalPaid =
        visas.reduce((s, x) => s + x.paidAmount, 0) +
        bookings.reduce((s, x) => s + x.paidAmount, 0) +
        omraBookings.reduce((s, x) => s + x.paidAmount, 0);

      return {
        agency: {
          id: c.agency.id,
          name: c.agency.name,
          phone: c.agency.phone || null,
          address: formatAgencyAddress(c.agency.address),
        },
        client: {
          firstName: c.firstName,
          lastName: c.lastName,
          phone: c.phone,
          passport: c.passport || null,
        },
        visas,
        bookings,
        omraBookings,
        summary: {
          totalAmount,
          totalPaid,
          totalRemaining: Math.max(0, totalAmount - totalPaid),
        },
      };
    });

    return { success: true, results };
  } catch (error) {
    console.error("Erreur suivi dossier public :", error);
    return {
      success: false,
      error: "Une erreur est survenue lors de la recherche. Veuillez réessayer.",
    };
  }
}