import { eq, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { aiUsage } from "../db/schema";

/** The app can run without a login, so a hard daily limit keeps the AI bill bounded. */
export function dailyLimit(): number {
  const n = Number(process.env.AI_DAILY_LIMIT);
  return Number.isInteger(n) && n >= 0 && process.env.AI_DAILY_LIMIT ? n : 40;
}

const today = (now = new Date()) => now.toISOString().slice(0, 10);

/** Take one request from today's allowance. False when it is used up. */
export async function claimRequest(db: Db, limit = dailyLimit()): Promise<boolean> {
  if (limit <= 0) return false;
  const rows = await db
    .insert(aiUsage)
    .values({ day: today(), count: 1 })
    .onConflictDoUpdate({
      target: aiUsage.day,
      set: { count: sql`${aiUsage.count} + 1` },
      setWhere: sql`${aiUsage.count} < ${limit}`,
    })
    .returning();
  return rows.length > 0;
}

/** Give a request back when the AI refused it before doing any work. */
export async function returnRequest(db: Db): Promise<void> {
  await db
    .update(aiUsage)
    .set({ count: sql`greatest(${aiUsage.count} - 1, 0)` })
    .where(eq(aiUsage.day, today()));
}

export async function usedToday(db: Db): Promise<number> {
  const [row] = await db.select().from(aiUsage).where(eq(aiUsage.day, today()));
  return row?.count ?? 0;
}
