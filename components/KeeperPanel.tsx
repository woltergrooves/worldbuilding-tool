import Link from "next/link";
import type { Check } from "@/lib/db/schema";
import { ActionButton } from "./ActionButton";
import type { ActionState } from "./useSubmit";

/** The Keeper: compares this page with canon when asked, and shows its latest report. */
export function KeeperPanel({
  check,
  updatedAt,
  action,
  hrefs,
}: {
  check: Check | null;
  updatedAt: Date;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Canon title → page. */
  hrefs: Map<string, string>;
}) {
  const stale = check !== null && check.checkedAt < updatedAt;
  return (
    <section className="panel keeper">
      <h2>The Keeper</h2>
      {check === null ? (
        <p className="muted">Compare this page with everything you made canon.</p>
      ) : check.findings.length === 0 ? (
        <p className="all-clear">Nothing here clashes with canon.</p>
      ) : (
        <ul className="findings">
          {check.findings.map((f, i) => (
            <li key={i} className={f.severity}>
              <strong>{f.severity === "contradiction" ? "Cannot both be true" : "Needs an explanation"}</strong>
              <p>{f.claim}</p>
              <p>{f.conflict}</p>
              {f.sources.length > 0 ? (
                <p className="sources">
                  See{" "}
                  {f.sources.map((s, j) => (
                    <span key={s}>
                      {j > 0 ? ", " : ""}
                      {hrefs.has(s) ? <Link href={hrefs.get(s)!}>{s}</Link> : s}
                    </span>
                  ))}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {stale ? <p className="hint">This page has changed since that check.</p> : null}
      <ActionButton action={action} busy="Comparing with canon…">
        {check ? "Check again" : "Check against canon"}
      </ActionButton>
    </section>
  );
}
