import { safeNext } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <main className="page narrow">
      <p className="eyebrow">Private archive</p>
      <h1>The Codex is closed</h1>
      <p className="lede">Only its keeper may enter.</p>
      <LoginForm next={safeNext(next)} />
    </main>
  );
}
