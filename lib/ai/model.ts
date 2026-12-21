import type { LanguageModel } from "ai";

/** Model ids on the Vercel AI Gateway. Fast: questions, checks, facts. Writer: Library texts. */
const DEFAULTS = {
  fast: "anthropic/claude-haiku-5.5",
  writer: "anthropic/claude-sonnet-5.5",
} as const;

export async function getModel(role: "fast" | "writer"): Promise<LanguageModel> {
  if (process.env.NODE_ENV !== "production" && process.env.AI_FAKE) {
    // Local development without an AI account; stripped from production builds.
    return (await import("./fake")).fakeModel();
  }
  return (
    (role === "fast" ? process.env.AI_MODEL_FAST : process.env.AI_MODEL_WRITER) || DEFAULTS[role]
  );
}
