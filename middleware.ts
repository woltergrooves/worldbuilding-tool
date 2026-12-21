import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, loginRequired, verifySessionToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (!loginRequired()) {
    return pathname === "/login"
      ? NextResponse.redirect(new URL("/", req.url))
      : NextResponse.next();
  }
  if (pathname === "/login") return NextResponse.next();

  if (await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL("/login", req.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except Next's own assets, the web manifest and icons.
  matcher: ["/((?!_next/|manifest.webmanifest|icon|apple-icon|favicon.ico).*)"],
};
