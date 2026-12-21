import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

/** Any Drizzle Postgres database with our schema (Neon in prod, PGlite in tests). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let cached: Db | undefined;

export async function getDb(): Promise<Db> {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (process.env.NODE_ENV !== "production" && url.startsWith("pglite:")) {
    // Local development without a Postgres server; stripped from production builds.
    cached = (await import("./dev")).devDb(url.slice("pglite:".length));
    return cached;
  }
  cached = drizzle(new Pool({ connectionString: url }), { schema }) as unknown as Db;
  return cached;
}
