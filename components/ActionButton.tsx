"use client";

import { useSubmit, type ActionState } from "./useSubmit";

/** A button that runs one server action, says that it is busy, and shows what went wrong. */
export function ActionButton({
  action,
  children,
  busy,
  confirm: question,
  className = "btn",
  hint,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  busy: string;
  confirm?: string;
  className?: string;
  hint?: string;
}) {
  const { state, onSubmit, pending } = useSubmit(action);
  return (
    <form
      className="action"
      onSubmit={(e) => {
        if (question && !confirm(question)) e.preventDefault();
        else onSubmit(e);
      }}
    >
      <button className={className} disabled={pending} aria-busy={pending}>
        {pending ? busy : children}
      </button>
      {pending && hint ? <p className="hint">{hint}</p> : null}
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
