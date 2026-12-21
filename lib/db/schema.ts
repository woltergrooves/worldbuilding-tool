import {
  boolean,
  customType,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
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

export const TEXT_FORMS = [
  "chronicle",
  "letter",
  "sermon",
  "folktale",
  "pamphlet",
  "travelogue",
] as const;
export type TextForm = (typeof TEXT_FORMS)[number];

export const QUESTION_STATUSES = ["open", "answered", "dismissed"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

/** A fact found in a Library text, proposed for the Codex. */
export type Fact = { title: string; kind: EntryKind; body: string; added?: boolean };

/** Something the Keeper noticed when comparing a page with canon. */
export type Finding = {
  severity: "contradiction" | "tension";
  claim: string;
  conflict: string;
  sources: string[];
};

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  toDriver: (v) => Buffer.from(v),
  fromDriver: (v) => new Uint8Array(v),
});

export const textForm = pgEnum("text_form", TEXT_FORMS);
export const questionStatus = pgEnum("question_status", QUESTION_STATUSES);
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

/** The world's own calendar: eras in order; `countsDown` is for "before X" years. */
export const eras = pgTable("eras", {
  id: uuid("id").primaryKey().defaultRandom(),
  worldId: uuid("world_id")
    .notNull()
    .references(() => worlds.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  abbreviation: text("abbreviation").notNull(),
  position: integer("position").notNull(),
  countsDown: boolean("counts_down").notNull().default(false),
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
    eraId: uuid("era_id").references(() => eras.id, { onDelete: "set null" }),
    year: integer("year"),
    endEraId: uuid("end_era_id").references(() => eras.id, { onDelete: "set null" }),
    endYear: integer("end_year"),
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

export const maps = pgTable("maps", {
  id: uuid("id").primaryKey().defaultRandom(),
  worldId: uuid("world_id")
    .notNull()
    .references(() => worlds.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  mime: text("mime").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  image: bytea("image").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** x and y are fractions (0–1) of the map's width and height. */
export const mapPins = pgTable(
  "map_pins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mapId: uuid("map_id")
      .notNull()
      .references(() => maps.id, { onDelete: "cascade" }),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    x: real("x").notNull(),
    y: real("y").notNull(),
  },
  (t) => [uniqueIndex("map_pins_map_entry").on(t.mapId, t.entryId)],
);

/** The Library: in-world writings. */
export const texts = pgTable(
  "texts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: uuid("world_id")
      .notNull()
      .references(() => worlds.id, { onDelete: "cascade" }),
    form: textForm("form").notNull(),
    title: text("title").notNull(),
    author: text("author").notNull().default(""),
    dateLine: text("date_line").notNull().default(""),
    body: text("body").notNull(),
    brief: text("brief").notNull().default(""),
    status: entryStatus("status").notNull().default("concept"),
    facts: jsonb("facts").$type<Fact[]>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("texts_world").on(t.worldId)],
);

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: uuid("world_id")
      .notNull()
      .references(() => worlds.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    why: text("why").notNull().default(""),
    entryId: uuid("entry_id").references(() => entries.id, { onDelete: "set null" }),
    status: questionStatus("status").notNull().default("open"),
    answerEntryId: uuid("answer_entry_id").references(() => entries.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("questions_world").on(t.worldId)],
);

/** The Keeper's latest report on one entry or one text. `subjectId` is its id. */
export const checks = pgTable("checks", {
  subjectId: uuid("subject_id").primaryKey(),
  worldId: uuid("world_id")
    .notNull()
    .references(() => worlds.id, { onDelete: "cascade" }),
  findings: jsonb("findings").$type<Finding[]>().notNull(),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
});

/** AI requests per day, for the daily limit. */
export const aiUsage = pgTable("ai_usage", {
  day: text("day").primaryKey(),
  count: integer("count").notNull().default(0),
});

export type World = typeof worlds.$inferSelect;
export type Entry = typeof entries.$inferSelect;
export type Era = typeof eras.$inferSelect;
export type MapPin = typeof mapPins.$inferSelect;
export type LibraryText = typeof texts.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Check = typeof checks.$inferSelect;
/** A map without its image bytes. */
export type MapInfo = Omit<typeof maps.$inferSelect, "image">;
