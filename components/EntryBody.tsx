import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { parseLinks, toMarkdownLinks } from "@/lib/links";

const MISSING = "#missing:";

/** Markdown with [[wiki links]]: existing entries are linked, missing ones are red. */
export function EntryBody({
  body,
  worldSlug,
  existingSlugs,
}: {
  body: string;
  worldSlug: string;
  existingSlugs: Set<string>;
}) {
  const targets = new Map(parseLinks(body).map((l) => [l.slug, l.target]));
  const markdown = toMarkdownLinks(body, (slug) =>
    existingSlugs.has(slug) ? `/w/${worldSlug}/e/${slug}` : null,
  );
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children }) {
            if (href?.startsWith(MISSING)) {
              const slug = href.slice(MISSING.length);
              const title = encodeURIComponent(targets.get(slug) ?? slug);
              return (
                <a
                  className="missing"
                  href={`/w/${worldSlug}/new?title=${title}`}
                  title="Not written yet — tap to create"
                >
                  {children}
                </a>
              );
            }
            return <a href={href}>{children}</a>;
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
