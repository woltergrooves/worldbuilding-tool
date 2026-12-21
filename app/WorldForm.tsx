"use client";

import { useActionState } from "react";
import { createWorldAction, type FormState } from "./actions/worlds";

export function WorldForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createWorldAction, {});
  return (
    <form action={action} className="stack">
      <label className="field">
        <span>Name</span>
        <input name="name" required maxLength={80} autoComplete="off" />
      </label>
      <label className="field">
        <span>Language of the lore</span>
        <select name="loreLanguage" defaultValue="en">
          <option value="en">English</option>
          <option value="nl">Nederlands</option>
        </select>
      </label>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn primary" disabled={pending}>
        {pending ? "Founding…" : "Found this world"}
      </button>
    </form>
  );
}
