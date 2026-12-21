import { beforeEach, expect, test } from "vitest";
import { createTestDb } from "./helpers/db";
import type { Db } from "@/lib/db/client";
import { createWorld } from "@/lib/worlds";
import { createEntry, getBacklinks, getEntryById } from "@/lib/entries";
import { saveEntryFromForm } from "@/lib/actions/entries";

const form = (data: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
};

let db: Db;
let w: string;
let other: string;
beforeEach(async () => {
  db = await createTestDb();
  w = (await createWorld(db, { name: "Aeloria", loreLanguage: "en" })).id;
  other = (await createWorld(db, { name: "Other", loreLanguage: "en" })).id;
});

test("blank or too long title is rejected", async () => {
  expect(await saveEntryFromForm(db, w, null, form({ title: " ", kind: "place" }))).toEqual({
    error: "Title is required",
  });
  expect(
    await saveEntryFromForm(db, w, null, form({ title: "x".repeat(121), kind: "place" })),
  ).toEqual({ error: "Title must be 120 characters or fewer" });
});

test("unknown kind or status is rejected", async () => {
  expect(await saveEntryFromForm(db, w, null, form({ title: "A", kind: "dragon" }))).toEqual({
    error: "Choose a kind",
  });
  expect(
    await saveEntryFromForm(db, w, null, form({ title: "A", kind: "place", status: "holy" })),
  ).toEqual({ error: "Choose a status" });
});

test("a new entry is saved as a draft with its slug", async () => {
  const res = await saveEntryFromForm(
    db,
    w,
    null,
    form({ title: " Ëlvenhof ", kind: "place", body: "City of [[Varn]]" }),
  );
  expect("entry" in res && res.entry).toMatchObject({
    title: "Ëlvenhof",
    slug: "elvenhof",
    kind: "place",
    status: "concept",
    body: "City of [[Varn]]",
  });
});

test("renaming through the form keeps the other entry's link working", async () => {
  const varn = await createEntry(db, w, { kind: "character", title: "Varn" });
  const a = await createEntry(db, w, { kind: "place", title: "A", body: "[[Varn]]" });
  const res = await saveEntryFromForm(
    db,
    w,
    varn.id,
    form({ title: "Varn the Elder", kind: "character", status: "canon", body: "" }),
  );
  expect("entry" in res && res.entry).toMatchObject({ slug: "varn-the-elder", status: "canon" });
  expect((await getEntryById(db, a.id))?.body).toBe("[[Varn the Elder]]");
  expect((await getBacklinks(db, w, "varn-the-elder")).length).toBe(1);
});

test("an entry cannot be edited through another world", async () => {
  const varn = await createEntry(db, w, { kind: "character", title: "Varn" });
  expect(
    await saveEntryFromForm(db, other, varn.id, form({ title: "Hacked", kind: "character" })),
  ).toEqual({ error: "Entry not found" });
  expect((await getEntryById(db, varn.id))?.title).toBe("Varn");
});
