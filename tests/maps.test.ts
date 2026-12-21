import { beforeEach, expect, test } from "vitest";
import { createTestDb } from "./helpers/db";
import type { Db } from "@/lib/db/client";
import { createEntry, deleteEntry } from "@/lib/entries";
import { createMap, deleteMap, getMapImage, listMaps, listPins, placePin, removePin } from "@/lib/maps";
import { createWorld, deleteWorld, listWorlds } from "@/lib/worlds";

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 200, 7]);
let db: Db;
let w: string;
beforeEach(async () => {
  db = await createTestDb();
  w = (await createWorld(db, { name: "Aeloria", loreLanguage: "en" })).id;
});
const upload = async (name = "The realm") => {
  const res = await createMap(db, w, { name, image: jpeg, width: 100, height: 50 });
  if ("error" in res) throw new Error(res.error);
  return res.map;
};

test("a map image comes back byte for byte", async () => {
  const map = await upload();
  const row = await getMapImage(db, w, map.id);
  expect(row!.mime).toBe("image/jpeg");
  expect([...row!.image]).toEqual([...jpeg]);
  expect((await listMaps(db, w))[0]).not.toHaveProperty("image");
});

test("only real images of a sane size are accepted", async () => {
  const svg = new TextEncoder().encode("<svg onload=alert(1)>");
  expect(await createMap(db, w, { name: "x", image: svg, width: 1, height: 1 })).toEqual({
    error: "Use a JPEG, PNG or WebP image",
  });
  expect(await createMap(db, w, { name: " ", image: jpeg, width: 1, height: 1 })).toHaveProperty("error");
  expect(await createMap(db, w, { name: "x", image: jpeg, width: 0, height: 1 })).toHaveProperty("error");
});

test("placing an entry twice moves its pin", async () => {
  const map = await upload();
  const e = await createEntry(db, w, { kind: "place", title: "Elvenhof" });
  await placePin(db, w, { mapId: map.id, entryId: e.id, x: 0.25, y: 0.5 });
  await placePin(db, w, { mapId: map.id, entryId: e.id, x: 0.75, y: 0.5 });
  const pins = await listPins(db, w);
  expect(pins.map((p) => p.x)).toEqual([0.75]);
  expect(await placePin(db, w, { mapId: map.id, entryId: e.id, x: 1.2, y: 0 })).toHaveProperty("error");
  expect(await placePin(db, w, { mapId: map.id, entryId: e.id, x: NaN, y: 0 })).toHaveProperty("error");
  await deleteEntry(db, e.id);
  expect(await listPins(db, w)).toEqual([]);
});

test("another world cannot reach a map or its pins", async () => {
  const other = (await createWorld(db, { name: "Other", loreLanguage: "en" })).id;
  const map = await upload();
  const mine = await createEntry(db, w, { kind: "place", title: "A" });
  const theirs = await createEntry(db, other, { kind: "place", title: "B" });
  expect(await placePin(db, w, { mapId: map.id, entryId: theirs.id, x: 0, y: 0 })).toHaveProperty("error");
  const placed = await placePin(db, w, { mapId: map.id, entryId: mine.id, x: 0, y: 0 });
  expect(await getMapImage(db, other, map.id)).toBeNull();
  await deleteMap(db, other, map.id);
  if ("pin" in placed) await removePin(db, other, placed.pin.id);
  expect((await listPins(db, w)).length).toBe(1);
});

test("deleting a world takes everything in it along", async () => {
  await upload();
  await deleteWorld(db, w);
  expect(await listWorlds(db)).toEqual([]);
  expect(await listMaps(db, w)).toEqual([]);
});
