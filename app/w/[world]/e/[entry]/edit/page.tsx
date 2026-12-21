import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteEntryButton } from "@/components/DeleteEntryButton";
import { EntryForm } from "@/components/EntryForm";
import { getDb } from "@/lib/db/client";
import { getEntryBySlug } from "@/lib/entries";
import { getWorldBySlug } from "@/lib/worlds";
import { deleteEntryAction, saveEntryAction } from "../../../actions";

export const metadata = { title: "Edit entry" };

export default async function EditEntryPage({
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
  const entryHref = `/w/${world.slug}/e/${entry.slug}`;
  return (
    <main className="page">
      <p className="eyebrow">
        <Link href={`/w/${world.slug}`}>{world.name}</Link>
      </p>
      <h1>Edit “{entry.title}”</h1>
      <EntryForm
        action={saveEntryAction.bind(null, world.slug, entry.id)}
        cancelHref={entryHref}
        initial={{ title: entry.title, kind: entry.kind, status: entry.status, body: entry.body }}
      />
      <section className="panel">
        <DeleteEntryButton
          action={deleteEntryAction.bind(null, world.slug, entry.id)}
          title={entry.title}
        />
      </section>
    </main>
  );
}
