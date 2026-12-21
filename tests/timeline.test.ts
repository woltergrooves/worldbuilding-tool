import { beforeEach, expect, test } from "vitest";
import { createTestDb } from "./helpers/db";
import type { Db } from "@/lib/db/client";
import type { Era } from "@/lib/db/schema";
import { saveEntryFromForm } from "@/lib/actions/entries";
import { buildTimeline, formatDate } from "@/lib/dates";
import { createEntry, getEntryById, listEntries, relatedSlugs, updateEntry } from "@/lib/entries";
import { createEra, deleteEra, listEras, moveEra } from "@/lib/eras";
import { createWorld } from "@/lib/worlds";

const form = (data: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
};

let db: Db;
let w: string;
let before: Era;
let after: Era;
beforeEach(async () => {
  db = await createTestDb();
  w = (await createWorld(db, { name: "Aeloria", loreLanguage: "nl" })).id;
  before = await createEra(db, w, { name: "Voor Varn", abbreviation: "VV", countsDown: true });
  after = await createEra(db, w, { name: "Na Varn", abbreviation: "NV", countsDown: false });
});

test("the timeline follows eras, and counts down where an era does", async () => {
  const add = (title: string, era: Era, year: number) =>
    createEntry(db, w, { kind: "event", title, eraId: era.id, year });
  await add("Siege", after, 342);
  await add("Flood", before, 12);
  await add("Founding", before, 900);
  await add("Crowning", after, 1);
  await createEntry(db, w, { kind: "place", title: "Undated" });
  const line = buildTimeline(await listEntries(db, w), await listEras(db, w));
  expect(line.map((g) => [g.era.abbreviation, g.items.map((i) => i.title)])).toEqual([
    ["VV", ["Founding", "Flood"]],
    ["NV", ["Crowning", "Siege"]],
  ]);
});

test("dates read naturally", () => {
  const eras = [before, after];
  const d = (eraId: string, year: number, endEraId: string | null = null, endYear: number | null = null) =>
    formatDate({ eraId, year, endEraId, endYear }, eras);
  expect(d(after.id, 342)).toBe("342 NV");
  expect(d(after.id, 300, after.id, 342)).toBe("300–342 NV");
  expect(d(before.id, 12, after.id, 40)).toBe("12 VV – 40 NV");
  expect(formatDate({ eraId: null, year: null, endEraId: null, endYear: null }, eras)).toBeNull();
});

test("the entry form saves a period and refuses one that ends before it starts", async () => {
  const base = { title: "King Varn", kind: "character", body: "" };
  const saved = await saveEntryFromForm(
    db, w, null,
    form({ ...base, eraId: before.id, year: "12", endEraId: after.id, endYear: "40" }),
  );
  expect("entry" in saved && formatDate(saved.entry, [before, after])).toBe("12 VV – 40 NV");
  // Counting down: 5 VV is later than 12 VV, 20 VV is earlier.
  expect(
    await saveEntryFromForm(db, w, null, form({ ...base, eraId: before.id, year: "12", endEraId: before.id, endYear: "20" })),
  ).toEqual({ error: "The end year comes before the start year" });
  expect(await saveEntryFromForm(db, w, null, form({ ...base, eraId: "", year: "12" }))).toEqual({
    error: "Choose an era for the year",
  });
  expect(await saveEntryFromForm(db, w, null, form({ ...base, eraId: after.id, year: "soon" }))).toEqual({
    error: "A year is a whole number, like 342",
  });
});

test("an era of another world is refused", async () => {
  const other = await createWorld(db, { name: "Other", loreLanguage: "en" });
  const foreign = await createEra(db, other.id, { name: "X", abbreviation: "X", countsDown: false });
  const res = await saveEntryFromForm(db, w, null, form({ title: "A", kind: "place", eraId: foreign.id, year: "1" }));
  expect(res).toEqual({ error: "Choose an era for the year" });
});

test("a date survives edits that do not touch it, and clears when emptied", async () => {
  const e = await createEntry(db, w, { kind: "event", title: "Siege", eraId: after.id, year: 342 });
  await updateEntry(db, e.id, { body: "New text" });
  expect((await getEntryById(db, e.id))!.year).toBe(342);
  await saveEntryFromForm(db, w, e.id, form({ title: "Siege", kind: "event", eraId: after.id, year: "" }));
  expect(await getEntryById(db, e.id)).toMatchObject({ year: null, eraId: null });
});

test("eras can be reordered, and cannot be deleted while in use", async () => {
  await moveEra(db, w, after.id, -1);
  expect((await listEras(db, w)).map((e) => e.abbreviation)).toEqual(["NV", "VV"]);
  await moveEra(db, w, after.id, -1); // already first
  expect((await listEras(db, w)).map((e) => e.abbreviation)).toEqual(["NV", "VV"]);
  await createEntry(db, w, { kind: "event", title: "Siege", eraId: after.id, year: 342 });
  expect((await deleteEra(db, w, after.id)).error).toMatch(/1 entry is dated/);
  expect(await deleteEra(db, w, before.id)).toEqual({});
  expect((await listEras(db, w)).length).toBe(1);
});

test("related slugs cover links in both directions", async () => {
  await createEntry(db, w, { kind: "place", title: "Elvenhof", body: "Ruled by [[Order]]" });
  await createEntry(db, w, { kind: "event", title: "Siege", body: "Of [[Elvenhof]]" });
  await createEntry(db, w, { kind: "event", title: "Feast" });
  expect(await relatedSlugs(db, w, "elvenhof")).toEqual(new Set(["elvenhof", "order", "siege"]));
});
