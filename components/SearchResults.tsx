import Link from "next/link";
import type { Entry } from "@/lib/db/schema";
import { snippet } from "@/lib/entries";
import { KIND_LABEL } from "@/lib/labels";
import { StatusBadge } from "./StatusBadge";

type Result = Pick<Entry, "id" | "slug" | "title" | "kind" | "status" | "body">;

export function SearchResults({
  worldSlug,
  q,
  results,
}: {
  worldSlug: string;
  q: string;
  results: Result[];
}) {
  if (results.length === 0) {
    return <p className="empty">No entries match “{q}”</p>;
  }
  return (
    <ul className="entry-list">
      {results.map((e) => (
        <li key={e.id}>
          <Link className="entry-link" href={`/w/${worldSlug}/e/${e.slug}`}>
            <span>
              {e.title} <small className="muted">· {KIND_LABEL[e.kind]}</small>
            </span>
            <StatusBadge status={e.status} />
          </Link>
          {e.body.trim() ? <span className="snippet">{snippet(e.body, q)}</span> : null}
        </li>
      ))}
    </ul>
  );
}
