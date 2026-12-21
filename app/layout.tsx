import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { loginRequired } from "@/lib/auth";
import { hasSession } from "@/lib/session";
import { logout } from "./login/actions";
import "@fontsource-variable/grenze-gotisch";
import "@fontsource-variable/alegreya";
import "@fontsource-variable/alegreya/wght-italic.css";
import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Codex", template: "%s, Codex" },
  description: "A private archive for the worlds you build.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Codex", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dfe4dd" },
    { media: "(prefers-color-scheme: dark)", color: "#10172b" },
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
