import { and, asc, eq } from "drizzle-orm";
import type { Db } from "./db/client";
import { entries, mapPins, maps, type MapInfo, type MapPin } from "./db/schema";

export const MAX_MAP_BYTES = 4_000_000; // Vercel takes request bodies up to 4.5 MB

const info = {
  id: maps.id,
  worldId: maps.worldId,
  name: maps.name,
  mime: maps.mime,
  width: maps.width,
  height: maps.height,
  createdAt: maps.createdAt,
};

/** The real image type, from the first bytes; null when it is not an image we show. */
export function sniffImage(b: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const ascii = (from: number) => String.fromCharCode(...b.slice(from, from + 4));
  if (ascii(0) === "RIFF" && ascii(8) === "WEBP") return "image/webp";
  return null;
}

export async function createMap(
  db: Db,
  worldId: string,
  input: { name: string; image: Uint8Array; width: number; height: number },
): Promise<{ error: string } | { map: MapInfo }> {
  const name = input.name.trim().slice(0, 80);
  if (!name) return { error: "Name the map" };
  if (input.image.length > MAX_MAP_BYTES) return { error: "The image is too large (4 MB at most)" };
  const mime = sniffImage(input.image);
  if (!mime) return { error: "Use a JPEG, PNG or WebP image" };
  const size = (n: number) => Number.isInteger(n) && n > 0 && n <= 20000;
  if (!size(input.width) || !size(input.height)) return { error: "The image has no usable size" };
  const [map] = await db
    .insert(maps)
    .values({ worldId, name, mime, width: input.width, height: input.height, image: input.image })
    .returning(info);
  return { map };
}

export async function listMaps(db: Db, worldId: string): Promise<MapInfo[]> {
  return db.select(info).from(maps).where(eq(maps.worldId, worldId)).orderBy(asc(maps.createdAt));
}

export async function getMapImage(db: Db, worldId: string, id: string) {
  const [row] = await db
    .select({ image: maps.image, mime: maps.mime })
    .from(maps)
    .where(and(eq(maps.id, id), eq(maps.worldId, worldId)))
    .limit(1);
  return row ?? null;
}

export async function deleteMap(db: Db, worldId: string, id: string): Promise<void> {
  await db.delete(maps).where(and(eq(maps.id, id), eq(maps.worldId, worldId)));
}

export async function listPins(db: Db, worldId: string): Promise<MapPin[]> {
  return db
    .select({ id: mapPins.id, mapId: mapPins.mapId, entryId: mapPins.entryId, x: mapPins.x, y: mapPins.y })
    .from(mapPins)
    .innerJoin(maps, eq(mapPins.mapId, maps.id))
    .where(eq(maps.worldId, worldId));
}

/** Put an entry on a map. An entry has one pin per map, so a second time moves it. */
export async function placePin(
  db: Db,
  worldId: string,
  input: { mapId: string; entryId: string; x: number; y: number },
): Promise<{ error: string } | { pin: MapPin }> {
  const { mapId, entryId, x, y } = input;
  if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return { error: "That spot is off the map" };
  const [map] = await db
    .select({ id: maps.id })
    .from(maps)
    .where(and(eq(maps.id, mapId), eq(maps.worldId, worldId)));
  const [entry] = await db
    .select({ id: entries.id })
    .from(entries)
    .where(and(eq(entries.id, entryId), eq(entries.worldId, worldId)));
  if (!map || !entry) return { error: "That map or entry no longer exists" };
  const [pin] = await db
    .insert(mapPins)
    .values({ mapId, entryId, x, y })
    .onConflictDoUpdate({ target: [mapPins.mapId, mapPins.entryId], set: { x, y } })
    .returning();
  return { pin };
}

export async function removePin(db: Db, worldId: string, pinId: string): Promise<void> {
  const pins = await listPins(db, worldId);
  if (pins.some((p) => p.id === pinId)) await db.delete(mapPins).where(eq(mapPins.id, pinId));
}
