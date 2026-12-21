import { asc, eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { entries, entryLinks, texts, type Entry, type Era, type World } from "../db/schema";
import { formatDate } from "../dates";
import { listEras } from "../eras";
import { FORM_LABEL, KIND_LABEL } from "../labels";
import { parseLinks } from "../links";

/** About 30,000 tokens: enough for a big world, and a ceiling on what one request costs. */
export const MAX_CONTEXT_CHARS = 110_000;

export type Canon = { text: string; entryCount: number; titles: string[] };

export function describeEntry(entry: Entry, eras: Era[]): string {
  const date = formatDate(entry, eras);
  const head = [`title: ${entry.title}`, `kind: ${KIND_LABEL[entry.kind]}`];
  if (date) head.push(`date: ${date}`);
  return `${head.join("\n")}\n${entry.body.trim() || "(nothing written yet)"}`;
}

/**
 * Everything the AI may treat as true: canon entries and canon texts, nothing else.
 * Entries near the focus come first; when the world outgrows the budget, the rest
 * is reduced to an opening passage, and then to a title.
 */
export async function buildCanon(
  db: Db,
  world: Pick<World, "id">,
  options: { focus?: Set<string>; excludeId?: string; maxChars?: number } = {},
): Promise<Canon> {
  const { focus = new Set<string>(), excludeId, maxChars = MAX_CONTEXT_CHARS } = options;
  const [all, eras, links, library] = await Promise.all([
    db.select().from(entries).where(eq(entries.worldId, world.id)).orderBy(asc(entries.createdAt)),
    listEras(db, world.id),
    db.select().from(entryLinks).where(eq(entryLinks.worldId, world.id)),
    db.select().from(texts).where(eq(texts.worldId, world.id)).orderBy(asc(texts.createdAt)),
  ]);
  const canon = all.filter((e) => e.status === "canon" && e.id !== excludeId);

  const near = new Set(focus);
  const slugOf = new Map(all.map((e) => [e.id, e.slug]));
  for (const l of links) {
    const from = slugOf.get(l.fromId);
    if (from && focus.has(from)) near.add(l.toSlug);
    if (from && focus.has(l.toSlug)) near.add(from);
  }
  const rank = (e: Entry) => (focus.has(e.slug) ? 0 : near.has(e.slug) ? 1 : 2);
  const ordered = [...canon].sort((a, b) => rank(a) - rank(b));

  const parts: string[] = [];
  if (eras.length > 0) {
    parts.push(
      `<calendar>\nEras from earliest to latest:\n${eras
        .map((e) => `${e.name} (${e.abbreviation})${e.countsDown ? ", years count down" : ""}`)
        .join("\n")}\n</calendar>`,
    );
  }
  let used = parts.join("").length;
  const titlesOnly: string[] = [];
  const push = (part: string, limit: number) => {
    if (used + part.length > limit) return false;
    parts.push(part);
    used += part.length;
    return true;
  };
  for (const entry of ordered) {
    if (push(`<entry>\n${describeEntry(entry, eras)}\n</entry>`, maxChars * 0.8)) continue;
    const opening = { ...entry, body: `${entry.body.slice(0, 300)} (shortened)` };
    if (push(`<entry>\n${describeEntry(opening, eras)}\n</entry>`, maxChars * 0.9)) continue;
    titlesOnly.push(entry.title);
  }
  for (const text of library) {
    if (text.status !== "canon" || text.id === excludeId) continue;
    push(
      `<document>\ntitle: ${text.title}\nform: ${FORM_LABEL[text.form]}\nauthor: ${text.author}\ndate: ${text.dateLine}\n${text.body}\n</document>`,
      maxChars * 0.95,
    );
  }
  if (titlesOnly.length > 0) {
    parts.push(`Further canon entries, by title only: ${titlesOnly.join("; ").slice(0, maxChars * 0.05)}`);
  }
  return { text: parts.join("\n\n"), entryCount: canon.length, titles: canon.map((e) => e.title) };
}

/** Slugs a piece of writing links to, to use as focus. */
export function linkedSlugs(body: string): string[] {
  return parseLinks(body).map((l) => l.slug);
}

