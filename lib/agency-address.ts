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

function extractHandleFromUrl(url?: string | null): string {
  const clean = String(url || "").trim();
  if (!clean) return "";
  try {
    const parsed = new URL(normalizeSocialUrl(clean));
    const segments = parsed.pathname
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length === 0) return "";
    // Ignore les segments génériques comme /p/, /profile.php
    const candidate =
      segments[0].toLowerCase() === "profile.php" ? "" : segments[0];
    return decodeURIComponent(candidate).replace(/\/+$/, "");
  } catch {
    return "";
  }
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

  const ig = socials.instagramName || extractHandleFromUrl(socials.instagramUrl);
  if (ig) {
    parts.push(`IG: ${ig.startsWith("@") ? ig : `@${ig}`}`);
  }

  const tt = socials.tiktokName || extractHandleFromUrl(socials.tiktokUrl);
  if (tt) {
    parts.push(`TikTok: ${tt.startsWith("@") ? tt : `@${tt}`}`);
  }

  const fb = socials.facebookName || extractHandleFromUrl(socials.facebookUrl);
  if (fb) {
    parts.push(`FB: ${fb}`);
  }

  return parts.join("  •  ");
}