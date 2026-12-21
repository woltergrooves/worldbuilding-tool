import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { EntryForm } from "@/components/EntryForm";
import { getDb } from "@/lib/db/client";
import { getEntryBySlug, listEntries } from "@/lib/entries";
import { listEras } from "@/lib/eras";
import { getText } from "@/lib/texts";
import { getWorldBySlug } from "@/lib/worlds";
import { deleteEntryAction, saveEntryAction } from "../../../actions";

export const metadata = { title: "Edit entry" };

export default async function EditEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ world: string; entry: string }>;
  searchParams: Promise<{ text?: string; fact?: string }>;
}) {
  const { world: worldSlug, entry: entrySlug } = await params;
  const { text: textId, fact: factIndex } = await searchParams;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const entry = await getEntryBySlug(db, world.id, entrySlug);
  if (!entry) notFound();
  const [eras, entries, text] = await Promise.all([
    listEras(db, world.id),
    listEntries(db, world.id),
    textId ? getText(db, world.id, textId) : null,
  ]);
  const fact = text?.facts?.[Number(factIndex)];
  const body = fact ? [entry.body.trimEnd(), fact.body].filter(Boolean).join("\n\n") : entry.body;
  return (
    <main className="page">
      <h1>Edit {entry.title}</h1>
      {fact ? (
        <p className="notice">
          The passage from “{text!.title}” is at the end of the text. Nothing changes until you save.
        </p>
      ) : null}
      <EntryForm
        action={saveEntryAction.bind(null, world.slug, entry.id)}
        cancelHref={`/w/${world.slug}/e/${entry.slug}`}
        initial={{ ...entry, body }}
        eras={eras}
        titles={entries.filter((e) => e.id !== entry.id).map((e) => e.title)}
        erasHref={`/w/${world.slug}/timeline`}
        fact={fact ? `${text!.id}:${Number(factIndex)}` : undefined}
      />
      <section className="panel">
        <ActionButton
          action={deleteEntryAction.bind(null, world.slug, entry.id)}
          className="btn danger"
          busy="Deleting…"
          confirm={`Delete "${entry.title}"? This cannot be undone.`}
        >
          Delete this entry
        </ActionButton>
      </section>
    </main>
  );
}
