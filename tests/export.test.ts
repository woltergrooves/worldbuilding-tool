import { expect, test } from "vitest";
import JSZip from "jszip";
import { createTestDb } from "./helpers/db";
import { createWorld } from "@/lib/worlds";
import { createEntry, listEntries } from "@/lib/entries";
import { createEra } from "@/lib/eras";
import { createMap, listMaps } from "@/lib/maps";
import { createText, listTexts } from "@/lib/texts";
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

test("export carries the calendar, the Library and the maps", async () => {
  const db = await createTestDb();
  const world = await createWorld(db, { name: "Aeloria", loreLanguage: "en" });
  const era = await createEra(db, world.id, { name: "After Varn", abbreviation: "AV", countsDown: false });
  await createEntry(db, world.id, { kind: "event", title: "Siege", eraId: era.id, year: 342 });
  const input = { form: "letter", title: "A letter", author: "Oswin", dateLine: "342 AV", body: "Hi" } as const;
  await createText(db, world.id, input);
  await createText(db, world.id, input); // same title twice must not overwrite
  const image = new Uint8Array([0xff, 0xd8, 0xff, 1]);
  await createMap(db, world.id, { name: "Realm", image, width: 1, height: 1 });
  const zip = await JSZip.loadAsync(
    await buildExportZip(world, await listEntries(db, world.id), {
      eras: [era],
      texts: await listTexts(db, world.id),
      maps: [{ info: (await listMaps(db, world.id))[0], image }],
    }),
  );
  expect(await zip.file("entries/event/siege.md")!.async("string")).toContain('date: "342 AV"');
  expect(zip.file("library/a-letter.md")).not.toBeNull();
  expect(zip.file("library/a-letter-2.md")).not.toBeNull();
  expect([...(await zip.file("maps/realm.jpeg")!.async("uint8array"))]).toEqual([...image]);
});
