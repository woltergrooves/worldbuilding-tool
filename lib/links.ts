import { slugify } from "./slug";

export type WikiLink = { target: string; label: string; slug: string };

// [[Target]] or [[Target|label]]
const LINK = /\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]/g;

/** Links in order of first appearance, de-duplicated by slug. */
export function parseLinks(body: string): WikiLink[] {
  const seen = new Set<string>();
  const out: WikiLink[] = [];
  for (const m of body.matchAll(LINK)) {
    const target = m[1].trim();
    if (!target) continue;
    const slug = slugify(target);
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push({ target, label: (m[2] ?? "").trim() || target, slug });
  }
  return out;
}

/** Point every link to `oldTitle` (matched by slug) at `newTitle`, keeping labels. */
export function rewriteLinks(body: string, oldTitle: string, newTitle: string): string {
  const oldSlug = slugify(oldTitle);
  return body.replace(LINK, (whole, rawTarget: string, label?: string) => {
    const target = rawTarget.trim();
    if (!target || slugify(target) !== oldSlug) return whole;
    return label ? `[[${newTitle}|${label}]]` : `[[${newTitle}]]`;
  });
}

/** Replace wiki links with Markdown links; unresolved ones get `#missing:<slug>`. */
export function toMarkdownLinks(
  body: string,
  resolve: (slug: string) => string | null,
): string {
  return body.replace(LINK, (whole, rawTarget: string, rawLabel?: string) => {
    const target = rawTarget.trim();
    if (!target) return whole;
    const slug = slugify(target);
    const label = (rawLabel ?? "").trim() || target;
    return `[${label}](${resolve(slug) ?? `#missing:${slug}`})`;
  });
}
