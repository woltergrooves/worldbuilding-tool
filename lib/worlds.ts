import { asc, eq } from "drizzle-orm";
import type { Db } from "./db/client";
import { worlds, type LoreLanguage, type World } from "./db/schema";
import { slugify, uniqueSlug } from "./slug";

export async function createWorld(
  db: Db,
  input: { name: string; loreLanguage: LoreLanguage },
): Promise<World> {
  const taken = new Set((await db.select({ slug: worlds.slug }).from(worlds)).map((r) => r.slug));
  const slug = uniqueSlug(slugify(input.name), taken);
  const [world] = await db
    .insert(worlds)
    .values({ name: input.name, slug, loreLanguage: input.loreLanguage })
    .returning();
  return world;
}

export async function listWorlds(db: Db): Promise<World[]> {
  return db.select().from(worlds).orderBy(asc(worlds.name), asc(worlds.createdAt));
}

export async function getWorldBySlug(db: Db, slug: string): Promise<World | null> {
  const [world] = await db.select().from(worlds).where(eq(worlds.slug, slug)).limit(1);
  return world ?? null;
}

/** Rename a world or change its lore language. The address (slug) stays the same. */
export async function updateWorld(
  db: Db,
  id: string,
  patch: { name: string; loreLanguage: LoreLanguage },
): Promise<void> {
  await db.update(worlds).set(patch).where(eq(worlds.id, id));
}

export async function deleteWorld(db: Db, id: string): Promise<void> {
  await db.delete(worlds).where(eq(worlds.id, id));
}
