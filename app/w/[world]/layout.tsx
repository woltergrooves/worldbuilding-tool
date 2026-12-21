import Link from "next/link";
import { notFound } from "next/navigation";
import { WorldNav } from "@/components/WorldNav";
import { getDb } from "@/lib/db/client";
import { listQuestions } from "@/lib/questions";
import { getWorldBySlug } from "@/lib/worlds";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ world: string }> }) {
  const world = await getWorldBySlug(await getDb(), (await params).world);
  return { title: { default: world?.name ?? "Not found", template: `%s, ${world?.name ?? "Codex"}` } };
}

export default async function WorldLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ world: string }>;
}) {
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) notFound();
  const open = await listQuestions(db, world.id, "open");
  return (
    <div className="world">
      <aside className="world-side">
        <div className="world-name">
          <Link href={`/w/${world.slug}`}>{world.name}</Link>
          <span>
            <Link href="/">All worlds</Link>
            <Link href={`/w/${world.slug}/settings`}>Settings</Link>
          </span>
        </div>
        <WorldNav slug={world.slug} openQuestions={open.length} />
      </aside>
      {children}
    </div>
  );
}
