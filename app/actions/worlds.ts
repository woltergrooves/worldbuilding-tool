"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db/client";
import { createWorldFromForm } from "@/lib/actions/worlds";
import { requireSession } from "@/lib/session";

export type FormState = { error?: string };

export async function createWorldAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const result = await createWorldFromForm(await getDb(), formData);
  if ("error" in result) return result;
  redirect(`/w/${result.world.slug}`);
}
