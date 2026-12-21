import { expect, test } from "vitest";
import { createTestDb } from "./helpers/db";
import { createWorld, getWorldBySlug, listWorlds } from "@/lib/worlds";

test("worlds with the same name get distinct slugs", async () => {
  const db = await createTestDb();
  const a = await createWorld(db, { name: "Aeloria", loreLanguage: "en" });
  const b = await createWorld(db, { name: "Aeloria", loreLanguage: "nl" });
  expect(a.slug).toBe("aeloria");
  expect(b.slug).toBe("aeloria-2");
  expect(b.loreLanguage).toBe("nl");
  expect((await listWorlds(db)).length).toBe(2);
  expect((await getWorldBySlug(db, "aeloria-2"))?.id).toBe(b.id);
  expect(await getWorldBySlug(db, "nope")).toBeNull();
});
