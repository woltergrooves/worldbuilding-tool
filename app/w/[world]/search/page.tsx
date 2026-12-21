import Link from "next/link";
import { notFound } from "next/navigation";
import { SearchResults } from "@/components/SearchResults";
import { getDb } from "@/lib/db/client";
import { searchEntries } from "@/lib/entries";
import { getWorldBySlug } from "@/lib/worlds";

export const metadata = { title: "Search" };

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ world: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { world: worldSlug } = await params;
  const q = ((await searchParams).q ?? "").trim();
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const results = await searchEntries(db, world.id, q);
  return (
    <main className="page">
      <p className="eyebrow">
        <Link href={`/w/${world.slug}`}>{world.name}</Link>
      </p>
      <h1>Search</h1>
      <form className="search" action={`/w/${world.slug}/search`} role="search">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search this world"
          aria-label="Search this world"
        />
        <button className="btn">Search</button>
      </form>
      <SearchResults worldSlug={world.slug} q={q} results={results} />
    </main>
  );
}
