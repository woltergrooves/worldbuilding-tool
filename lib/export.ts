import JSZip from "jszip";
import type { Entry, Era, LibraryText, MapInfo, MapPin, Question, World } from "./db/schema";
import { formatDate } from "./dates";
import { slugify, uniqueSlug } from "./slug";

export type ExportExtras = {
  eras?: Era[];
  texts?: LibraryText[];
  questions?: Question[];
  maps?: { info: MapInfo; image: Uint8Array }[];
  pins?: MapPin[];
};

function entryMarkdown(entry: Entry, eras: Era[]): string {
  const date = formatDate(entry, eras);
  return [
    "---",
    `title: ${JSON.stringify(entry.title)}`,
    `kind: ${entry.kind}`,
    `status: ${entry.status}`,
    ...(date ? [`date: ${JSON.stringify(date)}`] : []),
    `updatedAt: ${entry.updatedAt.toISOString()}`,
    "---",
    "",
    entry.body,
  ].join("\n");
}

function textMarkdown(text: LibraryText): string {
  return [
    "---",
    `title: ${JSON.stringify(text.title)}`,
    `form: ${text.form}`,
    `author: ${JSON.stringify(text.author)}`,
    `date: ${JSON.stringify(text.dateLine)}`,
    `status: ${text.status}`,
    "---",
    "",
    text.body,
  ].join("\n");
}

/** A backup of one world: world.json with everything, Markdown per page, and the map images. */
export async function buildExportZip(
  world: World,
  entries: Entry[],
  { eras = [], texts = [], questions = [], maps = [], pins = [] }: ExportExtras = {},
): Promise<Uint8Array> {
  const zip = new JSZip();
  const taken = new Set<string>();
  const name = (title: string) => {
    const slug = uniqueSlug(slugify(title), taken);
    taken.add(slug);
    return slug;
  };
  const mapFiles = maps.map((m) => ({
    ...m.info,
    file: `maps/${name(m.info.name)}.${m.info.mime.split("/")[1]}`,
  }));
  zip.file(
    "world.json",
    JSON.stringify(
      { world, eras, entries, texts, questions, maps: mapFiles, pins, exportedAt: new Date().toISOString() },
      null,
      2,
    ),
  );
  for (const entry of entries) {
    zip.file(`entries/${entry.kind}/${entry.slug}.md`, entryMarkdown(entry, eras));
  }
  for (const text of texts) zip.file(`library/${name(text.title)}.md`, textMarkdown(text));
  maps.forEach((m, i) => zip.file(mapFiles[i].file, m.image));
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

export function exportFilename(worldSlug: string, now = new Date()): string {
  return `${worldSlug}-${now.toISOString().slice(0, 10)}.zip`;
}
