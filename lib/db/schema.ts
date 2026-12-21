import {
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  index,
} from "drizzle-orm/pg-core";

export const ENTRY_KINDS = [
  "people",
  "place",
  "faction",
  "religion",
  "character",
  "event",
  "language",
  "artifact",
  "concept",
] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

export const ENTRY_STATUSES = ["canon", "concept", "apocrypha"] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];

export const LORE_LANGUAGES = ["nl", "en"] as const;
export type LoreLanguage = (typeof LORE_LANGUAGES)[number];

export const entryKind = pgEnum("entry_kind", ENTRY_KINDS);
export const entryStatus = pgEnum("entry_status", ENTRY_STATUSES);
export const loreLanguage = pgEnum("lore_language", LORE_LANGUAGES);

export const worlds = pgTable("worlds", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  loreLanguage: loreLanguage("lore_language").notNull().default("en"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: uuid("world_id")
      .notNull()
      .references(() => worlds.id, { onDelete: "cascade" }),
    kind: entryKind("kind").notNull(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    body: text("body").notNull().default(""),
    status: entryStatus("status").notNull().default("concept"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("entries_world_slug").on(t.worldId, t.slug)],
);

export const entryLinks = pgTable(
  "entry_links",
  {
    fromId: uuid("from_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    toSlug: text("to_slug").notNull(),
    worldId: uuid("world_id")
      .notNull()
      .references(() => worlds.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.fromId, t.toSlug] }),
    index("entry_links_target").on(t.worldId, t.toSlug),
  ],
);

export type World = typeof worlds.$inferSelect;
export type Entry = typeof entries.$inferSelect;
