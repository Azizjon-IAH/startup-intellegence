import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "iah_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

function sign(expiry: string, secret: string) {
  return createHmac("sha256", secret).update(expiry).digest("hex");
}

export function createAdminToken() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const expiry = String(Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS);
  return `${expiry}.${sign(expiry, secret)}`;
}

export function verifyAdminToken(token: string | undefined) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || !token) return false;

  const [expiry, signature, ...rest] = token.split(".");
  if (!expiry || !signature || rest.length || Number(expiry) <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expected = sign(expiry, secret);
  const receivedBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  return receivedBytes.length === expectedBytes.length && timingSafeEqual(receivedBytes, expectedBytes);
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  return verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
}

export const adminSessionMaxAge = SESSION_TTL_SECONDS;
