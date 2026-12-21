import { notFound } from "next/navigation";
import { SearchResults } from "@/components/SearchResults";
import { getDb } from "@/lib/db/client";
import { searchEntries, snippet } from "@/lib/entries";
import { FORM_LABEL } from "@/lib/labels";
import { searchTexts } from "@/lib/texts";
import { getWorldBySlug } from "@/lib/worlds";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";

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
  const [results, writings] = await Promise.all([
    searchEntries(db, world.id, q),
    searchTexts(db, world.id, q),
  ]);
  return (
    <main className="page">
      <h1>Search</h1>
      <form className="search" action={`/w/${world.slug}/search`} role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Search this world" aria-label="Search this world" />
        <button className="btn">Search</button>
      </form>
      {results.length > 0 || writings.length === 0 ? (
        <SearchResults worldSlug={world.slug} q={q} results={results} />
      ) : null}
      {writings.length > 0 ? (
        <section className="index-group">
          <h2>In the Library</h2>
          <ul className="entry-list">
            {writings.map((t) => (
              <li key={t.id}>
                <Link className="entry-link" href={`/w/${world.slug}/library/${t.id}`}>
                  <span>
                    {t.title} <small className="muted">{FORM_LABEL[t.form]}</small>
                  </span>
                  <StatusBadge status={t.status} />
                </Link>
                <span className="snippet">{snippet(t.body, q)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
