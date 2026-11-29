import { NextResponse } from "next/server";
import { auth } from "@/auth";

const VISION_MODELS = [
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "qwen/qwen3.8-27b",
];

function extractJsonObject(raw: string) {
  const cleaned = raw.replace(/```json|```/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Réponse JSON invalide");
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.agencyId) {
      return NextResponse.json({ success: false, error: "Non autorisé" }, { status: 401 });
    }

    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "Clé GROQ_API_KEY manquante dans l'environnement." },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: "Aucune image fournie." }, { status: 400 });
    }

    if (file.size > 4.5 * 1024 * 1024) {
      return NextResponse.json(
        {
          success: false,
          error: "Image trop volumineuse (max 4.5 Mo). Compresse ou recadre la photo du passeport.",
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString("base64");
    const mimeType = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg";
    const dataUrl = `data:${mimeType};base64,${base64Data}`;

    const prompt = `Analyse cette image de passeport (page d'identité et bande MRZ si visible).
Extrais les informations exactes et retourne UNIQUEMENT un JSON valide avec exactement ces clés :
{
  "firstName": "Prénom en majuscules",
  "lastName": "Nom de famille en majuscules",
  "passportNumber": "Numéro de passeport sans espaces",
  "birthDate": "YYYY-MM-DD ou chaîne vide",
  "expiryDate": "YYYY-MM-DD ou chaîne vide",
  "nationality": "Nationalité ou code pays (ex: Algérienne / DZA)"
}
Si un champ est illisible ou absent, mets "". Ne retourne aucun texte hors du JSON.`;

    let lastGroqError = "Erreur inconnue de l'API Groq.";

    for (const model of VISION_MODELS) {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
        }),
      });

      const bodyText = await response.text();
      if (!response.ok) {
        lastGroqError = `Groq (${model}) : ${bodyText.slice(0, 220)}`;
        continue;
      }

      try {
        const result = JSON.parse(bodyText);
        const rawContent = result?.choices?.[0]?.message?.content || "{}";
        const parsed = extractJsonObject(rawContent);

        return NextResponse.json({
          success: true,
          data: {
            firstName: parsed.firstName || "",
            lastName: parsed.lastName || "",
            passportNumber: parsed.passportNumber || "",
            birthDate: parsed.birthDate || "",
            expiryDate: parsed.expiryDate || "",
            nationality: parsed.nationality || "",
          },
        });
      } catch (parseErr) {
        lastGroqError = `Lecture JSON impossible avec ${model}.`;
      }
    }

    return NextResponse.json(
      { success: false, error: lastGroqError },
      { status: 502 }
    );
  } catch (error: any) {
    console.error("Scan Passport Route Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Impossible de traiter l'image du passeport." },
      { status: 500 }
    );
  }
}