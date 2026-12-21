import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { loginRequired } from "@/lib/auth";
import { hasSession } from "@/lib/session";
import { logout } from "./login/actions";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Codex", template: "%s · Codex" },
  description: "A private archive for the worlds you build.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Codex", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3ead6" },
    { media: "(prefers-color-scheme: dark)", color: "#17130f" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const signedIn = loginRequired() && (await hasSession());
  return (
    <html lang="en">
      <body>
        <header className="masthead">
          <Link href="/" className="wordmark">
            Codex
          </Link>
          {signedIn ? (
            <form action={logout}>
              <button className="btn quiet">Sign out</button>
            </form>
          ) : null}
        </header>
        {children}
      </body>
    </html>
  );
}
