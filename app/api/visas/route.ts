import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");

    let clientId = "";
    let country = "";
    let type = "Touristique";
    let price = 0;
    let status = "EN_ATTENTE";
    let notes: string | null = null;
    let appointmentDate: Date | null = null;
    let appointmentLink: string | null = null;

    if (isJson) {
      const body = await req.json();
      clientId = String(body.clientId || "").trim();
      country = String(body.country || "").trim();
      type = String(body.type || "Touristique").trim() || "Touristique";
      price = Math.max(0, Number(body.price) || 0);
      status = String(body.status || "EN_ATTENTE").trim() || "EN_ATTENTE";
      notes = String(body.notes || body.missingDocs || "").trim() || null;
      appointmentLink = String(body.appointmentLink || "").trim() || null;
      if (body.appointmentDate) {
        const d = new Date(body.appointmentDate);
        if (!Number.isNaN(d.getTime())) appointmentDate = d;
      }
    } else {
      const formData = await req.formData();
      clientId = String(formData.get("clientId") || "").trim();
      country = String(formData.get("country") || "").trim();
      type = String(formData.get("type") || "Touristique").trim() || "Touristique";
      price = Math.max(0, Number(formData.get("price") || 0) || 0);
      status = String(formData.get("status") || "EN_ATTENTE").trim() || "EN_ATTENTE";
      notes =
        String(formData.get("notes") || formData.get("missingDocs") || "").trim() ||
        null;
      appointmentLink =
        String(formData.get("appointmentLink") || "").trim() || null;
      const rawDate = String(formData.get("appointmentDate") || "").trim();
      if (rawDate) {
        const d = new Date(rawDate);
        if (!Number.isNaN(d.getTime())) appointmentDate = d;
      }
    }

    if (!clientId || !country) {
      if (isJson) {
        return NextResponse.json(
          { error: "Client et pays sont obligatoires." },
          { status: 400 }
        );
      }
      return NextResponse.redirect(new URL("/dashboard/visas", req.url), 303);
    }

    const client = await prisma.client.findFirst({
      where: { id: clientId, agencyId },
      select: { id: true, firstName: true, lastName: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const created = await prisma.visaApplication.create({
      data: {
        agencyId,
        clientId: client.id,
        country,
        type,
        price,
        status,
        notes,
        appointmentDate,
        appointmentLink,
      },
    });

    await logActivity({
      action: "CREATE",
      module: "Visas",
      targetLabel: `Dossier Visa ${country} — ${client.firstName} ${client.lastName}`,
      details: `Statut : ${status} • Tarif : ${new Intl.NumberFormat("fr-DZ").format(price)} DA`,
      link: `/dashboard/visas/${created.id}`,
    });

    revalidatePath("/dashboard/visas");
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/finances");
    revalidatePath("/dashboard");

    if (isJson) {
      return NextResponse.json({ success: true, visaId: created.id });
    }
    return NextResponse.redirect(new URL("/dashboard/visas", req.url), 303);
  } catch (error) {
    console.error("POST /api/visas error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du dossier visa." },
      { status: 500 }
    );
  }
}