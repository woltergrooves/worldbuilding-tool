import { and, asc, eq, or } from "drizzle-orm";
import type { Db } from "./db/client";
import { entries, eras, type Era } from "./db/schema";

export async function listEras(db: Db, worldId: string): Promise<Era[]> {
  return db.select().from(eras).where(eq(eras.worldId, worldId)).orderBy(asc(eras.position));
}

export type EraInput = { name: string; abbreviation: string; countsDown: boolean };

export function readEraForm(formData: FormData): { error: string } | EraInput {
  const name = String(formData.get("name") ?? "").trim();
  const abbreviation = String(formData.get("abbreviation") ?? "").trim();
  if (!name) return { error: "Name the era" };
  if (name.length > 80) return { error: "Name must be 80 characters or fewer" };
  if (!abbreviation) return { error: "Give the era a short form, like NV" };
  if (abbreviation.length > 12) return { error: "The short form must be 12 characters or fewer" };
  return { name, abbreviation, countsDown: formData.get("countsDown") === "on" };
}

export async function createEra(db: Db, worldId: string, input: EraInput): Promise<Era> {
  const existing = await listEras(db, worldId);
  const position = existing.length ? existing[existing.length - 1].position + 1 : 0;
  const [era] = await db.insert(eras).values({ worldId, position, ...input }).returning();
  return era;
}

export async function updateEra(db: Db, worldId: string, id: string, input: EraInput) {
  await db.update(eras).set(input).where(and(eq(eras.id, id), eq(eras.worldId, worldId)));
}

/** Swap an era with its neighbour: -1 is earlier, 1 is later. */
export async function moveEra(db: Db, worldId: string, id: string, by: -1 | 1): Promise<void> {
  await db.transaction(async (tx) => {
    const list = await listEras(tx as unknown as Db, worldId);
    const at = list.findIndex((e) => e.id === id);
    const other = list[at + by];
    if (at < 0 || !other) return;
    await tx.update(eras).set({ position: other.position }).where(eq(eras.id, id));
    await tx.update(eras).set({ position: list[at].position }).where(eq(eras.id, other.id));
  });
}

/** Refuses while entries are dated in this era, so no dates get lost. */
export async function deleteEra(db: Db, worldId: string, id: string): Promise<{ error?: string }> {
  const used = await db
    .select({ id: entries.id })
    .from(entries)
    .where(and(eq(entries.worldId, worldId), or(eq(entries.eraId, id), eq(entries.endEraId, id))));
  if (used.length > 0) {
    const n = used.length === 1 ? "1 entry is" : `${used.length} entries are`;
    return { error: `${n} dated in this era. Change those dates first.` };
  }
  await db.delete(eras).where(and(eq(eras.id, id), eq(eras.worldId, worldId)));
  return {};
}
