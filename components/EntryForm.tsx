"use client";

import { useActionState } from "react";
import { ENTRY_KINDS, ENTRY_STATUSES, type EntryKind, type EntryStatus } from "@/lib/db/schema";
import { KIND_LABEL, STATUS_LABEL } from "@/lib/labels";

export type EntryFormState = { error?: string };

export function EntryForm({
  action,
  cancelHref,
  initial,
}: {
  action: (prev: EntryFormState, formData: FormData) => Promise<EntryFormState>;
  cancelHref: string;
  initial: { title: string; kind: EntryKind; status: EntryStatus; body: string };
}) {
  const [state, formAction, pending] = useActionState<EntryFormState, FormData>(action, {});
  return (
    <form action={formAction} className="stack">
      <label className="field">
        <span>Title</span>
        <input name="title" defaultValue={initial.title} required maxLength={120} autoComplete="off" />
      </label>
      <div className="row">
        <label className="field" style={{ flex: 1, minWidth: "9rem" }}>
          <span>Kind</span>
          <select name="kind" defaultValue={initial.kind}>
            {ENTRY_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="field" style={{ flex: 1, minWidth: "9rem" }}>
          <span>Status</span>
          <select name="status" defaultValue={initial.status}>
            {ENTRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Text</span>
        <textarea name="body" defaultValue={initial.body} />
      </label>
      <p className="hint">
        Link to another entry with [[Its Title]] or [[Its Title|other words]]. Markdown works:
        **bold**, *italic*, # headings, &gt; quotes.
      </p>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="row">
        <button className="btn primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <a className="btn quiet" href={cancelHref}>
          Cancel
        </a>
      </div>
    </form>
  );
}
