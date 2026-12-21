import type { Db } from "../db/client";
import { LORE_LANGUAGES, type LoreLanguage, type World } from "../db/schema";
import { createWorld } from "../worlds";

export async function createWorldFromForm(
  db: Db,
  formData: FormData,
): Promise<{ error: string } | { world: World }> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required" };
  if (name.length > 80) return { error: "Name must be 80 characters or fewer" };
  const raw = String(formData.get("loreLanguage") ?? "en");
  const loreLanguage = (LORE_LANGUAGES as readonly string[]).includes(raw)
    ? (raw as LoreLanguage)
    : "en";
  return { world: await createWorld(db, { name, loreLanguage }) };
}
