import { beforeEach, expect, test } from "vitest";
import { createTestDb } from "./helpers/db";
import type { Db } from "@/lib/db/client";
import { createEntry, getEntryById, updateEntry } from "@/lib/entries";
import { answerQuestion, addQuestions, dismissQuestion, listQuestions } from "@/lib/questions";
import { createText, getText, saveTextFromForm, setTextFacts, textsMentioning } from "@/lib/texts";
import { createWorld } from "@/lib/worlds";

const form = (data: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
};
let db: Db;
let w: string;
beforeEach(async () => {
  db = await createTestDb();
  w = (await createWorld(db, { name: "Aeloria", loreLanguage: "en" })).id;
});
const letter = (body: string) =>
  createText(db, w, { form: "letter", title: "A letter", author: "Oswin", dateLine: "342 NV", body });

test("a new text is a draft", async () => {
  expect((await letter("Hello")).status).toBe("concept");
});

test("renaming an entry keeps links in Library texts working", async () => {
  const e = await createEntry(db, w, { kind: "place", title: "Elvenhof" });
  const t = await letter("I saw [[Elvenhof|the city]] burn.");
  expect((await textsMentioning(db, w, "elvenhof")).length).toBe(1);
  await updateEntry(db, e.id, { title: "Elfhaven" });
  expect((await getText(db, w, t.id))!.body).toBe("I saw [[Elfhaven|the city]] burn.");
});

test("editing the words drops the facts taken from them, editing the title does not", async () => {
  const t = await letter("Hello");
  await setTextFacts(db, t.id, [{ title: "X", kind: "place", body: "y" }]);
  const save = async (data: Record<string, string>) =>
    saveTextFromForm(db, (await getText(db, w, t.id))!, form({ author: "", dateLine: "", status: "canon", ...data }));
  expect(await save({ title: "New", body: "Hello" })).toEqual({});
  expect(await getText(db, w, t.id)).toMatchObject({ title: "New", status: "canon", facts: [{ title: "X" }] });
  await save({ title: "New", body: "Goodbye" });
  expect((await getText(db, w, t.id))!.facts).toBeNull();
  expect(await save({ title: "New", body: " " })).toEqual({ error: "The text is empty" });
});

test("a malformed text id is simply not found", async () => {
  expect(await getText(db, w, "nope")).toBeNull();
});

test("an answer becomes a new draft", async () => {
  await addQuestions(db, w, [{ question: "What do they eat?", why: "gap" }]);
  const [q] = await listQuestions(db, w, "open");
  expect(await answerQuestion(db, w, q.id, form({ answer: " " }))).toEqual({ error: "Write an answer first" });
  const res = await answerQuestion(db, w, q.id, form({ answer: "Eels.", target: "new", title: "Food", kind: "concept" }));
  expect("entry" in res && res.entry).toMatchObject({ title: "Food", body: "Eels.", status: "concept" });
  expect(await listQuestions(db, w, "open")).toEqual([]);
  expect(await answerQuestion(db, w, q.id, form({ answer: "Again", target: "new", title: "F", kind: "concept" }))).toHaveProperty("error");
});

test("an answer can be added to an entry, keeping what was there", async () => {
  const e = await createEntry(db, w, { kind: "place", title: "Elvenhof", body: "A city.\n", status: "canon" });
  await addQuestions(db, w, [{ question: "Q", why: "" }], e.id);
  const [q] = await listQuestions(db, w);
  await answerQuestion(db, w, q.id, form({ answer: "It floods.", target: e.id }));
  expect(await getEntryById(db, e.id)).toMatchObject({ body: "A city.\n\nIt floods.", status: "canon" });
});

test("a dismissed question leaves the open list", async () => {
  await addQuestions(db, w, [{ question: "Q", why: "" }]);
  const [q] = await listQuestions(db, w);
  await dismissQuestion(db, w, q.id);
  expect(await listQuestions(db, w, "open")).toEqual([]);
});
