import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "safar_owner_token";
const OWNER_SECRET =
  process.env.OWNER_PANEL_SECRET || "safar-owner-private-panel-secret-2026";

function getAesKey() {
  return crypto.createHash("sha256").update(OWNER_SECRET).digest();
}

export function encryptOwnerSecret(plainText: string): string {
  if (!plainText) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAesKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptOwnerSecret(payload?: string | null): string {
  if (!payload) return "";
  const parts = payload.split(".");
  if (parts.length !== 3) return "";
  try {
    const [ivB64, tagB64, encB64] = parts;
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getAesKey(),
      Buffer.from(ivB64, "base64url")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encB64, "base64url")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return "";
  }
}

function signPayload(payload: string) {
  const sig = crypto
    .createHmac("sha256", OWNER_SECRET)
    .update(payload)
    .digest("hex");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}

function verifyPayload(token?: string): boolean {
  if (!token || !token.includes(".")) return false;
  const [b64, sig] = token.split(".");
  try {
    const payload = Buffer.from(b64, "base64url").toString("utf8");
    const expectedSig = crypto
      .createHmac("sha256", OWNER_SECRET)
      .update(payload)
      .digest("hex");
    if (sig !== expectedSig) return false;
    const data = JSON.parse(payload);
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function createOwnerSession() {
  const cookieStore = await cookies();
  const token = signPayload(
    JSON.stringify({ role: "OWNER", exp: Date.now() + 24 * 60 * 60 * 1000 })
  );
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
}

export async function clearOwnerSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function isOwnerAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifyPayload(token);
}