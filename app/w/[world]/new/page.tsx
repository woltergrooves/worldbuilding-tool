import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryForm } from "@/components/EntryForm";
import { getDb } from "@/lib/db/client";
import { ENTRY_KINDS, type EntryKind } from "@/lib/db/schema";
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
  const world = await getWorldBySlug(await getDb(), worldSlug);
  if (!world) notFound();
  const kind = (ENTRY_KINDS as readonly string[]).includes(sp.kind ?? "")
    ? (sp.kind as EntryKind)
    : "place";
  return (
    <main className="page">
      <p className="eyebrow">
        <Link href={`/w/${world.slug}`}>{world.name}</Link>
      </p>
      <h1>New entry</h1>
      <EntryForm
        action={saveEntryAction.bind(null, world.slug, null)}
        cancelHref={`/w/${world.slug}`}
        initial={{ title: (sp.title ?? "").slice(0, 120), kind, status: "concept", body: "" }}
      />
    </main>
  );
}
