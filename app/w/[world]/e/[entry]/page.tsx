import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { EntryBody } from "@/components/EntryBody";
import { KeeperPanel } from "@/components/KeeperPanel";
import { StatusBadge } from "@/components/StatusBadge";
import { getCheck } from "@/lib/checks";
import { formatDate } from "@/lib/dates";
import { getDb } from "@/lib/db/client";
import { getBacklinks, getEntryBySlug, listEntries } from "@/lib/entries";
import { listEras } from "@/lib/eras";
import { FORM_LABEL, KIND_LABEL } from "@/lib/labels";
import { listMaps, listPins } from "@/lib/maps";
import { textsMentioning } from "@/lib/texts";
import { getWorldBySlug } from "@/lib/worlds";
import { askAction, checkEntryAction } from "../../actions";

export const maxDuration = 120; // the Keeper and the Questioner run from here

export async function generateMetadata({ params }: { params: Promise<{ world: string; entry: string }> }) {
  const { world: worldSlug, entry: entrySlug } = await params;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  const entry = world && (await getEntryBySlug(db, world.id, entrySlug));
  return { title: entry?.title ?? "Not found" };
}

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

  const [all, backlinks, eras, maps, pins, writings, check] = await Promise.all([
    listEntries(db, world.id),
    getBacklinks(db, world.id, entry.slug),
    listEras(db, world.id),
    listMaps(db, world.id),
    listPins(db, world.id),
    textsMentioning(db, world.id, entry.slug),
    getCheck(db, entry.id),
  ]);
  const base = `/w/${world.slug}`;
  const date = formatDate(entry, eras);
  const onMaps = maps.filter((m) => pins.some((p) => p.mapId === m.id && p.entryId === entry.id));

  return (
    <main className="page with-margin">
      <article>
        <h1>{entry.title}</h1>
        <div className="facts-line">
          <StatusBadge status={entry.status} />
          <Link href={`${base}?kind=${entry.kind}`}>{KIND_LABEL[entry.kind]}</Link>
          {date ? <Link href={`${base}/timeline`}>{date}</Link> : null}
          {onMaps.map((m) => (
            <Link key={m.id} href={`${base}/map?map=${m.id}&entry=${entry.slug}`}>
              On the map of {m.name}
            </Link>
          ))}
          <Link className="btn" href={`${base}/e/${entry.slug}/edit`}>
            Edit
          </Link>
        </div>
        {entry.body.trim() ? (
          <EntryBody body={entry.body} worldSlug={world.slug} existingSlugs={new Set(all.map((e) => e.slug))} />
        ) : (
          <p className="empty">Nothing written yet.</p>
        )}
      </article>
      <div className="margin">
        <section className="panel">
          <h2>Referenced by</h2>
          {backlinks.length + writings.length === 0 ? (
            <p className="muted">No other page mentions this one yet.</p>
          ) : (
            <ul className="entry-list">
              {backlinks.map((b) => (
                <li key={b.id}>
                  <Link className="entry-link" href={`${base}/e/${b.slug}`}>
                    <span>{b.title}</span>
                    <small className="muted">{KIND_LABEL[b.kind]}</small>
                  </Link>
                </li>
              ))}
              {writings.map((t) => (
                <li key={t.id}>
                  <Link className="entry-link" href={`${base}/library/${t.id}`}>
                    <span>{t.title}</span>
                    <small className="muted">{FORM_LABEL[t.form]}</small>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2>Go deeper</h2>
          <div className="stack">
            <ActionButton action={askAction.bind(null, world.slug, entry.slug)} busy="Thinking of questions…">
              Ask me about this
            </ActionButton>
            {entry.status === "canon" ? (
              <div>
                <Link className="btn" href={`${base}/library/new?about=${entry.slug}`}>
                  Write a text about this
                </Link>
              </div>
            ) : null}
          </div>
        </section>
        <KeeperPanel
          check={check}
          updatedAt={entry.updatedAt}
          action={checkEntryAction.bind(null, world.slug, entry.id)}
          hrefs={new Map(all.map((e) => [e.title, `${base}/e/${e.slug}`]))}
        />
      </div>
    </main>
  );
}
