import { auth } from "@/auth";

export const maxDuration = 30;

type PromoPayload = {
  title: string;
  destination: string;
  price: number;
  oldPrice?: number;
  dates: string;
  badge: string;
  highlights: string[];
  agencyName: string;
  agencyPhone: string;
  agencyAddress: string;
  category: "OMRA" | "VOYAGE" | "VISA";
};

function buildSmartMarketingCopy(p: PromoPayload) {
  const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(Math.round(n));
  const priceStr = p.price > 0 ? `${fmt(p.price)} DA` : "Tarif sur demande";
  const hasPromo = Boolean(p.oldPrice && p.oldPrice > p.price && p.price > 0);
  const oldPriceStr = hasPromo && p.oldPrice ? `${fmt(p.oldPrice)} DA` : "";

  const bullets = (p.highlights || []).map((b) => b.trim()).filter(Boolean);
  const bulletsBlock = bullets.map((b) => `✅ ${b}`).join("\n");
  const phoneLine = p.agencyPhone ? `📞 ${p.agencyPhone}` : "";
  const addrLine = p.agencyAddress ? `📍 ${p.agencyAddress}` : "";

  const fr = [
    `✨ ${p.badge || "OFFRE SPÉCIALE"} — ${p.title || "Voyage Organisé"} ✨`,
    "",
    `🌍 Destination : ${p.destination || p.title}`,
    p.dates ? `📅 Dates : ${p.dates}` : "",
    hasPromo
      ? `🔥 PROMO : ${priceStr} seulement (au lieu de ${oldPriceStr}) !`
      : `💰 À partir de : ${priceStr}`,
    bulletsBlock ? `\n${bulletsBlock}` : "",
    "",
    `⚡ Places limitées ! Réservez dès aujourd'hui avec ${p.agencyName}.`,
    phoneLine,
    addrLine,
    "",
    p.category === "OMRA"
      ? "#Omra #OmraAlgerie #Makkah #Madinah #AgenceDeVoyage"
      : "#VoyageAlgerie #Vacances #SejourOrganise #BonPlan #AgenceDeVoyage",
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n")
    .trim();

  const ar = [
    `✨ ${p.title || "رحلة منظمة"} ✨`,
    "",
    `🌍 الوجهة : ${p.destination || p.title}`,
    p.dates ? `📅 التواريخ : ${p.dates}` : "",
    hasPromo
      ? `🔥 عرض خاص : ${priceStr} فقط (بدلاً من ${oldPriceStr}) !`
      : `💰 السعر ابتداءً من : ${priceStr}`,
    bulletsBlock ? `\n${bulletsBlock}` : "",
    "",
    `⚡ الأماكن محدودة! سارعوا بالحجز مع وكالة ${p.agencyName}.`,
    phoneLine,
    addrLine,
    "",
    p.category === "OMRA"
      ? "#عمرة #عمرة_الجزائر #مكة #المدينة #وكالة_سياحية"
      : "#سياحة #سفر #الجزائر #رحلات_منظمة #عروض_السفر",
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n")
    .trim();

  const darija = [
    `🔥 هاو جا الجديد عند ${p.agencyName} ! 🔥`,
    "",
    `✈️ ${p.title || "رحلة شابة"} — ${p.destination || "وجهة رائعة"}`,
    p.dates ? `📅 وقتاش : ${p.dates}` : "",
    hasPromo
      ? `💸 برومو ما تتراطاش : غير بـ ${priceStr} (في بلاصة ${oldPriceStr}) !`
      : `💸 السعر : ابتداءً من ${priceStr} برك !`,
    bulletsBlock ? `\n${bulletsBlock}` : "",
    "",
    `⏳ البلايص راهم يطيرو، ريزيرفي بلاصتك اليوم قبل ما يخلاصو 👇`,
    phoneLine,
    addrLine,
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n")
    .trim();

  const whatsapp = [
    `Salam 👋`,
    `*${p.agencyName}* vous propose une offre exclusive :`,
    "",
    `🌟 *${p.title || "Offre Spéciale"}*`,
    p.destination ? `📍 ${p.destination}` : "",
    p.dates ? `📅 ${p.dates}` : "",
    hasPromo
      ? `💰 *${priceStr}* _(au lieu de ${oldPriceStr})_`
      : `💰 *${priceStr}*`,
    bulletsBlock ? `\n${bulletsBlock}` : "",
    "",
    `Répondez à ce message ou appelez-nous au *${
      p.agencyPhone || "notre agence"
    }* pour bloquer votre place !`,
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n")
    .trim();

  return { fr, ar, darija, whatsapp };
}

async function callGroqModel(
  apiKey: string,
  model: string,
  prompt: string
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 1400,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Tu es un expert marketing pour agences de voyage en Algérie. Réponds uniquement avec un objet JSON strict contenant exactement les 4 clés textuelles : fr, ar, darija, whatsapp. Zéro faute d'orthographe.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim() ? content.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(req: Request) {
  let body: PromoPayload;
  try {
    body = (await req.json()) as PromoPayload;
  } catch {
    return Response.json(
      { error: "Données invalides." },
      { status: 400 }
    );
  }

  try {
    const session = await auth();
    if (!session?.user) {
      return Response.json({ error: "Non autorisé" }, { status: 401 });
    }
  } catch {
    // Continue si la session n'a pas pu être relue en edge
  }

  const fallback = buildSmartMarketingCopy(body);
  const apiKey = process.env.GROQ_API_KEY?.trim();

  if (!apiKey) {
    return Response.json({ ...fallback, source: "template" });
  }

  const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(Math.round(n));
  const priceStr = body.price > 0 ? `${fmt(body.price)} DA` : "Sur demande";
  const promoStr =
    body.oldPrice && body.oldPrice > body.price && body.price > 0
      ? ` (ancien prix barré : ${fmt(body.oldPrice)} DA)`
      : "";

  const prompt = `Rédige 4 publications marketing ultra-accrocheuses, sans aucune faute d'orthographe, pour cette offre d'agence de voyage algérienne :
- Agence : ${body.agencyName}
- Téléphone : ${body.agencyPhone || "Non précisé"}
- Adresse : ${body.agencyAddress || "Algérie"}
- Catégorie : ${body.category}
- Badge : ${body.badge || "Offre Spéciale"}
- Titre : ${body.title}
- Destination : ${body.destination}
- Dates : ${body.dates || "Prochainement"}
- Prix : ${priceStr}${promoStr}
- Points forts inclus : ${(body.highlights || []).filter(Boolean).join(" | ") || "Séjour organisé tout confort"}

Retourne STRICTEMENT un JSON avec ces 4 clés (valeurs = chaînes de texte prêtes à copier-coller) :
{
  "fr": "Post Facebook/Instagram en français élégant, structuré avec emojis, appel à l'action et 5 hashtags",
  "ar": "منشور تسويقي احترافي بالعربية الفصحى السليمة والجذابة مع إيموجي ووسوم مناسبة",
  "darija": "بوست بالدارجة الجزائرية الراقية والطبيعية (مثل كبرى الوكالات الجزائرية) مع إيموجي ونداء للحجز",
  "whatsapp": "Message WhatsApp court et percutant avec *gras* prêt pour liste de diffusion"
}`;

  const modelsToTry = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"];

  for (const model of modelsToTry) {
    const rawText = await callGroqModel(apiKey, model, prompt);
    if (!rawText) continue;

    try {
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      const startIdx = cleaned.indexOf("{");
      const endIdx = cleaned.lastIndexOf("}");
      const slice =
        startIdx !== -1 && endIdx !== -1
          ? cleaned.slice(startIdx, endIdx + 1)
          : cleaned;
      const parsed = JSON.parse(slice);

      return Response.json({
        fr:
          typeof parsed.fr === "string" && parsed.fr.trim()
            ? parsed.fr.trim()
            : fallback.fr,
        ar:
          typeof parsed.ar === "string" && parsed.ar.trim()
            ? parsed.ar.trim()
            : fallback.ar,
        darija:
          typeof parsed.darija === "string" && parsed.darija.trim()
            ? parsed.darija.trim()
            : fallback.darija,
        whatsapp:
          typeof parsed.whatsapp === "string" && parsed.whatsapp.trim()
            ? parsed.whatsapp.trim()
            : fallback.whatsapp,
        source: "ai",
      });
    } catch {
      // Essaie le modèle suivant ou bascule proprement sur le fallback
    }
  }

  return Response.json({ ...fallback, source: "template" });
}