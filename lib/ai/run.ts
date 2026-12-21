import { NoObjectGeneratedError, NoOutputGeneratedError } from "ai";
import type { Db } from "../db/client";
import { claimRequest, dailyLimit, returnRequest } from "./usage";

/** Run one AI request inside the daily limit, with failures as plain sentences. */
export async function runAi<T>(db: Db, task: () => Promise<T>): Promise<{ error: string } | { value: T }> {
  if (!(await claimRequest(db))) {
    return { error: `Today's limit of ${dailyLimit()} AI requests is used up. It resets at midnight UTC.` };
  }
  try {
    return { value: await task() };
  } catch (error) {
    console.error("AI request failed", error);
    if (!NoObjectGeneratedError.isInstance(error) && !NoOutputGeneratedError.isInstance(error)) {
      await returnRequest(db);
    }
    return { error: explain(error) };
  }
}

export function explain(error: unknown): string {
  // Retries wrap the real cause.
  const cause = (error as { lastError?: unknown })?.lastError ?? error;
  const status = (cause as { statusCode?: number } | null)?.statusCode;
  const message = cause instanceof Error ? cause.message : "";
  if (/\bcard\b/i.test(message)) {
    return "The AI needs a card on your Vercel account before it starts. Add one under AI Gateway in Vercel, then try again.";
  }
  if (status === 403 && /free.?tier/i.test(message)) {
    return "Vercel’s free credit does not cover this AI model. Buy some credit under AI Gateway in Vercel, then try again.";
  }
  if (status === 402 || /credit|billing|payment/i.test(message)) {
    return "The AI has no credit left. Add credit under AI Gateway in Vercel, then try again.";
  }
  if (status === 401 || status === 403) {
    return "The AI Gateway did not accept this app. Check AI Gateway in the Vercel dashboard.";
  }
  if (status === 429) return "The AI is busy right now. Wait a minute and try again.";
  if (NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error)) {
    return "The answer came back incomplete. Nothing was saved. Try again.";
  }
  return "The AI could not be reached. Nothing was saved. Try again in a moment.";
}
