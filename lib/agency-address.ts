export type AgencySocials = {
  facebookName: string;
  facebookUrl: string;
  instagramName: string;
  instagramUrl: string;
  tiktokName: string;
  tiktokUrl: string;
};

export const EMPTY_AGENCY_SOCIALS: AgencySocials = {
  facebookName: "",
  facebookUrl: "",
  instagramName: "",
  instagramUrl: "",
  tiktokName: "",
  tiktokUrl: "",
};

export function normalizeSocialUrl(url?: string | null): string {
  const clean = String(url || "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

export function formatAgencyAddress(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{")) return trimmed;

  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed?.location === "string" && parsed.location.trim()) {
      return parsed.location.trim();
    }
    return "";
  } catch {
    return "";
  }
}

export function extractAgencySocials(raw?: string | null): AgencySocials {
  if (!raw) return { ...EMPTY_AGENCY_SOCIALS };
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{")) return { ...EMPTY_AGENCY_SOCIALS };

  try {
    const parsed = JSON.parse(trimmed);
    const s = parsed?.socials;
    if (!s || typeof s !== "object") return { ...EMPTY_AGENCY_SOCIALS };
    return {
      facebookName: String(s.facebookName || "").trim(),
      facebookUrl: String(s.facebookUrl || "").trim(),
      instagramName: String(s.instagramName || "").trim(),
      instagramUrl: String(s.instagramUrl || "").trim(),
      tiktokName: String(s.tiktokName || "").trim(),
      tiktokUrl: String(s.tiktokUrl || "").trim(),
    };
  } catch {
    return { ...EMPTY_AGENCY_SOCIALS };
  }
}

export function formatAgencySocialsLine(socials: AgencySocials): string {
  const parts: string[] = [];
  if (socials.instagramName) {
    parts.push(
      `IG: ${socials.instagramName.startsWith("@") ? socials.instagramName : `@${socials.instagramName}`}`
    );
  }
  if (socials.tiktokName) {
    parts.push(
      `TikTok: ${socials.tiktokName.startsWith("@") ? socials.tiktokName : `@${socials.tiktokName}`}`
    );
  }
  if (socials.facebookName) {
    parts.push(`FB: ${socials.facebookName}`);
  }
  return parts.join("  •  ");
}