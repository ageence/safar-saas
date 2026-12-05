import { auth } from "@/auth";

export const maxDuration = 30;

type PromoPayload = {
  title: string;
  destination: string;
  price: number;
  dates: string;
  badge: string;
  highlights: string[];
  agencyName: string;
  agencyPhone: string;
  agencyAddress: string;
  category: "OMRA" | "VOYAGE" | "VISA";
};

function buildFallbackCopy(p: PromoPayload) {
  const priceStr = p.price
    ? `${new Intl.NumberFormat("fr-DZ").format(p.price)} DA`
    : "Tarif sur demande";
  const bullets = p.highlights.filter(Boolean);
  const bulletsFr = bullets.map((b) => `✅ ${b}`).join("\n");
  const phoneLine = p.agencyPhone ? `📞 ${p.agencyPhone}` : "";
  const addrLine = p.agencyAddress ? `📍 ${p.agencyAddress}` : "";

  return {
    fr: `✨ ${p.badge || "OFFRE SPÉCIALE"} — ${p.title} ✨\n\n🌍 Destination : ${
      p.destination || p.title
    }\n${p.dates ? `📅 Dates : ${p.dates}\n` : ""}💰 À partir de : ${priceStr}\n\n${
      bulletsFr ? `${bulletsFr}\n\n` : ""
    }⚡ Places limitées ! Réservez dès maintenant avec ${p.agencyName}.\n${phoneLine}\n${addrLine}\n\n#VoyageAlgerie #${
      p.category === "OMRA" ? "Omra" : "Vacances"
    } #AgenceDeVoyage #BonPlan`,

    ar: `✨ ${p.title} ✨\n\n🌍 الوجهة : ${p.destination || p.title}\n${
      p.dates ? `📅 التواريخ : ${p.dates}\n` : ""
    }💰 السعر ابتداءً من : ${priceStr}\n\n${
      bulletsFr ? `${bulletsFr}\n\n` : ""
    }⚡ الأماكن محدودة! سارعوا بالحجز مع وكالة ${p.agencyName}.\n${phoneLine}\n${addrLine}\n\n#سياحة #سفر #الجزائر #${
      p.category === "OMRA" ? "عمرة" : "رحلات_منظمة"
    }`,

    darija: `🔥 هاو جا الجديد عند ${p.agencyName} ! 🔥\n\n✈️ ${p.title} (${
      p.destination || "وجهة رائعة"
    })\n${p.dates ? `📅 وقتاش : ${p.dates}\n` : ""}💸 السعر : غير بـ ${priceStr} !\n\n${
      bulletsFr ? `${bulletsFr}\n\n` : ""
    }⏳ البلايص راهم يطيرو، احجز بلاصتك اليوم قبل ما يخلاصو 👇\n${phoneLine}\n${addrLine}`,

    whatsapp: `Salam 👋\n*${p.agencyName}* vous propose :\n\n🌟 *${p.title}*\n📍 ${
      p.destination || ""
    }\n${p.dates ? `📅 ${p.dates}\n` : ""}💰 *${priceStr}*\n${
      bulletsFr ? `\n${bulletsFr}\n` : ""
    }\nRépondez à ce message ou appelez-nous au ${
      p.agencyPhone || "notre agence"
    } pour réserver votre place !`,
  };
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const agencyId = (session?.user as any)?.agencyId;
    if (!agencyId) {
      return new Response("Non autorisé", { status: 401 });
    }

    const body = (await req.json()) as PromoPayload;
    const fallback = buildFallbackCopy(body);

    if (!process.env.GROQ_API_KEY) {
      return Response.json({ ...fallback, source: "template" });
    }

    const modelsResponse = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    });

    if (!modelsResponse.ok) {
      return Response.json({ ...fallback, source: "template" });
    }

    const modelsData = await modelsResponse.json();
    const availableModels: string[] = (modelsData.data || []).map((m: any) => m.id);
    const activeModel =
      availableModels.find(
        (id) =>
          !id.toLowerCase().includes("guard") &&
          !id.toLowerCase().includes("orpheus") &&
          !id.toLowerCase().includes("whisper") &&
          !id.toLowerCase().includes("vision") &&
          !id.toLowerCase().includes("embed")
      ) || availableModels[0];

    if (!activeModel) {
      return Response.json({ ...fallback, source: "template" });
    }

    const priceStr = body.price
      ? `${new Intl.NumberFormat("fr-DZ").format(body.price)} DA`
      : "Sur demande";

    const prompt = `Tu es un expert marketing digital pour les agences de voyage en Algérie.
Génère 4 textes publicitaires ultra-accrocheurs et prêts à publier pour cette offre :
- Agence : ${body.agencyName}
- Téléphone : ${body.agencyPhone || "Non précisé"}
- Adresse : ${body.agencyAddress || "Algérie"}
- Catégorie : ${body.category}
- Titre : ${body.title}
- Destination : ${body.destination}
- Dates : ${body.dates || "Prochainement"}
- Prix : ${priceStr}
- Points forts : ${(body.highlights || []).filter(Boolean).join(", ") || "Séjour organisé tout confort"}

Réponds STRICTEMENT avec un objet JSON valide (sans texte avant ni après, sans bloc markdown) contenant exactement ces 4 clés :
{
  "fr": "Post Facebook/Instagram en français avec emojis, appel à l'action et 5 hashtags",
  "ar": "منشور احترافي بالعربية الفصحى الجذابة مع إيموجي ووسوم مناسبة",
  "darija": "بوست بالدارجة الجزائرية الاحترافية والمحبوبة (مثل الوكالات الجزائرية الناجحة) مع إيموجي ونداء للحجز",
  "whatsapp": "Message court et clair formaté pour WhatsApp (avec *gras*) prêt à envoyer en liste de diffusion"
}`;

    const groqRes = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: activeModel,
          messages: [
            {
              role: "system",
              content:
                "Tu réponds uniquement en JSON strict valide avec les clés fr, ar, darija, whatsapp.",
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.75,
        }),
      }
    );

    if (!groqRes.ok) {
      return Response.json({ ...fallback, source: "template" });
    }

    const groqData = await groqRes.json();
    const rawText = String(groqData?.choices?.[0]?.message?.content || "").trim();

    // Nettoyage si le modèle entoure le JSON de balises ```json ... ```
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    try {
      const startIdx = cleaned.indexOf("{");
      const endIdx = cleaned.lastIndexOf("}");
      const jsonSlice =
        startIdx !== -1 && endIdx !== -1
          ? cleaned.slice(startIdx, endIdx + 1)
          : cleaned;
      const parsed = JSON.parse(jsonSlice);

      return Response.json({
        fr: typeof parsed.fr === "string" && parsed.fr.trim() ? parsed.fr : fallback.fr,
        ar: typeof parsed.ar === "string" && parsed.ar.trim() ? parsed.ar : fallback.ar,
        darija:
          typeof parsed.darija === "string" && parsed.darija.trim()
            ? parsed.darija
            : fallback.darija,
        whatsapp:
          typeof parsed.whatsapp === "string" && parsed.whatsapp.trim()
            ? parsed.whatsapp
            : fallback.whatsapp,
        source: "ai",
      });
    } catch {
      return Response.json({ ...fallback, source: "template" });
    }
  } catch (error) {
    console.error("Erreur Studio Promo API:", error);
    return new Response("Erreur lors de la génération marketing.", { status: 500 });
  }
}