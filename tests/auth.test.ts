import { afterEach, beforeEach, expect, test } from "vitest";
import { SignJWT } from "jose";
import { checkPassword, createSessionToken, safeNext, verifySessionToken } from "@/lib/auth";

beforeEach(() => {
  process.env.OWNER_PASSWORD = "correct horse";
  process.env.SESSION_SECRET = "test-secret-test-secret-test-secret!";
});
afterEach(() => {
  delete process.env.OWNER_PASSWORD;
  delete process.env.SESSION_SECRET;
});

test("checkPassword", () => {
  expect(checkPassword("correct horse")).toBe(true);
  expect(checkPassword("wrong")).toBe(false);
  expect(checkPassword("")).toBe(false);
  delete process.env.OWNER_PASSWORD;
  expect(checkPassword("")).toBe(false);
  expect(checkPassword("correct horse")).toBe(false);
});

test("session tokens", async () => {
  expect(await verifySessionToken(await createSessionToken())).toBe(true);
  expect(await verifySessionToken(undefined)).toBe(false);
  expect(await verifySessionToken("garbage")).toBe(false);
  expect(await verifySessionToken(await createSessionToken(-10))).toBe(false);

  const forged = await new SignJWT({ owner: true })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode("another-secret-another-secret-123456"));
  expect(await verifySessionToken(forged)).toBe(false);

  const valid = await createSessionToken();
  delete process.env.SESSION_SECRET;
  expect(await verifySessionToken(valid)).toBe(false);
});

test("safeNext only allows same-origin paths", () => {
  expect(safeNext("/w/x")).toBe("/w/x");
  expect(safeNext("https://evil.com")).toBe("/");
  expect(safeNext("//evil.com")).toBe("/");
  expect(safeNext("/\\evil.com")).toBe("/");
  expect(safeNext(null)).toBe("/");
  expect(safeNext("/login")).toBe("/");
});
