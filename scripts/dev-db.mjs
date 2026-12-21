// Creates/updates the local development database: `node scripts/dev-db.mjs`
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const dir = process.argv[2] ?? "./.dev-db";
const client = new PGlite(dir);
await migrate(drizzle(client), { migrationsFolder: "drizzle" });
await client.close();
console.log(`Local database ready at ${dir}`);
