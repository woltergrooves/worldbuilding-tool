import { notFound } from "next/navigation";
import { EntryForm } from "@/components/EntryForm";
import { getDb } from "@/lib/db/client";
import { ENTRY_KINDS, type EntryKind } from "@/lib/db/schema";
import { listEntries } from "@/lib/entries";
import { listEras } from "@/lib/eras";
import { getWorldBySlug } from "@/lib/worlds";
import { saveEntryAction } from "../actions";

export const metadata = { title: "New entry" };

export default async function NewEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ world: string }>;
  searchParams: Promise<{ title?: string; kind?: string }>;
}) {
  const { world: worldSlug } = await params;
  const sp = await searchParams;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const [eras, entries] = await Promise.all([listEras(db, world.id), listEntries(db, world.id)]);
  const kind = (ENTRY_KINDS as readonly string[]).includes(sp.kind ?? "")
    ? (sp.kind as EntryKind)
    : "place";
  return (
    <main className="page">
      <h1>New entry</h1>
      <EntryForm
        action={saveEntryAction.bind(null, world.slug, null)}
        cancelHref={`/w/${world.slug}`}
        initial={{ title: (sp.title ?? "").slice(0, 120), kind, status: "concept", body: "" }}
        eras={eras}
        titles={entries.map((e) => e.title)}
        erasHref={`/w/${world.slug}/timeline`}
      />
    </main>
  );
}
