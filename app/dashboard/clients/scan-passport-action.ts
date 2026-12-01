"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit-log";

export interface ExtractedPassportData {
  firstName: string;
  lastName: string;
  passport: string;
  nationality: string;
  birthDate: string;
  passportExpiry: string;
}

function cleanJsonResponse(raw: string): string {
  return raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
}

function normalizeDate(val: unknown): string {
  if (typeof val !== "string") return "";
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export async function extractPassportDataAction(
  base64DataUrl: string
): Promise<{
  success: boolean;
  data?: ExtractedPassportData;
  error?: string;
}> {
  try {
    const session = await auth();
    if (!session?.user?.agencyId) {
      return { success: false, error: "Non autorisé." };
    }

    const match = base64DataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return { success: false, error: "Format d'image invalide." };
    }

    const mimeType = match[1];
    const base64Data = match[2];

    const prompt = `Tu es un lecteur OCR expert de passeports (y compris passeports biométriques algériens et internationaux + zone MRZ en bas).
Extrais les informations exactes de cette image de passeport et réponds UNIQUEMENT avec un objet JSON valide (sans texte autour) avec exactement ces clés :
{
  "firstName": "Prénom(s) en majuscules propres",
  "lastName": "Nom de famille en majuscules propres",
  "passport": "Numéro de passeport sans espaces",
  "nationality": "Nationalité (ex: Algérienne, Française...)",
  "birthDate": "YYYY-MM-DD ou vide si illisible",
  "passportExpiry": "YYYY-MM-DD ou vide si illisible"
}`;

    const geminiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY;

    const openaiKey = process.env.OPENAI_API_KEY;

    let rawText = "";

    if (geminiKey) {
      const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
      let lastErr = "";

      for (const model of models) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    {
                      inline_data: {
                        mime_type: mimeType,
                        data: base64Data,
                      },
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (res.ok) {
          const json = await res.json();
          rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (rawText) break;
        } else {
          lastErr = await res.text();
        }
      }

      if (!rawText) {
        console.error("Gemini OCR error:", lastErr);
        return {
          success: false,
          error:
            "Impossible de lire le passeport automatiquement. Vérifiez la netteté de la photo ou remplissez les champs manuellement.",
        };
      }
    } else if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.1,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "image_url",
                  image_url: { url: base64DataUrl },
                },
              ],
            },
          ],
        }),
      });

      if (!res.ok) {
        return {
          success: false,
          error: "Erreur OCR IA. Veuillez réessayer avec une photo plus nette.",
        };
      }

      const json = await res.json();
      rawText = json?.choices?.[0]?.message?.content || "";
    } else {
      return {
        success: false,
        error:
          "Clé API IA manquante (GEMINI_API_KEY ou OPENAI_API_KEY non configurée sur Vercel).",
      };
    }

    const parsed = JSON.parse(cleanJsonResponse(rawText));

    return {
      success: true,
      data: {
        firstName: String(parsed.firstName || "").trim(),
        lastName: String(parsed.lastName || "").trim(),
        passport: String(parsed.passport || "").replace(/\s+/g, "").trim(),
        nationality: String(parsed.nationality || "").trim(),
        birthDate: normalizeDate(parsed.birthDate),
        passportExpiry: normalizeDate(parsed.passportExpiry),
      },
    };
  } catch (err: any) {
    console.error("extractPassportDataAction error:", err);
    return {
      success: false,
      error: "Lecture OCR impossible sur cette image. Essayez une photo plus claire.",
    };
  }
}

export async function saveScannedClientAction(data: {
  firstName: string;
  lastName: string;
  phone: string;
  passport?: string;
  nationality?: string;
  birthDate?: string;
  passportExpiry?: string;
  email?: string;
  offerId?: string;
}) {
  try {
    const session = await auth();
    const agencyId = session?.user?.agencyId;
    if (!agencyId) {
      return { success: false, error: "Non autorisé." };
    }

    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const phone = data.phone.trim();

    if (!firstName || !lastName || !phone) {
      return {
        success: false,
        error: "Prénom, nom et téléphone sont obligatoires.",
      };
    }

    const parsedBirth =
      data.birthDate && !Number.isNaN(new Date(data.birthDate).getTime())
        ? new Date(data.birthDate)
        : null;

    const parsedExpiry =
      data.passportExpiry && !Number.isNaN(new Date(data.passportExpiry).getTime())
        ? new Date(data.passportExpiry)
        : null;

    const client = await prisma.client.create({
      data: {
        firstName,
        lastName,
        phone,
        email: data.email?.trim() || null,
        passport: data.passport?.trim() || null,
        nationality: data.nationality?.trim() || null,
        birthDate: parsedBirth,
        passportExpiry: parsedExpiry,
        source: "SCAN_PASSEPORT",
        agencyId,
      },
    });

    let createdBookingId: string | null = null;
    let offerTitle = "";

    if (data.offerId) {
      const offer = await prisma.offer.findFirst({
        where: { id: data.offerId, agencyId },
        select: { id: true, title: true },
      });
      if (offer) {
        const booking = await prisma.booking.create({
          data: {
            clientId: client.id,
            offerId: offer.id,
            agencyId,
            status: "EN_ATTENTE",
          },
        });
        createdBookingId = booking.id;
        offerTitle = offer.title;
      }
    }

    await logActivity({
      action: "CREATE",
      module: "Clients",
      targetLabel: `Client scanné (OCR) : ${firstName} ${lastName}`,
      details: `Passeport : ${data.passport?.trim() || "—"} • Tél : ${phone}${offerTitle ? ` • Voyage : ${offerTitle}` : ""}`,
      link: createdBookingId
        ? `/dashboard/clients/${createdBookingId}`
        : "/dashboard/clients",
    });

    revalidatePath("/dashboard/clients");
    revalidatePath("/dashboard/crm");
    revalidatePath("/dashboard/visas");
    revalidatePath("/dashboard/omra");
    revalidatePath("/dashboard/dettes");
    revalidatePath("/dashboard/facturation");
    revalidatePath("/dashboard");

    return {
      success: true,
      clientId: client.id,
      bookingId: createdBookingId,
    };
  } catch (err: any) {
    console.error("saveScannedClientAction error:", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de l'enregistrement du client.",
    };
  }
}