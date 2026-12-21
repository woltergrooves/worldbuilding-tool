import type { Db } from "../db/client";
import {
  ENTRY_KINDS,
  ENTRY_STATUSES,
  type Entry,
  type EntryKind,
  type EntryStatus,
} from "../db/schema";
import { createEntry, getEntryById, updateEntry } from "../entries";

export async function saveEntryFromForm(
  db: Db,
  worldId: string,
  entryId: string | null,
  formData: FormData,
): Promise<{ error: string } | { entry: Entry }> {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Title is required" };
  if (title.length > 120) return { error: "Title must be 120 characters or fewer" };

  const kind = String(formData.get("kind") ?? "");
  if (!(ENTRY_KINDS as readonly string[]).includes(kind)) return { error: "Choose a kind" };

  const status = String(formData.get("status") ?? "concept");
  if (!(ENTRY_STATUSES as readonly string[]).includes(status)) return { error: "Choose a status" };

  const input = {
    title,
    kind: kind as EntryKind,
    status: status as EntryStatus,
    body: String(formData.get("body") ?? "").replace(/\r\n/g, "\n"),
  };

  if (entryId === null) return { entry: await createEntry(db, worldId, input) };

  const current = await getEntryById(db, entryId);
  if (!current || current.worldId !== worldId) return { error: "Entry not found" };
  return { entry: await updateEntry(db, entryId, input) };
}
