import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const SESSION_COOKIE = "wb_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const encoder = new TextEncoder();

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

function secret(): Uint8Array | null {
  const value = process.env.SESSION_SECRET;
  return value ? encoder.encode(value) : null;
}

export async function createSessionToken(expiresInSeconds = SESSION_MAX_AGE): Promise<string> {
  const key = secret();
  if (!key) throw new Error("SESSION_SECRET is not set");
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ owner: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(now)
    .setExpirationTime(now + expiresInSeconds)
    .sign(key);
}

export async function verifySessionToken(token?: string): Promise<boolean> {
  const key = secret();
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
