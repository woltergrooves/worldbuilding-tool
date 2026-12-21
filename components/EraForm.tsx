"use client";

import { useSubmit, type ActionState } from "./useSubmit";

export function EraForm({ action, initial, submit }: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: { name: string; abbreviation: string; countsDown: boolean };
  submit: string;
}) {
  const { state, onSubmit, pending } = useSubmit(action);
  return (
    // A new key after each save empties the form for the next era.
    <form key={state.done ?? 0} onSubmit={onSubmit} className="stack">
      <div className="pair">
        <label className="field">
          <span>Name</span>
          <input name="name" defaultValue={initial?.name} required maxLength={80} placeholder="After Varn" autoComplete="off" />
        </label>
        <label className="field">
          <span>Short form</span>
          <input name="abbreviation" defaultValue={initial?.abbreviation} required maxLength={12} placeholder="AV" autoComplete="off" />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" name="countsDown" defaultChecked={initial?.countsDown} />
        <span>Years count down, like BC</span>
      </label>
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div>
        <button className="btn primary" disabled={pending}>{pending ? "Saving…" : submit}</button>
      </div>
    </form>
  );
}
