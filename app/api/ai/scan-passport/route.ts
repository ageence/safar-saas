import { NextResponse } from "next/server";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.agencyId) {
      return NextResponse.json({ success: false, error: "Non autorisé" }, { status: 401 });
    }

    const apiKey = process.env.GROQ_API_KEY;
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

    const bytes = await file.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString("base64");
    const mimeType = file.type || "image/jpeg";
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

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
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

    if (!response.ok) {
      const errText = await response.text();
      console.error("Groq Passport OCR Error:", errText);
      return NextResponse.json(
        { success: false, error: "Erreur lors de l'analyse OCR via Groq." },
        { status: 502 }
      );
    }

    const result = await response.json();
    const rawContent = result?.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(rawContent);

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
  } catch (error) {
    console.error("Scan Passport Route Error:", error);
    return NextResponse.json(
      { success: false, error: "Impossible de traiter l'image du passeport." },
      { status: 500 }
    );
  }
}