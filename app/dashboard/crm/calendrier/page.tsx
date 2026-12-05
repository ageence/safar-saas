import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { formatAgencyAddress } from "@/lib/agency-address";
import {
  CalendarAlertsClient,
  type CalendarEventItem,
} from "./calendar-alerts-client";

export default async function CalendarAlertsPage() {
  const session = await auth();
  const agencyId = (session?.user as any)?.agencyId as string | undefined;

  if (!agencyId) {
    return (
      <div className="p-10 text-center font-bold text-slate-600">
        Non autorisé.
      </div>
    );
  }

  const [agency, visas, omraPrograms, offers, debts, reminders, clientsWithPass] =
    await Promise.all([
      prisma.agency.findUnique({
        where: { id: agencyId },
        select: { id: true, name: true, phone: true, address: true },
      }),
      prisma.visaApplication.findMany({
        where: { agencyId, appointmentDate: { not: null } },
        include: {
          client: {
            select: { id: true, firstName: true, lastName: true, phone: true },
          },
        },
        orderBy: { appointmentDate: "asc" },
      }),
      prisma.omraProgram.findMany({
        where: { agencyId },
        select: {
          id: true,
          title: true,
          departureDate: true,
          returnDate: true,
          status: true,
          bookings: { select: { id: true } },
        },
        orderBy: { departureDate: "asc" },
      }),
      prisma.offer.findMany({
        where: { agencyId, startDate: { not: null } },
        select: {
          id: true,
          title: true,
          destination: true,
          startDate: true,
          endDate: true,
          bookings: { select: { id: true } },
        },
        orderBy: { startDate: "asc" },
      }),
      prisma.debt.findMany({
        where: {
          agencyId,
          dueDate: { not: null },
          status: { not: "SOLDE" },
        },
        select: {
          id: true,
          direction: true,
          partyName: true,
          partyPhone: true,
          label: true,
          totalAmount: true,
          paidAmount: true,
          dueDate: true,
          status: true,
        },
        orderBy: { dueDate: "asc" },
      }),
      prisma.clientReminder.findMany({
        where: { agencyId, isDone: false },
        include: {
          client: {
            select: { id: true, firstName: true, lastName: true, phone: true },
          },
        },
        orderBy: { dueAt: "asc" },
      }),
      prisma.client.findMany({
        where: { agencyId, passportExpiry: { not: null } },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          passport: true,
          passportExpiry: true,
        },
        orderBy: { passportExpiry: "asc" },
      }),
    ]);

  const now = new Date();
  const sixMonthsLimit = new Date(now);
  sixMonthsLimit.setMonth(sixMonthsLimit.getMonth() + 6);

  const events: CalendarEventItem[] = [];

  // 1. RDV Visas
  for (const v of visas) {
    if (!v.appointmentDate) continue;
    const fullName = `${v.client?.firstName || ""} ${v.client?.lastName || ""}`.trim();
    events.push({
      id: `visa_${v.id}`,
      rawId: v.id,
      type: "VISA_RDV",
      dateIso: new Date(v.appointmentDate).toISOString(),
      title: `RDV Visa ${v.country} — ${fullName || "Client"}`,
      subtitle: `${v.type || "Touristique"} • Statut : ${v.status}`,
      clientName: fullName || undefined,
      phone: v.client?.phone || undefined,
      href: `/dashboard/visas/${v.id}`,
    });
  }

  // 2. Départs Omra & Hajj
  for (const p of omraPrograms) {
    events.push({
      id: `omra_${p.id}`,
      rawId: p.id,
      type: "OMRA_DEPART",
      dateIso: new Date(p.departureDate).toISOString(),
      title: `Départ Omra : ${p.title}`,
      subtitle: `${p.bookings.length} pèlerin(s) inscrit(s) • Retour le ${new Date(
        p.returnDate
      ).toLocaleDateString("fr-FR")}`,
      href: `/dashboard/omra/${p.id}`,
    });
  }

  // 3. Départs Voyages Organisés
  for (const o of offers) {
    if (!o.startDate) continue;
    events.push({
      id: `trip_${o.id}`,
      rawId: o.id,
      type: "VOYAGE_DEPART",
      dateIso: new Date(o.startDate).toISOString(),
      title: `Départ Voyage : ${o.title}`,
      subtitle: `${o.destination || "Destination"} • ${o.bookings.length} réservation(s)${
        o.endDate
          ? ` • Retour le ${new Date(o.endDate).toLocaleDateString("fr-FR")}`
          : ""
      }`,
      href: `/dashboard/offres`,
    });
  }

  // 4. Échéances de Dettes non soldées
  for (const d of debts) {
    if (!d.dueDate) continue;
    const remaining = Math.max(0, (d.totalAmount || 0) - (d.paidAmount || 0));
    if (remaining <= 0) continue;
    const isClient = d.direction === "CLIENT_OWES";
    events.push({
      id: `debt_${d.id}`,
      rawId: d.id,
      type: "DETTE_ECHEANCE",
      dateIso: new Date(d.dueDate).toISOString(),
      title: `${isClient ? "Échéance Client" : "Échéance Fournisseur"} : ${d.partyName}`,
      subtitle: `${d.label} • Reste : ${new Intl.NumberFormat("fr-DZ").format(
        remaining
      )} DA`,
      clientName: d.partyName,
      phone: d.partyPhone || undefined,
      amount: remaining,
      href: `/dashboard/dettes`,
    });
  }

  // 5. Rappels CRM en attente
  for (const r of reminders) {
    const fullName = `${r.client?.firstName || ""} ${r.client?.lastName || ""}`.trim();
    events.push({
      id: `rem_${r.id}`,
      rawId: r.id,
      type: "CRM_RAPPEL",
      dateIso: new Date(r.dueAt).toISOString(),
      title: `Rappel CRM : ${r.title}`,
      subtitle: `${fullName || "Client"} • Priorité : ${r.priority}`,
      clientName: fullName || undefined,
      phone: r.client?.phone || undefined,
      priority: r.priority,
      href: `/dashboard/crm`,
    });
  }

  // 6. Alertes Passeports (< 6 mois ou expirés)
  for (const c of clientsWithPass) {
    if (!c.passportExpiry) continue;
    const exp = new Date(c.passportExpiry);
    if (exp.getTime() > sixMonthsLimit.getTime()) continue;
    const fullName = `${c.firstName} ${c.lastName}`.trim();
    const isExpired = exp.getTime() < now.getTime();
    events.push({
      id: `pass_${c.id}`,
      rawId: c.id,
      type: "PASSEPORT_ALERTE",
      dateIso: exp.toISOString(),
      title: `${isExpired ? "Passeport Expiré" : "Passeport < 6 mois"} : ${fullName}`,
      subtitle: `N° ${c.passport || "Non renseigné"} • Expire le ${exp.toLocaleDateString(
        "fr-FR"
      )}`,
      clientName: fullName,
      phone: c.phone || undefined,
      href: `/dashboard/clients/${c.id}`,
    });
  }

  events.sort(
    (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
  );

  return (
    <CalendarAlertsClient
      agency={{
        name: agency?.name || "Agence",
        phone: agency?.phone || null,
        address: formatAgencyAddress(agency?.address),
      }}
      initialEvents={events}
    />
  );
}