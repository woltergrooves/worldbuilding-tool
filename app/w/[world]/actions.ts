"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { ActionState } from "@/components/useSubmit";
import { runAi } from "@/lib/ai/run";
import { askQuestions, checkAgainstCanon, extractFacts, writeText } from "@/lib/ai/scribe";
import { buildCanon } from "@/lib/ai/context";
import { saveEntryFromForm } from "@/lib/actions/entries";
import { updateWorldFromForm } from "@/lib/actions/worlds";
import { saveCheck } from "@/lib/checks";
import { getDb } from "@/lib/db/client";
import { ENTRY_STATUSES, TEXT_FORMS, type EntryStatus, type TextForm } from "@/lib/db/schema";
import { createEntry, deleteEntry, getEntryById, getEntryBySlug } from "@/lib/entries";
import { createEra, deleteEra, moveEra, readEraForm, updateEra } from "@/lib/eras";
import { deleteMap, placePin, removePin } from "@/lib/maps";
import { addQuestions, answerQuestion, dismissQuestion } from "@/lib/questions";
import { requireSession } from "@/lib/session";
import { createText, deleteText, getText, saveTextFromForm, setTextFacts, setTextStatus } from "@/lib/texts";
import { deleteWorld, getWorldBySlug } from "@/lib/worlds";

/** Every action starts here: signed in (when login is on), and inside one world. */
async function open(worldSlug: string) {
  await requireSession();
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  return { db, world, base: `/w/${world.slug}` };
}

const refresh = (base: string) => revalidatePath(base, "layout");

// ─── Codex ──────────────────────────────────────────────────────────────────

export async function saveEntryAction(
  worldSlug: string,
  entryId: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const result = await saveEntryFromForm(db, world.id, entryId, formData);
  if ("error" in result) return result;
  const [textId, index] = String(formData.get("fact") ?? "").split(":");
  if (textId && index) await markFact(worldSlug, textId, Number(index));
  redirect(`${base}/e/${result.entry.slug}`);
}

export async function deleteEntryAction(worldSlug: string, entryId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const entry = await getEntryById(db, entryId);
  if (entry && entry.worldId === world.id) await deleteEntry(db, entry.id);
  redirect(base);
}

export async function checkEntryAction(worldSlug: string, entryId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const entry = await getEntryById(db, entryId);
  if (!entry || entry.worldId !== world.id) return { error: "Entry not found" };
  if ((await buildCanon(db, world, { excludeId: entry.id })).entryCount === 0) return { error: NO_CANON };
  const result = await runAi(db, () => checkAgainstCanon(db, world, { entry }));
  if ("error" in result) return result;
  await saveCheck(db, world.id, entry.id, result.value);
  refresh(base);
  return {};
}

const NO_CANON = "There is no other canon to work from yet. Set the entries you are sure of to Canon first.";

// ─── Calendar ───────────────────────────────────────────────────────────────

export async function saveEraAction(
  worldSlug: string,
  eraId: string | null,
  prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const input = readEraForm(formData);
  if ("error" in input) return input;
  if (eraId) await updateEra(db, world.id, eraId, input);
  else await createEra(db, world.id, input);
  refresh(base);
  return { done: (prev.done ?? 0) + 1 };
}

export async function moveEraAction(worldSlug: string, eraId: string, by: -1 | 1): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  await moveEra(db, world.id, eraId, by === 1 ? 1 : -1);
  refresh(base);
  return {};
}

export async function deleteEraAction(worldSlug: string, eraId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const result = await deleteEra(db, world.id, eraId);
  refresh(base);
  return result;
}

// ─── Maps ───────────────────────────────────────────────────────────────────

export async function placePinAction(
  worldSlug: string,
  input: { mapId: string; entryId: string; x: number; y: number },
): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const result = await placePin(db, world.id, input);
  if ("error" in result) return result;
  refresh(base);
  return {};
}

export async function removePinAction(worldSlug: string, pinId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  await removePin(db, world.id, pinId);
  refresh(base);
  return {};
}

export async function deleteMapAction(worldSlug: string, mapId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  await deleteMap(db, world.id, mapId);
  redirect(`${base}/map`);
}

// ─── Library ────────────────────────────────────────────────────────────────

export async function writeTextAction(
  worldSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const form = String(formData.get("form") ?? "");
  if (!(TEXT_FORMS as readonly string[]).includes(form)) return { error: "Choose what kind of text" };
  const subjectId = String(formData.get("subject") ?? "");
  const found = subjectId ? await getEntryById(db, subjectId) : null;
  // The AI works from canon only, so a draft cannot be the subject.
  const subject = found && found.worldId === world.id && found.status === "canon" ? found : null;
  if (subjectId && !subject) return { error: "Choose a canon entry as the subject" };
  if ((await buildCanon(db, world)).entryCount === 0) {
    return { error: "There is no canon to write from yet. Set the entries you are sure of to Canon first." };
  }
  const brief = String(formData.get("brief") ?? "").trim().slice(0, 1000);
  const result = await runAi(db, async () => {
    const written = await writeText(db, world, {
      form: form as TextForm,
      length: formData.get("length") === "long" ? "long" : "short",
      brief,
      subject,
    });
    return createText(db, world.id, { form: form as TextForm, brief, ...written });
  });
  if ("error" in result) return result;
  refresh(base);
  redirect(`${base}/library/${result.value.id}`);
}

export async function saveTextAction(
  worldSlug: string,
  textId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const text = await getText(db, world.id, textId);
  if (!text) return { error: "This text no longer exists" };
  const result = await saveTextFromForm(db, text, formData);
  if (result.error) return result;
  redirect(`${base}/library/${text.id}`);
}

export async function setTextStatusAction(worldSlug: string, textId: string, status: EntryStatus): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const text = await getText(db, world.id, textId);
  if (!text || !(ENTRY_STATUSES as readonly string[]).includes(status)) return { error: "This text no longer exists" };
  await setTextStatus(db, text.id, status);
  refresh(base);
  return {};
}

export async function deleteTextAction(worldSlug: string, textId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const text = await getText(db, world.id, textId);
  if (text) await deleteText(db, text.id);
  redirect(`${base}/library`);
}

export async function checkTextAction(worldSlug: string, textId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const text = await getText(db, world.id, textId);
  if (!text) return { error: "This text no longer exists" };
  if ((await buildCanon(db, world, { excludeId: text.id })).entryCount === 0) return { error: NO_CANON };
  const result = await runAi(db, () => checkAgainstCanon(db, world, { text }));
  if ("error" in result) return result;
  await saveCheck(db, world.id, text.id, result.value);
  refresh(base);
  return {};
}

export async function findFactsAction(worldSlug: string, textId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const text = await getText(db, world.id, textId);
  if (!text) return { error: "This text no longer exists" };
  if (text.status === "concept") return { error: "Decide on this text first: canon or apocrypha" };
  const result = await runAi(db, () => extractFacts(db, world, text));
  if ("error" in result) return result;
  await setTextFacts(db, text.id, result.value);
  refresh(base);
  return {};
}

/** One tap: a fact becomes a draft in the Codex. Never canon, never into an existing page. */
export async function addFactAction(worldSlug: string, textId: string, index: number): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const text = await getText(db, world.id, textId);
  const fact = text?.facts?.[index];
  if (!text || !fact) return { error: "This fact no longer exists" };
  if (!fact.added) {
    await createEntry(db, world.id, { title: fact.title, kind: fact.kind, body: fact.body, status: "concept" });
    await markFact(worldSlug, textId, index);
  }
  refresh(base);
  return {};
}

async function markFact(worldSlug: string, textId: string, index: number): Promise<void> {
  const { db, world } = await open(worldSlug);
  const text = await getText(db, world.id, textId);
  if (!text?.facts?.[index]) return;
  await setTextFacts(db, text.id, text.facts.map((f, i) => (i === index ? { ...f, added: true } : f)));
}

// ─── Questions ──────────────────────────────────────────────────────────────

export async function askAction(worldSlug: string, entrySlug: string | null): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const subject = entrySlug ? await getEntryBySlug(db, world.id, entrySlug) : null;
  if (entrySlug && !subject) return { error: "Entry not found" };
  const result = await runAi(db, () => askQuestions(db, world, subject));
  if ("error" in result) return result;
  if (result.value.length === 0) return { error: "No questions came back. Try again." };
  await addQuestions(db, world.id, result.value, subject?.id ?? null);
  refresh(base);
  if (subject) redirect(`${base}/questions`);
  return {};
}

export async function answerAction(
  worldSlug: string,
  questionId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const result = await answerQuestion(db, world.id, questionId, formData);
  if ("error" in result) return result;
  refresh(base);
  redirect(`${base}/e/${result.entry.slug}`);
}

export async function dismissAction(worldSlug: string, questionId: string): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  await dismissQuestion(db, world.id, questionId);
  refresh(base);
  return {};
}

// ─── The world itself ───────────────────────────────────────────────────────

export async function saveWorldAction(
  worldSlug: string,
  prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { db, world, base } = await open(worldSlug);
  const result = await updateWorldFromForm(db, world.id, formData);
  if (result.error) return result;
  refresh(base);
  return { done: (prev.done ?? 0) + 1 };
}

export async function deleteWorldAction(
  worldSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { db, world } = await open(worldSlug);
  if (String(formData.get("name") ?? "").trim() !== world.name) {
    return { error: "That is not the name of this world" };
  }
  await deleteWorld(db, world.id);
  redirect("/");
}
