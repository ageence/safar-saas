export type B2bPaymentStatus = "NON_PAYE" | "ACOMPTE" | "PAYE";

export interface B2bOrderMeta {
  buyerNotes: string;
  passengers: string;
  contractNumber: string;
  verificationCode: string;
  requestedAt: string;
  acceptedAt: string;
  rejectedAt: string;
  rejectionReason: string;
  sellerNote: string;
  paymentStatus: B2bPaymentStatus;
  paidAmount: number;
  paymentMethod: string;
  paymentRef: string;
  paymentUpdatedAt: string;
}

export function getCleanAgencyLocation(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      return typeof parsed.location === "string" ? parsed.location : "";
    } catch {
      return "";
    }
  }
  return trimmed;
}

export function generateContractCodes(orderId: string): {
  contractNumber: string;
  verificationCode: string;
} {
  const year = new Date().getFullYear();
  const tail = orderId.slice(-6).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return {
    contractNumber: `CTR-B2B-${year}-${tail}`,
    verificationCode: `VRF-${tail.slice(0, 4)}-${rand}`,
  };
}

export function parseB2bOrderMeta(
  rawNotes: string | null | undefined,
  fallbackCreatedAt: string
): B2bOrderMeta {
  const base: B2bOrderMeta = {
    buyerNotes: "",
    passengers: "",
    contractNumber: "",
    verificationCode: "",
    requestedAt: fallbackCreatedAt,
    acceptedAt: "",
    rejectedAt: "",
    rejectionReason: "",
    sellerNote: "",
    paymentStatus: "NON_PAYE",
    paidAmount: 0,
    paymentMethod: "",
    paymentRef: "",
    paymentUpdatedAt: "",
  };

  if (!rawNotes) return base;

  const trimmed = rawNotes.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        buyerNotes: typeof parsed.buyerNotes === "string" ? parsed.buyerNotes : "",
        passengers: typeof parsed.passengers === "string" ? parsed.passengers : "",
        contractNumber:
          typeof parsed.contractNumber === "string" ? parsed.contractNumber : "",
        verificationCode:
          typeof parsed.verificationCode === "string"
            ? parsed.verificationCode
            : "",
        requestedAt:
          typeof parsed.requestedAt === "string"
            ? parsed.requestedAt
            : fallbackCreatedAt,
        acceptedAt: typeof parsed.acceptedAt === "string" ? parsed.acceptedAt : "",
        rejectedAt: typeof parsed.rejectedAt === "string" ? parsed.rejectedAt : "",
        rejectionReason:
          typeof parsed.rejectionReason === "string" ? parsed.rejectionReason : "",
        sellerNote: typeof parsed.sellerNote === "string" ? parsed.sellerNote : "",
        paymentStatus:
          parsed.paymentStatus === "PAYE" || parsed.paymentStatus === "ACOMPTE"
            ? parsed.paymentStatus
            : "NON_PAYE",
        paidAmount: Number(parsed.paidAmount) || 0,
        paymentMethod:
          typeof parsed.paymentMethod === "string" ? parsed.paymentMethod : "",
        paymentRef: typeof parsed.paymentRef === "string" ? parsed.paymentRef : "",
        paymentUpdatedAt:
          typeof parsed.paymentUpdatedAt === "string"
            ? parsed.paymentUpdatedAt
            : "",
      };
    } catch {
      return { ...base, buyerNotes: rawNotes };
    }
  }

  return { ...base, buyerNotes: rawNotes };
}

export function serializeB2bOrderMeta(meta: B2bOrderMeta): string {
  return JSON.stringify(meta);
}