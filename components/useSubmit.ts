"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, type FormEvent } from "react";

export type ActionState = { error?: string; done?: number };
type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

const OFFLINE = "Could not reach the archive. What you typed is still here. Try again.";

/**
 * useActionState for forms with real writing in them. React empties a form after its
 * action, and a dropped connection would replace the page; here the words always stay.
 */
export function useSubmit(action: Action) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(async (prev, formData) => {
    try {
      return await action(prev, formData);
    } catch (error) {
      unstable_rethrow(error); // redirects travel as errors
      return { error: OFFLINE };
    }
  }, {});
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  };
  return { state, onSubmit, pending };
}
