import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";

/** Canned answers for local development (AI_FAKE=1) and tests. */
export function fakeModel(reply?: unknown): LanguageModel {
  return new MockLanguageModelV4({
    doGenerate: async (options) => ({
      content: [{ type: "text", text: JSON.stringify(reply ?? guess(JSON.stringify(options.responseFormat))) }],
      finishReason: { unified: "stop", raw: undefined },
      usage: {
        inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    }),
  });
}

function guess(schema: string): unknown {
  if (schema.includes('"questions"')) {
    return {
      questions: [
        { question: "What do they eat in Elvenhof when the harvest fails?", why: "Canon names its fields, never its famines." },
        { question: "Who profits from the Tide Creed?", why: "The creed has temples but no treasurer." },
      ],
    };
  }
  if (schema.includes('"findings"')) {
    return {
      findings: [
        {
          severity: "contradiction",
          claim: "King Varn leads the charge in 342 NV.",
          conflict: "Canon has him die forty years earlier.",
          sources: ["King Varn"],
        },
      ],
    };
  }
  if (schema.includes('"facts"')) {
    return {
      facts: [
        { title: "The Salt Gate", kind: "place", body: "The western gate of [[Elvenhof]], bricked up after the siege." },
        { title: "King Varn", kind: "character", body: "Carried a lantern of blue glass." },
      ],
    };
  }
  return {
    title: "The Night the Bells Drowned",
    author: "Brother Oswin of the Tide",
    dateLine: "Written in the ninth winter after the siege",
    body: "They will tell you that [[Elvenhof]] fell to fire. I was there, and I say it fell to water.\n\nThe bells rang once, and then the sea was in the nave.\n\n> Let no man light a lamp for [[King Varn]].\n\nSo we rowed home between the rooftops.",
  };
}
