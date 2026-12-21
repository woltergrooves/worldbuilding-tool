import Link from "next/link";
import { notFound } from "next/navigation";
import { KindFilter } from "@/components/KindFilter";
import { StatusBadge } from "@/components/StatusBadge";
import { getDb } from "@/lib/db/client";
import {
  ENTRY_KINDS,
  ENTRY_STATUSES,
  type EntryKind,
  type EntryStatus,
} from "@/lib/db/schema";
import { listEntries } from "@/lib/entries";
import { KIND_PLURAL } from "@/lib/labels";
import { getWorldBySlug } from "@/lib/worlds";

export const dynamic = "force-dynamic";

export default async function WorldPage({
  params,
  searchParams,
}: {
  params: Promise<{ world: string }>;
  searchParams: Promise<{ kind?: string; status?: string }>;
}) {
  const { world: worldSlug } = await params;
  const sp = await searchParams;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();

  const kind = (ENTRY_KINDS as readonly string[]).includes(sp.kind ?? "")
    ? (sp.kind as EntryKind)
    : undefined;
  const status = (ENTRY_STATUSES as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as EntryStatus)
    : undefined;
  const entries = await listEntries(db, world.id, { kind, status });
  const filtered = Boolean(kind || status);

  return (
    <main className="page">
      <p className="eyebrow">
        <Link href="/">All worlds</Link>
      </p>
      <h1>{world.name}</h1>
      <form className="search" action={`/w/${world.slug}/search`} role="search">
        <input type="search" name="q" placeholder="Search this world" aria-label="Search this world" />
        <button className="btn">Search</button>
      </form>
      <div className="row between">
        <Link className="btn primary" href={`/w/${world.slug}/new${kind ? `?kind=${kind}` : ""}`}>
          New entry
        </Link>
        <a className="btn quiet" href={`/api/worlds/${world.slug}/export`}>
          Export backup
        </a>
      </div>
      <KindFilter worldSlug={world.slug} kind={kind} status={status} />
      {entries.length === 0 ? (
        <p className="empty">
          {filtered ? "Nothing here matches these filters." : "The Codex is empty. Write its first page."}
        </p>
      ) : (
        ENTRY_KINDS.filter((k) => entries.some((e) => e.kind === k)).map((k) => (
          <section key={k} className="index-group">
            <h2>{KIND_PLURAL[k]}</h2>
            <ul className="entry-list">
              {entries
                .filter((e) => e.kind === k)
                .map((e) => (
                  <li key={e.id}>
                    <Link className="entry-link" href={`/w/${world.slug}/e/${e.slug}`}>
                      <span>{e.title}</span>
                      <StatusBadge status={e.status} />
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
