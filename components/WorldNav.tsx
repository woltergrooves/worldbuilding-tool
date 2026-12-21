"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PARTS = [
  { path: "", label: "Codex", icon: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Zm0 13a3 3 0 0 1 3-3h10M9 8h5" },
  { path: "/timeline", label: "Timeline", icon: "M7 3v18M7 7h11M7 12h7M7 17h9" },
  { path: "/map", label: "Map", icon: "M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2V6Zm5-2v14m6-12v14" },
  { path: "/library", label: "Library", icon: "M5 4h3v16H5zM10 4h3v16h-3zM15.5 5l3-.8 3.4 14.9-3 .7z" },
  { path: "/questions", label: "Questions", icon: "M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3M12 18v.6" },
] as const;

export function WorldNav({ slug, openQuestions }: { slug: string; openQuestions: number }) {
  const pathname = usePathname();
  const base = `/w/${slug}`;
  const rest = pathname.slice(base.length);
  const active = PARTS.slice(1).find((p) => rest.startsWith(p.path))?.path ?? (rest.startsWith("/settings") ? null : "");
  return (
    <nav className="world-nav" aria-label="Parts of this world">
      {PARTS.map((p) => (
        <Link key={p.path} href={base + p.path} aria-current={active === p.path ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={p.icon} />
          </svg>
          <span>{p.label}</span>
          {p.path === "/questions" && openQuestions > 0 ? (
            <span className="count" aria-label={`${openQuestions} open`}>
              {openQuestions}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
