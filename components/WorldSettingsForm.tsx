"use client";

import type { LoreLanguage } from "@/lib/db/schema";
import { useSubmit, type ActionState } from "./useSubmit";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function WorldSettingsForm({ action, name, loreLanguage }: { action: Action; name: string; loreLanguage: LoreLanguage }) {
  const { state, onSubmit, pending } = useSubmit(action);
  return (
    <form onSubmit={onSubmit} className="stack">
      <label className="field">
        <span>Name</span>
        <input name="name" defaultValue={name} required maxLength={80} autoComplete="off" />
      </label>
      <label className="field">
        <span>Language the AI writes in</span>
        <select name="loreLanguage" defaultValue={loreLanguage}>
          <option value="en">English</option>
          <option value="nl">Nederlands</option>
        </select>
      </label>
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div className="row">
        <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        {state.done && !pending ? <span className="muted" role="status">Saved</span> : null}
      </div>
    </form>
  );
}

export function DeleteWorldForm({ action, name }: { action: Action; name: string }) {
  const { state, onSubmit, pending } = useSubmit(action);
  return (
    <form onSubmit={onSubmit} className="stack">
      <label className="field">
        <span>Type {name} to confirm</span>
        <input name="name" required autoComplete="off" />
      </label>
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div><button className="btn danger" disabled={pending}>{pending ? "Deleting…" : "Delete this world"}</button></div>
    </form>
  );
}
