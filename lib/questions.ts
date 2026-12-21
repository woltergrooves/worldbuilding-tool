import { and, desc, eq } from "drizzle-orm";
import type { Db } from "./db/client";
import {
  ENTRY_KINDS,
  questions,
  type Entry,
  type EntryKind,
  type Question,
  type QuestionStatus,
} from "./db/schema";
import { createEntry, getEntryById, updateEntry } from "./entries";

export async function addQuestions(
  db: Db,
  worldId: string,
  items: { question: string; why: string }[],
  entryId: string | null = null,
): Promise<void> {
  if (items.length === 0) return;
  await db.insert(questions).values(items.map((q) => ({ worldId, entryId, ...q })));
}

export async function listQuestions(
  db: Db,
  worldId: string,
  status?: QuestionStatus,
): Promise<Question[]> {
  return db
    .select()
    .from(questions)
    .where(and(eq(questions.worldId, worldId), status ? eq(questions.status, status) : undefined))
    .orderBy(desc(questions.createdAt));
}

export async function dismissQuestion(db: Db, worldId: string, id: string): Promise<void> {
  await db
    .update(questions)
    .set({ status: "dismissed" })
    .where(and(eq(questions.id, id), eq(questions.worldId, worldId)));
}

/** The answer becomes a new draft, or is added to the end of an existing entry. */
export async function answerQuestion(
  db: Db,
  worldId: string,
  id: string,
  formData: FormData,
): Promise<{ error: string } | { entry: Entry }> {
  const read = (key: string) => String(formData.get(key) ?? "").trim();
  const answer = read("answer").replace(/\r\n/g, "\n");
  if (!answer) return { error: "Write an answer first" };
  const [question] = await db
    .select()
    .from(questions)
    .where(and(eq(questions.id, id), eq(questions.worldId, worldId)));
  if (!question) return { error: "This question no longer exists" };
  if (question.status !== "open") return { error: "This question is already answered" };

  let entry: Entry;
  const target = read("target");
  if (target && target !== "new") {
    const current = await getEntryById(db, target);
    if (!current || current.worldId !== worldId) return { error: "Entry not found" };
    entry = await updateEntry(db, current.id, {
      body: current.body.trim() ? `${current.body.trimEnd()}\n\n${answer}` : answer,
    });
  } else {
    const title = read("title");
    const kind = read("kind");
    if (!title) return { error: "Give the new entry a title" };
    if (title.length > 120) return { error: "Title must be 120 characters or fewer" };
    if (!(ENTRY_KINDS as readonly string[]).includes(kind)) return { error: "Choose a kind" };
    entry = await createEntry(db, worldId, { title, kind: kind as EntryKind, body: answer });
  }
  await db
    .update(questions)
    .set({ status: "answered", answerEntryId: entry.id })
    .where(eq(questions.id, id));
  return { entry };
}
