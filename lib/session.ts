import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, loginRequired, verifySessionToken } from "./auth";

/** Second line of defence behind the middleware, for server actions and routes. */
export async function hasSession(): Promise<boolean> {
  if (!loginRequired()) return true;
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect("/login");
}
