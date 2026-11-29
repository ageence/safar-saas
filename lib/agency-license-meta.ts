export interface LicenseLogEntry {
  id: string;
  action: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  note: string;
  createdAt: string;
}

export interface AgencyLicenseMeta {
  licenseKey: string;
  planName: string;
  status: "ACTIVE" | "SUSPENDED";
  startDate: string;
  endDate: string;
  location?: string;
  logs: LicenseLogEntry[];
}

export function parseAgencyAddressMeta(
  rawAddress: string | null | undefined,
  fallbackId: string,
  fallbackCreatedAt: Date
): AgencyLicenseMeta {
  const defaultEnd = new Date(
    fallbackCreatedAt.getTime() + 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  const fallback: AgencyLicenseMeta = {
    licenseKey: `SAFAR-${fallbackId.slice(-4).toUpperCase()}-PRO`,
    planName: "30 JOURS",
    status: "ACTIVE",
    startDate: fallbackCreatedAt.toISOString(),
    endDate: defaultEnd,
    location: rawAddress || "",
    logs: [],
  };

  if (!rawAddress) return fallback;

  try {
    if (rawAddress.startsWith("{")) {
      const parsed = JSON.parse(rawAddress);
      return {
        licenseKey: parsed.licenseKey || fallback.licenseKey,
        planName: parsed.planName || fallback.planName,
        status: parsed.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
        startDate: parsed.startDate || fallback.startDate,
        endDate: parsed.endDate || fallback.endDate,
        location: parsed.location || "",
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      };
    }
  } catch {
    // Plain text address fallback
  }

  return fallback;
}

export function serializeAgencyMeta(meta: AgencyLicenseMeta): string {
  return JSON.stringify(meta);
}