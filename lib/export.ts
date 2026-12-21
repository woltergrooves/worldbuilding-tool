import JSZip from "jszip";
import type { Entry, World } from "./db/schema";

function entryMarkdown(entry: Entry): string {
  return [
    "---",
    `title: ${JSON.stringify(entry.title)}`,
    `kind: ${entry.kind}`,
    `status: ${entry.status}`,
    `updatedAt: ${entry.updatedAt.toISOString()}`,
    "---",
    "",
    entry.body,
  ].join("\n");
}

/** A backup of one world: world.json with everything, plus a Markdown file per entry. */
export async function buildExportZip(world: World, entries: Entry[]): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "world.json",
    JSON.stringify({ world, entries, exportedAt: new Date().toISOString() }, null, 2),
  );
  for (const entry of entries) {
    zip.file(`entries/${entry.kind}/${entry.slug}.md`, entryMarkdown(entry));
  }
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

export function exportFilename(worldSlug: string, now = new Date()): string {
  return `${worldSlug}-${now.toISOString().slice(0, 10)}.zip`;
}
