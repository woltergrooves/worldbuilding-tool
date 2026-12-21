import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const SESSION_COOKIE = "wb_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const encoder = new TextEncoder();

/** Login is only enforced when OWNER_PASSWORD is set. Without it the app is open. */
export function loginRequired(): boolean {
  return Boolean(process.env.OWNER_PASSWORD);
}

/** Constant-time comparison against OWNER_PASSWORD. False when it is unset. */
export function checkPassword(input: string): boolean {
  const expected = process.env.OWNER_PASSWORD;
  if (!expected) return false;
  const a = encoder.encode(input);
  const b = encoder.encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a[i % (a.length || 1)] ?? 0) ^ b[i];
  return diff === 0;
}

/**
 * Signing key for sessions. SESSION_SECRET when set; otherwise derived from the
 * owner password and the database URL (which carries a long random password), so
 * no extra secret is needed and changing the password signs every device out.
 */
async function secret(): Promise<Uint8Array | null> {
  const explicit = process.env.SESSION_SECRET;
  if (explicit) return encoder.encode(explicit);
  const password = process.env.OWNER_PASSWORD;
  const database = process.env.DATABASE_URL;
  if (!password || !database) return null;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`wb-session\n${password}\n${database}`),
  );
  return new Uint8Array(digest);
}

export async function createSessionToken(expiresInSeconds = SESSION_MAX_AGE): Promise<string> {
  const key = await secret();
  if (!key) throw new Error("No session key: set OWNER_PASSWORD and DATABASE_URL");
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ owner: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(now)
    .setExpirationTime(now + expiresInSeconds)
    .sign(key);
}

export async function verifySessionToken(token?: string): Promise<boolean> {
  const key = await secret();
  if (!key || !token) return false;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload.owner === true;
  } catch {
    return false;
  }
}

/** Where to go after login: only paths on this site, never back to /login. */
export function safeNext(next: unknown): string {
  if (typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  if (next === "/login" || next.startsWith("/login?")) return "/";
  return next;
}
