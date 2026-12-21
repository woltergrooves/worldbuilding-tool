import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryBody } from "@/components/EntryBody";
import { StatusBadge } from "@/components/StatusBadge";
import { getDb } from "@/lib/db/client";
import { getBacklinks, getEntryBySlug, resolveSlugs } from "@/lib/entries";
import { KIND_LABEL } from "@/lib/labels";
import { parseLinks } from "@/lib/links";
import { getWorldBySlug } from "@/lib/worlds";

export const dynamic = "force-dynamic";

export default async function EntryPage({
  params,
}: {
  params: Promise<{ world: string; entry: string }>;
}) {
  const { world: worldSlug, entry: entrySlug } = await params;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const entry = await getEntryBySlug(db, world.id, entrySlug);
  if (!entry) notFound();

  const [existing, backlinks] = await Promise.all([
    resolveSlugs(db, world.id, parseLinks(entry.body).map((l) => l.slug)),
    getBacklinks(db, world.id, entry.slug),
  ]);

  return (
    <main className="page">
      <p className="eyebrow">
        <Link href={`/w/${world.slug}`}>{world.name}</Link> · {KIND_LABEL[entry.kind]}
      </p>
      <h1>{entry.title}</h1>
      <div className="row between">
        <StatusBadge status={entry.status} />
        <Link className="btn" href={`/w/${world.slug}/e/${entry.slug}/edit`}>
          Edit
        </Link>
      </div>
      {entry.body.trim() ? (
        <EntryBody body={entry.body} worldSlug={world.slug} existingSlugs={existing} />
      ) : (
        <p className="empty">Nothing written yet.</p>
      )}
      <section className="panel">
        <h2>Referenced by</h2>
        {backlinks.length === 0 ? (
          <p className="muted">No other entry mentions this one yet.</p>
        ) : (
          <ul className="entry-list">
            {backlinks.map((b) => (
              <li key={b.id}>
                <Link className="entry-link" href={`/w/${world.slug}/e/${b.slug}`}>
                  <span>{b.title}</span>
                  <small className="muted">{KIND_LABEL[b.kind]}</small>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
