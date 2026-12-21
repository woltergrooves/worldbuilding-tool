import { expect, test } from "vitest";
import { createTestDb } from "./helpers/db";
import { createWorldFromForm } from "@/lib/actions/worlds";
import { listWorlds } from "@/lib/worlds";

const form = (data: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
};

test("blank name is rejected", async () => {
  const db = await createTestDb();
  expect(await createWorldFromForm(db, form({ name: "   " }))).toEqual({ error: "Name is required" });
  expect(await listWorlds(db)).toEqual([]);
});

test("a name over 80 characters is rejected", async () => {
  const db = await createTestDb();
  const res = await createWorldFromForm(db, form({ name: "x".repeat(81) }));
  expect(res).toEqual({ error: "Name must be 80 characters or fewer" });
});

test("a valid world is created, trimmed, language defaults to en", async () => {
  const db = await createTestDb();
  const res = await createWorldFromForm(db, form({ name: "  Aeloria ", loreLanguage: "klingon" }));
  expect("world" in res && res.world).toMatchObject({ name: "Aeloria", slug: "aeloria", loreLanguage: "en" });
  const nl = await createWorldFromForm(db, form({ name: "Lage Landen", loreLanguage: "nl" }));
  expect("world" in nl && nl.world.loreLanguage).toBe("nl");
});
