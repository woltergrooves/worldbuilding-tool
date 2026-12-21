import Link from "next/link";
import { getDb } from "@/lib/db/client";
import { countEntries } from "@/lib/entries";
import { listWorlds } from "@/lib/worlds";
import { WorldForm } from "./WorldForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDb();
  const [worlds, counts] = await Promise.all([listWorlds(db), countEntries(db)]);
  return (
    <main className="page">
      <h1>Your worlds</h1>
      {worlds.length === 0 ? (
        <p className="empty">No worlds yet. Every archive starts with a name.</p>
      ) : (
        <ul className="worlds">
          {worlds.map((w) => (
            <li key={w.id}>
              <Link href={`/w/${w.slug}`}>
                <strong>{w.name}</strong>
                <small>
                  {counts.get(w.id) ?? 0} {counts.get(w.id) === 1 ? "entry" : "entries"}
                </small>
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
