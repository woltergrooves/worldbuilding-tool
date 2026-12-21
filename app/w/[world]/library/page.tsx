import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { getDb } from "@/lib/db/client";
import { snippet } from "@/lib/entries";
import { FORM_LABEL } from "@/lib/labels";
import { listTexts } from "@/lib/texts";
import { getWorldBySlug } from "@/lib/worlds";

export const metadata = { title: "Library" };

export default async function LibraryPage({ params }: { params: Promise<{ world: string }> }) {
  const db = await getDb();
  const world = await getWorldBySlug(db, (await params).world);
  if (!world) notFound();
  const texts = await listTexts(db, world.id);
  const base = `/w/${world.slug}`;
  const shelves = [
    { title: "Waiting for your judgement", items: texts.filter((t) => t.status === "concept") },
    { title: "Canon", items: texts.filter((t) => t.status === "canon") },
    { title: "Apocrypha", items: texts.filter((t) => t.status === "apocrypha") },
  ].filter((s) => s.items.length > 0);
  return (
    <main className="page">
      <div className="head">
        <h1>Library</h1>
        <Link className="btn primary" href={`${base}/library/new`}>
          Have a text written
        </Link>
      </div>
      {texts.length === 0 ? (
        <p className="lede">
          Letters, sermons, folktales and pamphlets from inside {world.name}. The AI writes them from your canon,
          and you decide what is true.
        </p>
      ) : null}
      {shelves.map((s) => (
        <section key={s.title} className="shelf">
          <h2>{s.title}</h2>
          <ul>
            {s.items.map((t) => (
              <li key={t.id}>
                <Link href={`${base}/library/${t.id}`} className="volume">
                  <strong>{t.title}</strong>
                  <span className="muted">
                    {FORM_LABEL[t.form]}
                    {t.author ? ` by ${t.author}` : ""}
                  </span>
                  <span className="snippet">{snippet(t.body, "", 150)}</span>
                  {t.status === "concept" ? <StatusBadge status={t.status} /> : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
