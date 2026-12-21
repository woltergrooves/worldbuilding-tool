import type { EntryStatus } from "@/lib/db/schema";
import { STATUS_LABEL } from "@/lib/labels";

export function StatusBadge({ status }: { status: EntryStatus }) {
  return <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>;
}
