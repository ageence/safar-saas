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
  adminPasswordEnc?: string;
  logs: LicenseLogEntry[];
}

export interface LicenseEvaluation {
  isConfigured: boolean;
  isSuspended: boolean;
  isExpired: boolean;
  isBlocked: boolean;
  daysLeft: number | null;
  showWarning: boolean;
  endDate: string | null;
  licenseKey: string;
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
    adminPasswordEnc: "",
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
        adminPasswordEnc: parsed.adminPasswordEnc || "",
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

export function evaluateAgencyLicense(
  agency:
    | {
        id: string;
        address?: string | null;
        createdAt: Date;
      }
    | null
    | undefined
): LicenseEvaluation {
  if (!agency) {
    return {
      isConfigured: false,
      isSuspended: false,
      isExpired: false,
      isBlocked: false,
      daysLeft: null,
      showWarning: false,
      endDate: null,
      licenseKey: "",
    };
  }

  const isConfigured = Boolean(
    agency.address && agency.address.trim().startsWith("{")
  );
  if (!isConfigured) {
    return {
      isConfigured: false,
      isSuspended: false,
      isExpired: false,
      isBlocked: false,
      daysLeft: null,
      showWarning: false,
      endDate: null,
      licenseKey: "",
    };
  }

  const meta = parseAgencyAddressMeta(
    agency.address,
    agency.id,
    agency.createdAt
  );
  const isSuspended = meta.status === "SUSPENDED";
  const endMs = new Date(meta.endDate).getTime();
  const daysLeft = Math.ceil((endMs - Date.now()) / (1000 * 60 * 60 * 24));
  const isExpired = !Number.isNaN(endMs) && daysLeft <= 0;
  const isBlocked = isSuspended || isExpired;
  const showWarning = !isBlocked && daysLeft <= 7;

  return {
    isConfigured: true,
    isSuspended,
    isExpired,
    isBlocked,
    daysLeft,
    showWarning,
    endDate: meta.endDate,
    licenseKey: meta.licenseKey,
  };
}