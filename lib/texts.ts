import { and, desc, eq, ilike, or } from "drizzle-orm";
import type { Db } from "./db/client";
import {
  ENTRY_STATUSES,
  texts,
  type EntryStatus,
  type Fact,
  type LibraryText,
  type TextForm,
} from "./db/schema";
import { parseLinks } from "./links";

export async function createText(
  db: Db,
  worldId: string,
  input: { form: TextForm; title: string; author: string; dateLine: string; body: string; brief?: string },
): Promise<LibraryText> {
  // Always a draft: only the owner makes something canon.
  const [text] = await db.insert(texts).values({ worldId, ...input, status: "concept" }).returning();
  return text;
}

export async function listTexts(db: Db, worldId: string): Promise<LibraryText[]> {
  return db.select().from(texts).where(eq(texts.worldId, worldId)).orderBy(desc(texts.createdAt));
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function getText(db: Db, worldId: string, id: string): Promise<LibraryText | null> {
  if (!UUID.test(id)) return null;
  const [text] = await db
    .select()
    .from(texts)
    .where(and(eq(texts.id, id), eq(texts.worldId, worldId)))
    .limit(1);
  return text ?? null;
}

export async function textsMentioning(db: Db, worldId: string, slug: string): Promise<LibraryText[]> {
  return (await listTexts(db, worldId)).filter((t) => parseLinks(t.body).some((l) => l.slug === slug));
}

export async function setTextStatus(db: Db, id: string, status: EntryStatus): Promise<void> {
  await db.update(texts).set({ status }).where(eq(texts.id, id));
}

export async function setTextFacts(db: Db, id: string, facts: Fact[]): Promise<void> {
  await db.update(texts).set({ facts }).where(eq(texts.id, id));
}

export async function deleteText(db: Db, id: string): Promise<void> {
  await db.delete(texts).where(eq(texts.id, id));
}

export async function saveTextFromForm(
  db: Db,
  text: LibraryText,
  formData: FormData,
): Promise<{ error?: string }> {
  const read = (key: string) => String(formData.get(key) ?? "").trim();
  const title = read("title");
  const body = read("body").replace(/\r\n/g, "\n");
  const status = read("status");
  if (!title) return { error: "Title is required" };
  if (title.length > 160) return { error: "Title must be 160 characters or fewer" };
  if (!body) return { error: "The text is empty" };
  if (!(ENTRY_STATUSES as readonly string[]).includes(status)) return { error: "Choose a status" };
  await db
    .update(texts)
    .set({
      title,
      body,
      author: read("author").slice(0, 160),
      dateLine: read("dateLine").slice(0, 160),
      status: status as EntryStatus,
      // Facts belong to the words they were taken from.
      facts: body === text.body ? text.facts : null,
      updatedAt: new Date(),
    })
    .where(eq(texts.id, text.id));
  return {};
}

export async function searchTexts(db: Db, worldId: string, q: string): Promise<LibraryText[]> {
  const term = q.trim();
  if (!term) return [];
  const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  return db
    .select()
    .from(texts)
    .where(
      and(
        eq(texts.worldId, worldId),
        or(ilike(texts.title, pattern), ilike(texts.body, pattern), ilike(texts.author, pattern)),
      ),
    )
    .orderBy(desc(texts.createdAt));
}
