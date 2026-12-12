"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";

export type AdminFormState = { error?: string; success?: string };

export function ActionForm({ action, children, className }: {
  action: (state: AdminFormState, data: FormData) => Promise<AdminFormState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(form, submitter);
    startTransition(() => dispatch(data));
  }

  return (
    <form action={dispatch} onSubmit={submit} className={className} aria-busy={pending}>
      <fieldset className="admin-form-fields" disabled={pending}>{children}</fieldset>
      <div className="admin-form-feedback" aria-live="polite">
        {pending ? <p role="status">Working…</p> : state.error ? <p className="admin-notice error" role="alert">{state.error}</p>
          : state.success && <p className="admin-notice success" role="status">{state.success}</p>}
      </div>
    </form>
  );
}
