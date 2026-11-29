import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "safar_owner_token";
const OWNER_SECRET =
  process.env.OWNER_PANEL_SECRET || "safar-owner-private-panel-secret-2026";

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