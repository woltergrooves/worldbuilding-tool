import type { Entry, Era } from "./db/schema";

export type Dated = Pick<Entry, "eraId" | "year" | "endEraId" | "endYear">;
type Point = { eraId: string | null; year: number | null };

/** Order of two years in the world's own calendar. Undated points sort last. */
export function compareYears(a: Point, b: Point, eras: Era[]): number {
  const [ka, kb] = [sortKey(a, eras), sortKey(b, eras)];
  if (!ka || !kb) return ka ? -1 : kb ? 1 : 0;
  return ka[0] - kb[0] || ka[1] - kb[1];
}

function sortKey(p: Point, eras: Era[]): [number, number] | null {
  const era = eras.find((e) => e.id === p.eraId);
  if (!era || p.year === null) return null;
  return [era.position, era.countsDown ? -p.year : p.year];
}

export function formatYear(p: Point, eras: Era[]): string | null {
  const era = eras.find((e) => e.id === p.eraId);
  if (!era || p.year === null) return null;
  return `${p.year} ${era.abbreviation}`;
}

/** "342 NV", "300–342 NV" or "12 VV – 40 NV"; null when undated. */
export function formatDate(d: Dated, eras: Era[]): string | null {
  const start = formatYear(d, eras);
  if (!start) return null;
  const end = formatYear({ eraId: d.endEraId, year: d.endYear }, eras);
  if (!end || end === start) return start;
  return d.eraId === d.endEraId ? `${d.year}–${end}` : `${start} – ${end}`;
}

/** Dated entries grouped per era, in calendar order. */
export function buildTimeline<T extends Dated & { title: string }>(
  entries: T[],
  eras: Era[],
): { era: Era; items: T[] }[] {
  return [...eras]
    .sort((a, b) => a.position - b.position)
    .map((era) => ({
      era,
      items: entries
        .filter((e) => e.eraId === era.id && e.year !== null)
        .sort((a, b) => compareYears(a, b, eras) || a.title.localeCompare(b.title)),
    }))
    .filter((g) => g.items.length > 0);
}

const NO_DATE: Dated = { eraId: null, year: null, endEraId: null, endYear: null };

/** Read the date fields of an entry form. */
export function parseDateFields(formData: FormData, eras: Era[]): { error: string } | { date: Dated } {
  const read = (key: string) => String(formData.get(key) ?? "").trim();
  const start = parsePoint(read("eraId"), read("year"), eras);
  if ("error" in start) return start;
  const endYear = read("endYear");
  // Without a year the "until" era means nothing: people leave the select alone.
  const end = endYear
    ? parsePoint(read("endEraId") || read("eraId"), endYear, eras)
    : { eraId: null, year: null };
  if ("error" in end) return end;
  if (start.year === null) {
    if (end.year !== null) return { error: "Give a start year before an end year" };
    return { date: NO_DATE };
  }
  if (end.year !== null && compareYears(end, start, eras) < 0) {
    return { error: "The end year comes before the start year" };
  }
  return { date: { eraId: start.eraId, year: start.year, endEraId: end.eraId, endYear: end.year } };
}

function parsePoint(eraId: string, year: string, eras: Era[]): { error: string } | Point {
  if (!year) return { eraId: null, year: null };
  if (!/^\d{1,7}$/.test(year)) return { error: "A year is a whole number, like 342" };
  if (!eras.some((e) => e.id === eraId)) return { error: "Choose an era for the year" };
  return { eraId, year: Number(year) };
}
