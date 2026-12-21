import Link from "next/link";
import {
  ENTRY_KINDS,
  ENTRY_STATUSES,
  type EntryKind,
  type EntryStatus,
} from "@/lib/db/schema";
import { KIND_PLURAL, STATUS_LABEL } from "@/lib/labels";

function href(worldSlug: string, kind?: EntryKind, status?: EntryStatus) {
  const q = new URLSearchParams();
  if (kind) q.set("kind", kind);
  if (status) q.set("status", status);
  const qs = q.toString();
  return `/w/${worldSlug}${qs ? `?${qs}` : ""}`;
}

export function KindFilter({
  worldSlug,
  kind,
  status,
}: {
  worldSlug: string;
  kind?: EntryKind;
  status?: EntryStatus;
}) {
  return (
    <nav aria-label="Filter entries">
      <div className="chips">
        <Link className="chip" aria-current={!kind} href={href(worldSlug, undefined, status)}>
          All kinds
        </Link>
        {ENTRY_KINDS.map((k) => (
          <Link key={k} className="chip" aria-current={kind === k} href={href(worldSlug, k, status)}>
            {KIND_PLURAL[k]}
          </Link>
        ))}
      </div>
      <div className="chips">
        <Link className="chip" aria-current={!status} href={href(worldSlug, kind)}>
          Any status
        </Link>
        {ENTRY_STATUSES.map((s) => (
          <Link key={s} className="chip" aria-current={status === s} href={href(worldSlug, kind, s)}>
            {STATUS_LABEL[s]}
          </Link>
        ))}
      </div>
    </nav>
  );
}
