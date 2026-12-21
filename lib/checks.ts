import { eq } from "drizzle-orm";
import type { Db } from "./db/client";
import { checks, type Check, type Finding } from "./db/schema";

export async function getCheck(db: Db, subjectId: string): Promise<Check | null> {
  const [row] = await db.select().from(checks).where(eq(checks.subjectId, subjectId)).limit(1);
  return row ?? null;
}

export async function saveCheck(db: Db, worldId: string, subjectId: string, findings: Finding[]) {
  const checkedAt = new Date();
  await db
    .insert(checks)
    .values({ worldId, subjectId, findings, checkedAt })
    .onConflictDoUpdate({ target: checks.subjectId, set: { findings, checkedAt } });
}
