import Link from "next/link";
import { notFound } from "next/navigation";
import { EraForm } from "@/components/EraForm";
import { PushSelect } from "@/components/PushSelect";
import { StatusBadge } from "@/components/StatusBadge";
import { buildTimeline, formatYear } from "@/lib/dates";
import { getDb } from "@/lib/db/client";
import { listEntries, relatedSlugs, snippet } from "@/lib/entries";
import { listEras } from "@/lib/eras";
import { KIND_LABEL } from "@/lib/labels";
import { getWorldBySlug } from "@/lib/worlds";
import { saveEraAction } from "../actions";

export const metadata = { title: "Timeline" };

export default async function TimelinePage({
  params,
  searchParams,
}: {
  params: Promise<{ world: string }>;
  searchParams: Promise<{ about?: string; only?: string }>;
}) {
  const { world: worldSlug } = await params;
  const { about = "", only = "" } = await searchParams;
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const [entries, eras] = await Promise.all([listEntries(db, world.id), listEras(db, world.id)]);
  const base = `/w/${world.slug}`;

  if (eras.length === 0) {
    return (
      <main className="page">
        <h1>Timeline</h1>
        <p className="lede">
          A timeline needs a calendar. Name the first era of {world.name} and give it a short form. A war in
          year 342 of the era “After Varn” then reads as 342 AV.
        </p>
        <EraForm action={saveEraAction.bind(null, world.slug, null)} submit="Add this era" />
      </main>
    );
  }

  const near = about ? await relatedSlugs(db, world.id, about) : null;
  const shown = entries.filter((e) => (!near || near.has(e.slug)) && (only !== "events" || e.kind === "event"));
  const line = buildTimeline(shown, eras);
  const href = (next: { about?: string; only?: string }) => {
    const q = new URLSearchParams();
    const merged = { about, only, ...next };
    if (merged.about) q.set("about", merged.about);
    if (merged.only) q.set("only", merged.only);
    return `${base}/timeline${q.size ? `?${q}` : ""}`;
  };
  const anchors = entries.filter((e) => e.kind === "faction" || e.kind === "place");

  return (
    <main className="page">
      <div className="head">
        <h1>Timeline</h1>
        <Link className="btn primary" href={`${base}/new?kind=event`}>
          New event
        </Link>
      </div>
      <div className="pair filters">
        <PushSelect
          label="Connected to"
          value={href({})}
          options={[
            { href: href({ about: "" }), label: "Anything" },
            ...anchors.map((e) => ({ href: href({ about: e.slug }), label: `${e.title} (${KIND_LABEL[e.kind]})` })),
            ...(about && !anchors.some((e) => e.slug === about) ? [{ href: href({}), label: about }] : []),
          ]}
        />
        <PushSelect
          label="Show"
          value={href({})}
          options={[
            { href: href({ only: "" }), label: "Everything with a date" },
            { href: href({ only: "events" }), label: "Events only" },
          ]}
        />
      </div>
      {line.length === 0 ? (
        <p className="empty">
          {entries.some((e) => e.eraId)
            ? "Nothing dated matches these filters."
            : "Nothing has a date yet. Give an entry a year and it appears here."}
        </p>
      ) : (
        line.map(({ era, items }) => (
          <section key={era.id} className="era">
            <h2>{era.name}</h2>
            <ol>
              {items.map((e) => {
                const until = formatYear({ eraId: e.endEraId, year: e.endYear }, eras);
                return (
                  <li key={e.id} className={e.status}>
                    <span className="year">
                      {e.year} <small>{era.abbreviation}</small>
                    </span>
                    <div>
                      <Link href={`${base}/e/${e.slug}`}>{e.title}</Link>
                      <p className="muted">
                        {KIND_LABEL[e.kind]}
                        {until ? `, until ${until}` : ""} {e.status !== "canon" ? <StatusBadge status={e.status} /> : null}
                      </p>
                      {e.kind === "event" && e.body.trim() ? <p className="snippet">{snippet(e.body, "", 160)}</p> : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))
      )}
      <p className="hint">
        Eras are kept in <Link href={`${base}/settings#calendar`}>the settings of this world</Link>.
      </p>
    </main>
  );
}
