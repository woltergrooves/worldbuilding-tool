import { beforeEach, expect, test, vi } from "vitest";
import type { MockLanguageModelV4 } from "ai/test";
import { createTestDb } from "./helpers/db";
import type { Db } from "@/lib/db/client";
import type { World } from "@/lib/db/schema";
import { buildCanon } from "@/lib/ai/context";
import { fakeModel } from "@/lib/ai/fake";
import { explain, runAi } from "@/lib/ai/run";
import { askQuestions, checkAgainstCanon, extractFacts, writeText } from "@/lib/ai/scribe";
import { claimRequest, usedToday } from "@/lib/ai/usage";
import { createEntry } from "@/lib/entries";
import { createEra } from "@/lib/eras";
import { createText, setTextStatus } from "@/lib/texts";
import { createWorld } from "@/lib/worlds";

let db: Db;
let world: World;
beforeEach(async () => {
  db = await createTestDb();
  world = await createWorld(db, { name: "Aeloria", loreLanguage: "nl" });
});
const promptOf = (model: unknown) => JSON.stringify((model as MockLanguageModelV4).doGenerateCalls[0].prompt);

test("only canon reaches the AI", async () => {
  await createEntry(db, world.id, { kind: "place", title: "Elvenhof", body: "TRUEFACT", status: "canon" });
  await createEntry(db, world.id, { kind: "place", title: "Maybe", body: "DRAFTFACT" });
  await createEntry(db, world.id, { kind: "place", title: "Rumour", body: "RUMOURFACT", status: "apocrypha" });
  const draft = await createText(db, world.id, { form: "letter", title: "L", author: "", dateLine: "", body: "DRAFTTEXT" });
  const kept = await createText(db, world.id, { form: "letter", title: "K", author: "", dateLine: "", body: "CANONTEXT" });
  await setTextStatus(db, kept.id, "canon");
  await setTextStatus(db, draft.id, "apocrypha");

  const model = fakeModel();
  const text = await writeText(db, world, { form: "letter", length: "short", brief: "" }, { model });
  expect(text.title).toBe("The Night the Bells Drowned");
  const prompt = promptOf(model);
  expect(prompt).toContain("TRUEFACT");
  expect(prompt).toContain("CANONTEXT");
  expect(prompt).not.toMatch(/DRAFTFACT|RUMOURFACT|DRAFTTEXT/);
  expect(prompt).toContain("Write in Dutch");
});

test("a large world stays inside the budget, nearest entries whole", async () => {
  for (let i = 0; i < 30; i++) {
    await createEntry(db, world.id, { kind: "place", title: `Town ${i}`, body: "x".repeat(1000), status: "canon" });
  }
  await createEntry(db, world.id, { kind: "place", title: "Capital", body: `[[River]] ${"c".repeat(900)}CAPITALEND`, status: "canon" });
  await createEntry(db, world.id, { kind: "place", title: "River", body: `${"r".repeat(900)}RIVEREND`, status: "canon" });
  const canon = await buildCanon(db, world, { focus: new Set(["capital"]), maxChars: 8000 });
  expect(canon.text.length).toBeLessThan(8600);
  expect(canon.text).toContain("CAPITALEND");
  expect(canon.text).toContain("RIVEREND");
  expect(canon.text).toContain("by title only");
  expect(canon.entryCount).toBe(32);
});

test("the Keeper sees dates, and only names sources that exist in canon", async () => {
  const era = await createEra(db, world.id, { name: "Na Varn", abbreviation: "NV", countsDown: false });
  await createEntry(db, world.id, { kind: "character", title: "King Varn", status: "canon", eraId: era.id, year: 260, endEraId: era.id, endYear: 302 });
  const siege = await createEntry(db, world.id, { kind: "event", title: "Siege", body: "[[King Varn]] leads.", eraId: era.id, year: 342 });
  const model = fakeModel({
    findings: [{ severity: "contradiction", claim: "a", conflict: "b", sources: ["[[king varn]]", "Invented"] }],
  });
  const [finding] = await checkAgainstCanon(db, world, { entry: siege }, { model });
  expect(finding.sources).toEqual(["King Varn"]);
  expect(promptOf(model)).toContain("260–302 NV");
  expect(promptOf(model)).toContain("342 NV");
});

test("questions and facts come back clean", async () => {
  const questions = await askQuestions(db, world, null, { model: fakeModel() });
  expect(questions.length).toBe(2);
  const text = await createText(db, world.id, { form: "letter", title: "L", author: "", dateLine: "", body: "b" });
  const facts = await extractFacts(db, world, text, {
    model: fakeModel({ facts: [{ title: " Salt Gate ", kind: "place", body: "x" }, { title: "", kind: "place", body: "y" }] }),
  });
  expect(facts).toEqual([{ title: "Salt Gate", kind: "place", body: "x" }]);
});

test("the daily limit holds", async () => {
  expect(await claimRequest(db, 2)).toBe(true);
  expect(await claimRequest(db, 2)).toBe(true);
  expect(await claimRequest(db, 2)).toBe(false);
  expect(await usedToday(db)).toBe(2);
});

test("a refused request is explained and does not count", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const res = await runAi(db, async () => {
    throw Object.assign(new Error("Insufficient funds"), { statusCode: 402 });
  });
  expect(res).toEqual({ error: expect.stringContaining("no credit") });
  expect(await usedToday(db)).toBe(0);
  expect(
    explain(Object.assign(new Error("To use free AI Gateway credit, add a credit card"), { statusCode: 403 })),
  ).toContain("needs a card");
  expect(
    explain(Object.assign(new Error("This model is not available on the free tier"), { statusCode: 403 })),
  ).toContain("free credit does not cover");
  expect(explain({ lastError: { statusCode: 429 } })).toContain("busy");
});
