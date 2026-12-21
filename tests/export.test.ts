import { expect, test } from "vitest";
import JSZip from "jszip";
import { createTestDb } from "./helpers/db";
import { createWorld } from "@/lib/worlds";
import { createEntry, listEntries } from "@/lib/entries";
import { buildExportZip, exportFilename } from "@/lib/export";

test("export holds world.json and one markdown file per entry", async () => {
  const db = await createTestDb();
  const world = await createWorld(db, { name: "Aeloria", loreLanguage: "en" });
  await createEntry(db, world.id, { kind: "place", title: "Ëlvenhof", body: "City of [[Varn]].\n" });
  await createEntry(db, world.id, { kind: "event", title: "Year 342: The Fall", status: "canon" });

  const zip = await JSZip.loadAsync(await buildExportZip(world, await listEntries(db, world.id)));

  const data = JSON.parse(await zip.file("world.json")!.async("string"));
  expect(data.world.slug).toBe("aeloria");
  expect(data.entries.length).toBe(2);
  expect(typeof data.exportedAt).toBe("string");

  const md = await zip.file("entries/place/elvenhof.md")!.async("string");
  expect(md.startsWith("---\n")).toBe(true);
  expect(md).toContain("\nstatus: concept\n");
  expect(md).toContain("\nkind: place\n");
  expect(md.endsWith("---\n\nCity of [[Varn]].\n")).toBe(true);

  const fall = await zip.file("entries/event/year-342-the-fall.md")!.async("string");
  expect(fall).toContain('\ntitle: "Year 342: The Fall"\n');
});

test("export filename carries slug and date", () => {
  expect(exportFilename("aeloria", new Date("2026-12-21T10:00:00Z"))).toBe("aeloria-2026-12-21.zip");
});
