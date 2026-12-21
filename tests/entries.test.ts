import { beforeEach, expect, test } from "vitest";
import { createTestDb } from "./helpers/db";
import type { Db } from "@/lib/db/client";
import { createWorld } from "@/lib/worlds";
import {
  createEntry,
  deleteEntry,
  getBacklinks,
  getEntryById,
  getEntryBySlug,
  listEntries,
  resolveSlugs,
  searchEntries,
  updateEntry,
} from "@/lib/entries";

let db: Db;
let w: string;
let other: string;

beforeEach(async () => {
  db = await createTestDb();
  w = (await createWorld(db, { name: "Aeloria", loreLanguage: "en" })).id;
  other = (await createWorld(db, { name: "Other", loreLanguage: "en" })).id;
});

test("createEntry defaults and slug uniqueness per world", async () => {
  const a = await createEntry(db, w, { kind: "character", title: "Varn" });
  const b = await createEntry(db, w, { kind: "character", title: "Varn" });
  const c = await createEntry(db, other, { kind: "character", title: "Varn" });
  expect(a.status).toBe("concept");
  expect(a.body).toBe("");
  expect([a.slug, b.slug, c.slug]).toEqual(["varn", "varn-2", "varn"]);
});

test("backlinks follow the body", async () => {
  await createEntry(db, w, { kind: "character", title: "Varn" });
  const a = await createEntry(db, w, { kind: "place", title: "A", body: "Home of [[Varn]]" });
  expect((await getBacklinks(db, w, "varn")).map((e) => e.id)).toEqual([a.id]);
  await updateEntry(db, a.id, { body: "nothing" });
  expect(await getBacklinks(db, w, "varn")).toEqual([]);
});

test("a link with different case or accents is a backlink", async () => {
  await createEntry(db, w, { kind: "place", title: "Ëlvenhof" });
  const a = await createEntry(db, w, { kind: "place", title: "A", body: "see [[elvenhof]]" });
  expect((await getBacklinks(db, w, "elvenhof")).map((e) => e.id)).toEqual([a.id]);
});

test("renaming rewrites links in the same world only", async () => {
  const varn = await createEntry(db, w, { kind: "character", title: "Varn" });
  const a = await createEntry(db, w, { kind: "place", title: "A", body: "[[Varn]] and [[varn|him]]" });
  const far = await createEntry(db, other, { kind: "place", title: "Far", body: "[[Varn]]" });

  const renamed = await updateEntry(db, varn.id, { title: "Varn the Elder" });
  expect(renamed.slug).toBe("varn-the-elder");
  expect((await getEntryById(db, a.id))?.body).toBe("[[Varn the Elder]] and [[Varn the Elder|him]]");
  expect((await getBacklinks(db, w, "varn-the-elder")).map((e) => e.id)).toEqual([a.id]);
  expect((await getEntryById(db, far.id))?.body).toBe("[[Varn]]");
  expect(await getEntryBySlug(db, w, "varn")).toBeNull();
});

test("renaming onto a taken title keeps links pointing at the renamed entry", async () => {
  await createEntry(db, w, { kind: "character", title: "Varn" });
  const old = await createEntry(db, w, { kind: "character", title: "Old King" });
  const a = await createEntry(db, w, { kind: "place", title: "A", body: "[[Old King]]" });
  const renamed = await updateEntry(db, old.id, { title: "Varn" });
  expect(renamed.slug).toBe("varn-2");
  expect((await getBacklinks(db, w, "varn-2")).map((e) => e.id)).toEqual([a.id]);
  expect(await getBacklinks(db, w, "varn")).toEqual([]);
});

test("changing only case of a title keeps the slug", async () => {
  const varn = await createEntry(db, w, { kind: "character", title: "varn" });
  const r = await updateEntry(db, varn.id, { title: "Varn" });
  expect(r.slug).toBe("varn");
  expect(r.title).toBe("Varn");
});

test("deleteEntry removes the entry and its outgoing links", async () => {
  const varn = await createEntry(db, w, { kind: "character", title: "Varn", body: "[[A]]" });
  const a = await createEntry(db, w, { kind: "place", title: "A", body: "[[Varn]]" });
  await deleteEntry(db, varn.id);
  expect((await getEntryById(db, a.id))?.body).toBe("[[Varn]]");
  expect((await resolveSlugs(db, w, ["varn", "a"])).has("varn")).toBe(false);
  expect(await getBacklinks(db, w, "a")).toEqual([]);
});

test("listEntries filters and sorts by title", async () => {
  await createEntry(db, w, { kind: "place", title: "Zed" });
  await createEntry(db, w, { kind: "place", title: "Alpha", status: "canon" });
  await createEntry(db, w, { kind: "character", title: "Mid", status: "canon" });
  expect((await listEntries(db, w)).map((e) => e.title)).toEqual(["Alpha", "Mid", "Zed"]);
  expect((await listEntries(db, w, { status: "canon" })).map((e) => e.title)).toEqual(["Alpha", "Mid"]);
  expect((await listEntries(db, w, { kind: "place" })).map((e) => e.title)).toEqual(["Alpha", "Zed"]);
});

test("search is case-insensitive, title matches first, scoped to the world", async () => {
  await createEntry(db, w, { kind: "place", title: "Aaa", body: "a dragon lives here" });
  await createEntry(db, w, { kind: "event", title: "Dragon Age" });
  await createEntry(db, other, { kind: "event", title: "Dragon Elsewhere" });
  await createEntry(db, w, { kind: "event", title: "100% true" });
  expect((await searchEntries(db, w, "DRAGON")).map((e) => e.title)).toEqual(["Dragon Age", "Aaa"]);
  expect(await searchEntries(db, w, "  ")).toEqual([]);
  expect((await searchEntries(db, w, "%")).map((e) => e.title)).toEqual(["100% true"]);
});
