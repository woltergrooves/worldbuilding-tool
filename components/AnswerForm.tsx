"use client";

import { useState } from "react";
import { ENTRY_KINDS } from "@/lib/db/schema";
import { KIND_LABEL } from "@/lib/labels";
import { BodyField } from "./BodyField";
import { useSubmit, type ActionState } from "./useSubmit";

export function AnswerForm({ action, entries, about, titles }: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  entries: { id: string; title: string }[];
  /** The entry the question was asked about: the natural home for the answer. */
  about: string | null;
  titles: string[];
}) {
  const { state, onSubmit, pending } = useSubmit(action);
  const [target, setTarget] = useState(about ?? "new");
  return (
    <form onSubmit={onSubmit} className="stack">
      <BodyField name="answer" label="Your answer" initial="" titles={titles} short />
      <label className="field">
        <span>Where it goes</span>
        <select name="target" value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="new">A new draft entry</option>
          {entries.map((e) => <option key={e.id} value={e.id}>Add to {e.title}</option>)}
        </select>
      </label>
      {target === "new" ? (
        <div className="pair">
          <label className="field">
            <span>Title of the new entry</span>
            <input name="title" required maxLength={120} autoComplete="off" />
          </label>
          <label className="field">
            <span>Kind</span>
            <select name="kind" defaultValue="concept">
              {ENTRY_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </label>
        </div>
      ) : null}
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div><button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save answer"}</button></div>
    </form>
  );
}
