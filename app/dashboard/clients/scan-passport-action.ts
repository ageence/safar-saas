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

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;

  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

function normalizeDate(val: unknown): string {
  if (typeof val !== "string") return "";
  const trimmed = val.trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Supporte aussi DD/MM/YYYY ou DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{2})[\/.-](\d{2})[\/.-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  }

  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

function formatProviderError(status: number, bodyText: string): string {
  try {
    const parsed = JSON.parse(bodyText);
    const msg =
      parsed?.error?.message ||
      parsed?.message ||
      bodyText.slice(0, 140);
    return `HTTP ${status}: ${String(msg).slice(0, 140)}`;
  } catch {
    return `HTTP ${status}: ${bodyText.slice(0, 140)}`;
  }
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

    const match = base64DataUrl.match(
      /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
    );
    if (!match) {
      return { success: false, error: "Format d'image invalide." };
    }

    const mimeType = match[1];
    const base64Data = match[2];

    const prompt = `Extrais les informations de ce passeport (lis la page photo et la zone MRZ en bas).
Réponds UNIQUEMENT avec un objet JSON valide sans aucun texte autour :
{
  "firstName": "Prénom(s)",
  "lastName": "Nom de famille",
  "passport": "Numéro de passeport sans espaces",
  "nationality": "Nationalité",
  "birthDate": "YYYY-MM-DD",
  "passportExpiry": "YYYY-MM-DD"
}
Si un champ est illisible, mets une chaîne vide "".`;

    const geminiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    const errors: string[] = [];
    let rawText = "";

    // 1) Tentative Gemini Vision
    if (geminiKey) {
      const geminiModels = [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
      ];

      for (const model of geminiModels) {
        try {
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
                        inlineData: {
                          mimeType,
                          data: base64Data,
                        },
                      },
                    ],
                  },
                ],
                safetySettings: [
                  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
                  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
                ],
                generationConfig: {
                  temperature: 0.1,
                },
              }),
            }
          );

          if (res.ok) {
            const json = await res.json();
            const text =
              json?.candidates?.[0]?.content?.parts
                ?.map((p: any) => p?.text || "")
                .join("\n")
                .trim() || "";
            if (text) {
              rawText = text;
              break;
            }
            const finishReason =
              json?.candidates?.[0]?.finishReason || "EMPTY_RESPONSE";
            errors.push(`Gemini(${model}): ${finishReason}`);
          } else {
            const errBody = await res.text();
            errors.push(
              `Gemini(${model}) ${formatProviderError(res.status, errBody)}`
            );
            // Clé invalide : inutile de tester les autres modèles Gemini
            if (res.status === 400 || res.status === 401 || res.status === 403) {
              break;
            }
          }
        } catch (e: any) {
          errors.push(`Gemini(${model}): ${e?.message || "Erreur réseau"}`);
        }
      }
    }

    // 2) Fallback OpenAI Vision si Gemini n'a rien renvoyé
    if (!rawText && openaiKey) {
      try {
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
                  { type: "image_url", image_url: { url: base64DataUrl } },
                ],
              },
            ],
          }),
        });

        if (res.ok) {
          const json = await res.json();
          rawText = json?.choices?.[0]?.message?.content || "";
        } else {
          const errBody = await res.text();
          errors.push(`OpenAI ${formatProviderError(res.status, errBody)}`);
        }
      } catch (e: any) {
        errors.push(`OpenAI: ${e?.message || "Erreur réseau"}`);
      }
    }

    // 3) Fallback Groq Vision si configuré
    if (!rawText && groqKey) {
      try {
        const res = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${groqKey}`,
            },
            body: JSON.stringify({
              model: "meta-llama/llama-4-scout-17b-16e-instruct",
              temperature: 0.1,
              messages: [
                {
                  role: "user",
                  content: [
                    { type: "text", text: prompt },
                    { type: "image_url", image_url: { url: base64DataUrl } },
                  ],
                },
              ],
            }),
          }
        );

        if (res.ok) {
          const json = await res.json();
          rawText = json?.choices?.[0]?.message?.content || "";
        } else {
          const errBody = await res.text();
          errors.push(`Groq ${formatProviderError(res.status, errBody)}`);
        }
      } catch (e: any) {
        errors.push(`Groq: ${e?.message || "Erreur réseau"}`);
      }
    }

    if (!geminiKey && !openaiKey && !groqKey) {
      return {
        success: false,
        error:
          "Aucune clé IA configurée sur Vercel (GEMINI_API_KEY, OPENAI_API_KEY ou GROQ_API_KEY).",
      };
    }

    if (!rawText) {
      const detail = errors[0] || "Aucune réponse IA.";
      console.error("Passport OCR all providers failed:", errors);
      return {
        success: false,
        error: `OCR indisponible (${detail}). Vérifiez votre clé API ou remplissez manuellement.`,
      };
    }

    const parsed = extractJsonObject(rawText);
    if (!parsed) {
      console.error("Passport OCR unparseable output:", rawText);
      return {
        success: false,
        error:
          "Photo trop floue ou passeport non reconnu. Essayez une photo plus nette.",
      };
    }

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
      error: `Erreur OCR : ${err?.message || "échec inattendu"}`,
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
      data.passportExpiry &&
      !Number.isNaN(new Date(data.passportExpiry).getTime())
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
      details: `Passeport : ${data.passport?.trim() || "—"} • Tél : ${phone}${
        offerTitle ? ` • Voyage : ${offerTitle}` : ""
      }`,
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