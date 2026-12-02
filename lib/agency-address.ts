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