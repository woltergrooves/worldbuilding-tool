import Link from "next/link";
import { notFound } from "next/navigation";
import { WriteForm } from "@/components/WriteForm";
import { getDb } from "@/lib/db/client";
import { listEntries } from "@/lib/entries";
import { getWorldBySlug } from "@/lib/worlds";
import { writeTextAction } from "../../actions";

export const metadata = { title: "A new text" };
export const maxDuration = 180;

export default async function NewTextPage({
  params,
  searchParams,
}: {
  params: Promise<{ world: string }>;
  searchParams: Promise<{ about?: string }>;
}) {
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) notFound();
  const { about } = await searchParams;
  const canon = await listEntries(db, world.id, { status: "canon" });
  return (
    <main className="page">
      <h1>A new text</h1>
      {canon.length === 0 ? (
        <p className="lede">
          The AI writes only from what you made canon, and {world.name} has no canon yet. Open an entry in{" "}
          <Link href={`/w/${world.slug}`}>the Codex</Link>, choose Edit, and set its status to Canon.
        </p>
      ) : (
        <WriteForm
          action={writeTextAction.bind(null, world.slug)}
          subjects={canon.map((e) => ({ id: e.id, title: e.title }))}
          subject={canon.find((e) => e.slug === about)?.id ?? ""}
        />
      )}
    </main>
  );
}
