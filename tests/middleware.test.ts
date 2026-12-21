import { beforeEach, expect, test } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth";

beforeEach(() => {
  process.env.OWNER_PASSWORD = "correct horse";
  process.env.SESSION_SECRET = "test-secret-test-secret-test-secret!";
});

const req = (path: string, cookie?: string) =>
  new NextRequest(`https://app.test${path}`, {
    headers: cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {},
  });

test("pages without a session redirect to login with next", async () => {
  const res = await middleware(req("/w/x"));
  expect(res.status).toBe(307);
  expect(res.headers.get("location")).toBe("https://app.test/login?next=%2Fw%2Fx");
});

test("api without a session returns 401", async () => {
  const res = await middleware(req("/api/worlds/x/export"));
  expect(res.status).toBe(401);
  expect(res.headers.get("location")).toBeNull();
});

test("an invalid cookie is treated as no session", async () => {
  expect((await middleware(req("/", "garbage"))).status).toBe(307);
});

test("a valid session passes through", async () => {
  const res = await middleware(req("/w/x", await createSessionToken()));
  expect(res.status).toBe(200);
  expect(res.headers.get("x-middleware-next")).toBe("1");
});

test("login is reachable without a session", async () => {
  const res = await middleware(req("/login"));
  expect(res.headers.get("x-middleware-next")).toBe("1");
});

test("without OWNER_PASSWORD the app is open: no login needed", async () => {
  delete process.env.OWNER_PASSWORD;
  expect((await middleware(req("/w/x"))).headers.get("x-middleware-next")).toBe("1");
  expect((await middleware(req("/api/worlds/x/export"))).status).toBe(200);
  const login = await middleware(req("/login"));
  expect(login.status).toBe(307);
  expect(login.headers.get("location")).toBe("https://app.test/");
});
