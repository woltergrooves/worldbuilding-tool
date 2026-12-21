import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";
import type { Db } from "./client";

// Local development only: an on-disk PGlite database, no server needed.
// Reached from client.ts when DATABASE_URL looks like `pglite:./.dev-db`.
const globalForDb = globalThis as unknown as { __devPglite?: Map<string, Db> };

export function devDb(dataDir: string): Db {
  const cache = (globalForDb.__devPglite ??= new Map());
  let db = cache.get(dataDir);
  if (!db) {
    db = drizzle(new PGlite(dataDir), { schema }) as unknown as Db;
    cache.set(dataDir, db);
  }
  return db;
}
