import { notFound } from "next/navigation";
import { TextForm } from "@/components/TextForm";
import { getDb } from "@/lib/db/client";
import { listEntries } from "@/lib/entries";
import { getText } from "@/lib/texts";
import { getWorldBySlug } from "@/lib/worlds";
import { saveTextAction } from "../../../actions";

export const metadata = { title: "Edit text" };

export default async function EditTextPage({ params }: { params: Promise<{ world: string; text: string }> }) {
  const { world: worldSlug, text: id } = await params;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const text = await getText(db, world.id, id);
  if (!text) notFound();
  const entries = await listEntries(db, world.id);
  return (
    <main className="page">
      <h1>Edit {text.title}</h1>
      <TextForm
        action={saveTextAction.bind(null, world.slug, text.id)}
        cancelHref={`/w/${world.slug}/library/${text.id}`}
        initial={text}
        titles={entries.map((e) => e.title)}
      />
    </main>
  );
}
