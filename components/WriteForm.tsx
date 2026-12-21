"use client";

import { TEXT_FORMS } from "@/lib/db/schema";
import { FORM_LABEL } from "@/lib/labels";
import { useSubmit, type ActionState } from "./useSubmit";

export function WriteForm({ action, subjects, subject }: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  subjects: { id: string; title: string }[];
  subject: string;
}) {
  const { state, onSubmit, pending } = useSubmit(action);
  return (
    <form onSubmit={onSubmit} className="stack">
      <label className="field">
        <span>What kind of text</span>
        <select name="form" defaultValue="chronicle">
          {TEXT_FORMS.map((f) => (
            <option key={f} value={f}>{FORM_LABEL[f]}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>About</span>
        <select name="subject" defaultValue={subject}>
          <option value="">Surprise me</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Anything you want in it (optional)</span>
        <textarea name="brief" className="short" maxLength={1000} placeholder="A priest who has lost his faith writes to his brother" />
      </label>
      <fieldset className="choice">
        <legend>Length</legend>
        <label className="check"><input type="radio" name="length" value="short" defaultChecked /><span>Short, a page</span></label>
        <label className="check"><input type="radio" name="length" value="long" /><span>Long, three or four pages</span></label>
      </fieldset>
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div>
        <button className="btn primary" disabled={pending} aria-busy={pending}>
          {pending ? "Writing…" : "Write it"}
        </button>
      </div>
      {pending ? <p className="hint">A long text can take a minute. It is kept in your Library even if you leave this page.</p> : null}
    </form>
  );
}
