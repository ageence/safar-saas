import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { getAgencyLinkedFinancials } from "@/app/lib/finance-sync";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) return new Response("Non autorisé", { status: 401 });

    if (!process.env.GROQ_API_KEY) {
      return new Response(
        "La clé GROQ_API_KEY n'est pas configurée sur Vercel.",
        { status: 500 }
      );
    }

    const { messages } = await req.json();

    const modelsResponse = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    });

    if (!modelsResponse.ok) {
      throw new Error("Clé Groq invalide ou compte non autorisé.");
    }

    const modelsData = await modelsResponse.json();
    if (!modelsData.data || modelsData.data.length === 0) {
      throw new Error("Ton compte Groq est complètement vide de modèles.");
    }

    const availableModels = modelsData.data.map((m: any) => m.id);
    const activeModel =
      availableModels.find(
        (id: string) =>
          !id.toLowerCase().includes("guard") &&
          !id.toLowerCase().includes("orpheus") &&
          !id.toLowerCase().includes("whisper") &&
          !id.toLowerCase().includes("vision") &&
          !id.toLowerCase().includes("embed")
      ) || availableModels[0];

    const [financials, visasCount, omraCount] = await Promise.all([
      getAgencyLinkedFinancials(agencyId),
      prisma.visaApplication.count({ where: { agencyId } }),
      prisma.omraBooking.count({ where: { program: { agencyId } } }),
    ]);

    const revenue = financials.payments.reduce(
      (sum: number, p: any) => sum + (Number(p.amount) || 0),
      0
    );
    const expenses = financials.expenses.reduce(
      (sum: number, e: any) => sum + (Number(e.amount) || 0),
      0
    );
    const netProfit = revenue - expenses;

    const clientDirectDebts = financials.debts
      .filter((d: any) => d.direction === "CLIENT_OWES" && d.remaining > 0)
      .reduce((sum: number, d: any) => sum + (Number(d.remaining) || 0), 0);
    const partialRemaining = financials.partialItems.reduce(
      (sum: number, p: any) => sum + (Number(p.remaining) || 0),
      0
    );
    const clientDebtsTotal = clientDirectDebts + partialRemaining;

    const agencyDebtsTotal = financials.debts
      .filter((d: any) => d.direction === "AGENCY_OWES" && d.remaining > 0)
      .reduce((sum: number, d: any) => sum + (Number(d.remaining) || 0), 0);

    const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);

    const systemPrompt = `
      Tu es Safar AI, l'assistant expert d'une agence de voyage algérienne.
      Tu parles en Français et Arabe. Ton ton est professionnel, précis et stratégique.
      Utilise uniquement les chiffres réels ci-dessous (ne jamais inventer de chiffres).
      Utilise des étoiles (**) pour mettre en gras.

      DONNÉES RÉELLES EN TEMPS RÉEL DE L'AGENCE :
      - Total Clients : ${financials.clients.length}
      - Total Dossiers Visas : ${visasCount}
      - Total Pèlerins Omra : ${omraCount}
      - Revenus réellement encaissés : ${fmt(revenue)} DA
      - Dépenses totales : ${fmt(expenses)} DA
      - Résultat net (Encaissés - Dépenses) : ${fmt(netProfit)} DA
      - Dettes Clients à encaisser : ${fmt(clientDebtsTotal)} DA (${financials.partialItems.length} dossier(s) en paiement partiel + dettes directes)
      - Dettes Agence (fournisseurs) : ${fmt(agencyDebtsTotal)} DA
    `;

    const groqMessages = [
      { role: "system", content: systemPrompt },
      ...messages.map((m: any) => ({ role: m.role, content: m.content })),
    ];

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: activeModel,
          messages: groqMessages,
          temperature: 0.7,
        }),
      }
    );

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(
        errData.error?.message || "Erreur de connexion au modèle Groq"
      );
    }

    const data = await response.json();
    const text = data.choices[0].message.content;

    return new Response(JSON.stringify({ text }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Erreur API Native Groq:", error);
    return new Response(error.message || "Erreur interne de l'API Groq.", {
      status: 500,
    });
  }
}