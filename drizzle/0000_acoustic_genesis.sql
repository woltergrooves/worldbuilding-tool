CREATE TYPE "public"."entry_kind" AS ENUM('people', 'place', 'faction', 'religion', 'character', 'event', 'language', 'artifact', 'concept');--> statement-breakpoint
CREATE TYPE "public"."entry_status" AS ENUM('canon', 'concept', 'apocrypha');--> statement-breakpoint
CREATE TYPE "public"."lore_language" AS ENUM('nl', 'en');--> statement-breakpoint
CREATE TABLE "entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"world_id" uuid NOT NULL,
	"kind" "entry_kind" NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"status" "entry_status" DEFAULT 'concept' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entry_links" (
	"from_id" uuid NOT NULL,
	"to_slug" text NOT NULL,
	"world_id" uuid NOT NULL,
	CONSTRAINT "entry_links_from_id_to_slug_pk" PRIMARY KEY("from_id","to_slug")
);
--> statement-breakpoint
CREATE TABLE "worlds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"lore_language" "lore_language" DEFAULT 'en' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "worlds_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_links" ADD CONSTRAINT "entry_links_from_id_entries_id_fk" FOREIGN KEY ("from_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_links" ADD CONSTRAINT "entry_links_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "entries_world_slug" ON "entries" USING btree ("world_id","slug");--> statement-breakpoint
CREATE INDEX "entry_links_target" ON "entry_links" USING btree ("world_id","to_slug");