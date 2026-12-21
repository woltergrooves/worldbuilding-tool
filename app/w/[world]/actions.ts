"use server";

import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db/client";
import { saveEntryFromForm } from "@/lib/actions/entries";
import { deleteEntry, getEntryById } from "@/lib/entries";
import { requireSession } from "@/lib/session";
import { getWorldBySlug } from "@/lib/worlds";
import type { EntryFormState } from "@/components/EntryForm";

export async function saveEntryAction(
  worldSlug: string,
  entryId: string | null,
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  await requireSession();
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const result = await saveEntryFromForm(db, world.id, entryId, formData);
  if ("error" in result) return result;
  redirect(`/w/${world.slug}/e/${result.entry.slug}`);
}

export async function deleteEntryAction(worldSlug: string, entryId: string): Promise<void> {
  await requireSession();
  const db = await getDb();
  const world = await getWorldBySlug(db, worldSlug);
  if (!world) notFound();
  const entry = await getEntryById(db, entryId);
  if (entry && entry.worldId === world.id) await deleteEntry(db, entry.id);
  redirect(`/w/${world.slug}`);
}
