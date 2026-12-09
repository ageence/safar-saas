import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { getAgencyLinkedFinancials } from "@/app/lib/finance-sync";
import { SafarAIClient } from "./safar-ai-client";

export default async function SafarAIPage() {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;

    if (!agencyId) {
      return <div className="p-10 text-center font-bold">Non autorisé.</div>;
    }

    const userKey = session?.user?.id || session?.user?.email || "user";
    const chatStorageKey = `safar_ai_history_${agencyId}_${userKey}`;

    const [financials, offers, visas, omraBookings] = await Promise.all([
      getAgencyLinkedFinancials(agencyId),
      prisma.offer.findMany({
        where: { agencyId },
        select: {
          id: true,
          title: true,
          availableSeats: true,
          totalSpots: true,
          price: true,
          bookings: { select: { id: true, clientId: true } },
        },
      }),
      prisma.visaApplication.findMany({
        where: { agencyId },
        select: { id: true, status: true, price: true, clientId: true },
      }),
      prisma.omraBooking.findMany({
        where: { program: { agencyId } },
        select: { id: true, clientId: true },
      }),
    ]);

    const totalCollected = financials.payments.reduce(
      (sum: number, p: any) => sum + (Number(p.amount) || 0),
      0
    );
    const totalExpenses = financials.expenses.reduce(
      (sum: number, e: any) => sum + (Number(e.amount) || 0),
      0
    );

    const clientDirectDebts = financials.debts.filter(
      (d: any) => d.direction === "CLIENT_OWES" && d.remaining > 0
    );
    const clientDebtsRemaining = clientDirectDebts.reduce(
      (sum: number, d: any) => sum + (Number(d.remaining) || 0),
      0
    );
    const partialRemaining = financials.partialItems.reduce(
      (sum: number, p: any) => sum + (Number(p.remaining) || 0),
      0
    );
    const unpaidDebt = clientDebtsRemaining + partialRemaining;
    const unpaidItemsCount =
      clientDirectDebts.length + financials.partialItems.length;

    const agencyDebtsRemaining = financials.debts
      .filter((d: any) => d.direction === "AGENCY_OWES" && d.remaining > 0)
      .reduce((sum: number, d: any) => sum + (Number(d.remaining) || 0), 0);

    const approvedVisas = visas.filter((v) => v.status === "APPROUVE").length;
    const refusedVisas = visas.filter((v) => v.status === "REFUSE").length;
    const closedVisas = approvedVisas + refusedVisas;
    const visaSuccessRate =
      closedVisas > 0 ? Math.round((approvedVisas / closedVisas) * 100) : 0;

    const dossiersByClient = new Map<string, number>();
    for (const o of offers) {
      for (const b of o.bookings) {
        if (b.clientId) {
          dossiersByClient.set(
            b.clientId,
            (dossiersByClient.get(b.clientId) || 0) + 1
          );
        }
      }
    }
    for (const v of visas) {
      if (v.clientId) {
        dossiersByClient.set(
          v.clientId,
          (dossiersByClient.get(v.clientId) || 0) + 1
        );
      }
    }
    for (const ob of omraBookings) {
      if (ob.clientId) {
        dossiersByClient.set(
          ob.clientId,
          (dossiersByClient.get(ob.clientId) || 0) + 1
        );
      }
    }
    const returningClients = Array.from(dossiersByClient.values()).filter(
      (count) => count >= 2
    ).length;

    const metrics = {
      totalCollected,
      totalExpenses,
      unpaidDebt,
      unpaidItemsCount,
      agencyDebtsRemaining,
      visaSuccessRate,
      approvedVisas,
      closedVisas,
      returningClients,
      clientsCount: financials.clients.length,
      visasCount: visas.length,
    };

    const sortedOffers = offers
      .sort((a, b) => b.bookings.length - a.bookings.length)
      .map((o) => ({
        title: o.title,
        bookingsCount: o.bookings.length,
        availableSeats: o.availableSeats,
        totalSpots: o.totalSpots,
      }));

    const topOffer =
      sortedOffers.length > 0 && sortedOffers[0].bookingsCount > 0
        ? sortedOffers[0]
        : null;

    const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);

    const insights: {
      type: string;
      color: string;
      bg: string;
      titleKey: string;
      titleFr: string;
      titleAr: string;
      titleEn: string;
      text: string;
      textFr: string;
      textAr: string;
      textEn: string;
    }[] = [];

    if (unpaidDebt > 0) {
      insights.push({
        type: "DEBT",
        color: "text-rose-500",
        bg: "bg-rose-50",
        titleKey: "Dettes Clients",
        titleFr: "Dettes Clients",
        titleAr: "ديون الزبائن",
        titleEn: "Client Debts",
        text: `${fmt(unpaidDebt)} DA à encaisser sur ${unpaidItemsCount} dossier(s) / dette(s) en cours.`,
        textFr: `${fmt(unpaidDebt)} DA à encaisser sur ${unpaidItemsCount} dossier(s) / dette(s) en cours.`,
        textAr: `${fmt(unpaidDebt)} دج مستحقة للتحصيل على ${unpaidItemsCount} ملف / دين قيد المتابعة.`,
        textEn: `${fmt(unpaidDebt)} DA to collect across ${unpaidItemsCount} open file(s) / debt(s).`,
      });
    }

    if (agencyDebtsRemaining > 0) {
      insights.push({
        type: "ALERT",
        color: "text-amber-600",
        bg: "bg-amber-50",
        titleKey: "Dettes Fournisseurs",
        titleFr: "Dettes Fournisseurs",
        titleAr: "ديون الموردين",
        titleEn: "Supplier Debts",
        text: `L'agence doit encore ${fmt(agencyDebtsRemaining)} DA à ses fournisseurs.`,
        textFr: `L'agence doit encore ${fmt(agencyDebtsRemaining)} DA à ses fournisseurs.`,
        textAr: `لا تزال الوكالة مدينة بمبلغ ${fmt(agencyDebtsRemaining)} دج للموردين.`,
        textEn: `The agency still owes ${fmt(agencyDebtsRemaining)} DA to suppliers.`,
      });
    }

    if (returningClients > 0) {
      insights.push({
        type: "VIP",
        color: "text-purple-500",
        bg: "bg-purple-50",
        titleKey: "Clients Fidèles",
        titleFr: "Clients Fidèles",
        titleAr: "الزبائن الأوفياء",
        titleEn: "Loyal Clients",
        text: `${returningClients} client(s) ont déjà réservé 2 dossiers ou plus (Voyages, Visas ou Omra).`,
        textFr: `${returningClients} client(s) ont déjà réservé 2 dossiers ou plus (Voyages, Visas ou Omra).`,
        textAr: `${returningClients} زبون حجزوا ملفين أو أكثر (رحلات، تأشيرات أو عمرة).`,
        textEn: `${returningClients} client(s) have already booked 2 or more files (Trips, Visas, or Umrah).`,
      });
    }

    if (topOffer) {
      insights.push({
        type: "SUCCESS",
        color: "text-emerald-500",
        bg: "bg-emerald-50",
        titleKey: "Top Offre",
        titleFr: "Top Offre",
        titleAr: "أفضل عرض",
        titleEn: "Top Offer",
        text: `L'offre '${topOffer.title}' est en tête avec ${topOffer.bookingsCount} réservation(s).`,
        textFr: `L'offre '${topOffer.title}' est en tête avec ${topOffer.bookingsCount} réservation(s).`,
        textAr: `العرض '${topOffer.title}' يتصدر المبيعات بـ ${topOffer.bookingsCount} حجز.`,
        textEn: `Offer '${topOffer.title}' leads with ${topOffer.bookingsCount} booking(s).`,
      });
    }

    if (insights.length === 0) {
      insights.push({
        type: "INFO",
        color: "text-cyan-500",
        bg: "bg-cyan-50",
        titleKey: "Info",
        titleFr: "Info",
        titleAr: "معلومة",
        titleEn: "Info",
        text: "Aucune alerte en cours. Vos dossiers sont à jour.",
        textFr: "Aucune alerte en cours. Vos dossiers sont à jour.",
        textAr: "لا توجد تنبيهات حالياً. جميع ملفاتك محدثة.",
        textEn: "No active alerts. All your files are up to date.",
      });
    }

    return (
      <SafarAIClient
        insights={insights}
        offers={sortedOffers}
        metrics={metrics}
        chatStorageKey={chatStorageKey}
      />
    );
  } catch (error) {
    console.error("Erreur Serveur Page AI:", error);
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center p-10">
        <h2 className="text-3xl font-black text-rose-500 mb-4">
          Système IA en maintenance
        </h2>
        <p className="text-slate-600 font-medium">
          L&apos;IA est en cours d&apos;initialisation.
        </p>
      </div>
    );
  }
}