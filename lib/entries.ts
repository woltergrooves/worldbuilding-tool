import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import type { Db } from "./db/client";
import {
  entries,
  entryLinks,
  texts,
  type Entry,
  type EntryKind,
  type EntryStatus,
} from "./db/schema";
import type { Dated } from "./dates";
import { parseLinks, rewriteLinks } from "./links";
import { slugify, uniqueSlug } from "./slug";

type Executor = Pick<Db, "select" | "insert" | "update" | "delete">;

export type EntryInput = {
  kind: EntryKind;
  title: string;
  body?: string;
  status?: EntryStatus;
} & Partial<Dated>;

export type EntryPatch = Partial<
  {
    kind: EntryKind;
    title: string;
    body: string;
    status: EntryStatus;
  } & Dated
>;

async function takenSlugs(ex: Executor, worldId: string, exceptId?: string): Promise<Set<string>> {
  const rows = await ex
    .select({ id: entries.id, slug: entries.slug })
    .from(entries)
    .where(eq(entries.worldId, worldId));
  return new Set(rows.filter((r) => r.id !== exceptId).map((r) => r.slug));
}

async function syncLinks(ex: Executor, entry: Pick<Entry, "id" | "worldId" | "body">) {
  await ex.delete(entryLinks).where(eq(entryLinks.fromId, entry.id));
  const links = parseLinks(entry.body);
  if (links.length === 0) return;
  await ex
    .insert(entryLinks)
    .values(links.map((l) => ({ fromId: entry.id, toSlug: l.slug, worldId: entry.worldId })));
}

export async function createEntry(db: Db, worldId: string, input: EntryInput): Promise<Entry> {
  return db.transaction(async (tx) => {
    const slug = uniqueSlug(slugify(input.title), await takenSlugs(tx, worldId));
    const [entry] = await tx
      .insert(entries)
      .values({
        worldId,
        kind: input.kind,
        title: input.title,
        slug,
        body: input.body ?? "",
        status: input.status ?? "concept",
        eraId: input.eraId,
        year: input.year,
        endEraId: input.endEraId,
        endYear: input.endYear,
      })
      .returning();
    await syncLinks(tx, entry);
    return entry;
  });
}

/**
 * Update an entry. When the title change gives it a new slug, links to it in the
 * other entries and Library texts of the same world are rewritten so they keep working.
 */
export async function updateEntry(db: Db, entryId: string, patch: EntryPatch): Promise<Entry> {
  return db.transaction(async (tx) => {
    const [cur] = await tx.select().from(entries).where(eq(entries.id, entryId)).limit(1);
    if (!cur) throw new Error("Entry not found");

    const title = patch.title ?? cur.title;
    let body = patch.body ?? cur.body;
    let slug = cur.slug;

    if (slugify(title) !== slugify(cur.title)) {
      const base = slugify(title);
      slug = uniqueSlug(base, await takenSlugs(tx, cur.worldId, cur.id));
      // If the plain title would resolve to another entry, link by slug instead.
      const newTarget = slug === base ? title : slug;

      const referrers = await tx
        .select({ id: entries.id, worldId: entries.worldId, body: entries.body })
        .from(entryLinks)
        .innerJoin(entries, eq(entryLinks.fromId, entries.id))
        .where(
          and(
            eq(entryLinks.worldId, cur.worldId),
            eq(entryLinks.toSlug, cur.slug),
            ne(entries.id, cur.id),
          ),
        );
      for (const ref of referrers) {
        const rewritten = rewriteLinks(ref.body, cur.slug, newTarget);
        await tx.update(entries).set({ body: rewritten }).where(eq(entries.id, ref.id));
        await syncLinks(tx, { ...ref, body: rewritten });
      }
      body = rewriteLinks(body, cur.slug, newTarget);

      const library = await tx
        .select({ id: texts.id, body: texts.body })
        .from(texts)
        .where(eq(texts.worldId, cur.worldId));
      for (const text of library) {
        const rewritten = rewriteLinks(text.body, cur.slug, newTarget);
        if (rewritten !== text.body) {
          await tx.update(texts).set({ body: rewritten }).where(eq(texts.id, text.id));
        }
      }
    }

    const [updated] = await tx
      .update(entries)
      .set({
        title,
        slug,
        body,
        kind: patch.kind ?? cur.kind,
        status: patch.status ?? cur.status,
        // undefined leaves a date alone, null clears it.
        eraId: patch.eraId,
        year: patch.year,
        endEraId: patch.endEraId,
        endYear: patch.endYear,
        updatedAt: new Date(),
      })
      .where(eq(entries.id, entryId))
      .returning();
    await syncLinks(tx, updated);
    return updated;
  });
}

export async function deleteEntry(db: Db, entryId: string): Promise<void> {
  await db.delete(entries).where(eq(entries.id, entryId));
}

export async function getEntryById(db: Db, entryId: string): Promise<Entry | null> {
  const [entry] = await db.select().from(entries).where(eq(entries.id, entryId)).limit(1);
  return entry ?? null;
}

export async function getEntryBySlug(db: Db, worldId: string, slug: string): Promise<Entry | null> {
  const [entry] = await db
    .select()
    .from(entries)
    .where(and(eq(entries.worldId, worldId), eq(entries.slug, slug)))
    .limit(1);
  return entry ?? null;
}

export async function listEntries(
  db: Db,
  worldId: string,
  filter: { kind?: EntryKind; status?: EntryStatus } = {},
): Promise<Entry[]> {
  return db
    .select()
    .from(entries)
    .where(
      and(
        eq(entries.worldId, worldId),
        filter.kind ? eq(entries.kind, filter.kind) : undefined,
        filter.status ? eq(entries.status, filter.status) : undefined,
      ),
    )
    .orderBy(asc(sql`lower(${entries.title})`), asc(entries.slug));
}

/** Number of entries per world id. */
export async function countEntries(db: Db): Promise<Map<string, number>> {
  const rows = await db
    .select({ worldId: entries.worldId, n: count() })
    .from(entries)
    .groupBy(entries.worldId);
  return new Map(rows.map((r) => [r.worldId, r.n]));
}

export async function getBacklinks(
  db: Db,
  worldId: string,
  slug: string,
): Promise<Pick<Entry, "id" | "title" | "slug" | "kind">[]> {
  return db
    .select({ id: entries.id, title: entries.title, slug: entries.slug, kind: entries.kind })
    .from(entryLinks)
    .innerJoin(entries, eq(entryLinks.fromId, entries.id))
    .where(and(eq(entryLinks.worldId, worldId), eq(entryLinks.toSlug, slug), ne(entries.slug, slug)))
    .orderBy(asc(sql`lower(${entries.title})`));
}

/** Slugs of the entries that link to this one, or that it links to. */
export async function relatedSlugs(db: Db, worldId: string, slug: string): Promise<Set<string>> {
  const rows = await db
    .select({ from: entries.slug, to: entryLinks.toSlug })
    .from(entryLinks)
    .innerJoin(entries, eq(entryLinks.fromId, entries.id))
    .where(and(eq(entryLinks.worldId, worldId), or(eq(entryLinks.toSlug, slug), eq(entries.slug, slug))));
  return new Set([slug, ...rows.map((r) => (r.from === slug ? r.to : r.from))]);
}

/** Which of these slugs exist as entries in the world. */
export async function resolveSlugs(db: Db, worldId: string, slugs: string[]): Promise<Set<string>> {
  if (slugs.length === 0) return new Set();
  const rows = await db
    .select({ slug: entries.slug })
    .from(entries)
    .where(and(eq(entries.worldId, worldId), inArray(entries.slug, slugs)));
  return new Set(rows.map((r) => r.slug));
}

/** Case-insensitive search in title or body; title matches first. */
export async function searchEntries(db: Db, worldId: string, q: string): Promise<Entry[]> {
  const term = q.trim();
  if (!term) return [];
  const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  return db
    .select()
    .from(entries)
    .where(
      and(
        eq(entries.worldId, worldId),
        or(ilike(entries.title, pattern), ilike(entries.body, pattern)),
      ),
    )
    .orderBy(desc(ilike(entries.title, pattern)), asc(sql`lower(${entries.title})`));
}

/** ~`len` characters of the body around the first match of `q`, with … where trimmed. */
export function snippet(body: string, q: string, len = 140): string {
  const flat = body
    .replace(/\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]/g, (_m, target: string, label?: string) =>
      (label ?? target).trim(),
    )
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+])\s+/gm, "")
    .replace(/(\*\*|__|\*|_|`)(?=\S)(.+?)(?<=\S)\1/g, "$2")
    .replace(/\s+/g, " ")
    .trim();
  if (flat.length <= len) return flat;
  const term = q.trim().toLowerCase();
  const at = term ? flat.toLowerCase().indexOf(term) : -1;
  let start = at < 0 ? 0 : Math.max(0, at - Math.floor((len - term.length) / 2));
  const end = Math.min(flat.length, start + len);
  start = Math.max(0, end - len);
  return (start > 0 ? "…" : "") + flat.slice(start, end).trim() + (end < flat.length ? "…" : "");
}
