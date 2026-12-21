import Link from "next/link";
import { getDb } from "@/lib/db/client";
import { listWorlds } from "@/lib/worlds";
import { WorldForm } from "./WorldForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const worlds = await listWorlds(await getDb());
  return (
    <main className="page">
      <p className="eyebrow">The archive</p>
      <h1>Your worlds</h1>
      {worlds.length === 0 ? (
        <p className="empty">No worlds yet. Every archive starts with a name.</p>
      ) : (
        <ul className="cards">
          {worlds.map((w) => (
            <li key={w.id}>
              <Link href={`/w/${w.slug}`} className="card">
                <strong>{w.name}</strong>
                <small>Lore in {w.loreLanguage === "nl" ? "Nederlands" : "English"}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <section className="panel">
        <h2>A new world</h2>
        <WorldForm />
      </section>
    </main>
  );
}
