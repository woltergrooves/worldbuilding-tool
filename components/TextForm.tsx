"use client";

import { ENTRY_STATUSES, type EntryStatus } from "@/lib/db/schema";
import { STATUS_LABEL } from "@/lib/labels";
import { BodyField } from "./BodyField";
import { useSubmit, type ActionState } from "./useSubmit";

export function TextForm({ action, cancelHref, initial, titles }: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  cancelHref: string;
  initial: { title: string; author: string; dateLine: string; status: EntryStatus; body: string };
  titles: string[];
}) {
  const { state, onSubmit, pending } = useSubmit(action);
  return (
    <form onSubmit={onSubmit} className="stack">
      <label className="field">
        <span>Title</span>
        <input name="title" defaultValue={initial.title} required maxLength={160} autoComplete="off" />
      </label>
      <div className="pair">
        <label className="field">
          <span>Author</span>
          <input name="author" defaultValue={initial.author} maxLength={160} autoComplete="off" />
        </label>
        <label className="field">
          <span>Date and place</span>
          <input name="dateLine" defaultValue={initial.dateLine} maxLength={160} autoComplete="off" />
        </label>
      </div>
      <label className="field">
        <span>Status</span>
        <select name="status" defaultValue={initial.status}>
          {ENTRY_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </label>
      <BodyField label="Text" initial={initial.body} titles={titles} />
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div className="row">
        <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <a className="btn quiet" href={cancelHref}>Cancel</a>
      </div>
    </form>
  );
}
