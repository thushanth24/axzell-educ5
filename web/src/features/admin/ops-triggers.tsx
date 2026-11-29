"use client";

import { useActionState } from "react";
import { Play, RefreshCw } from "lucide-react";
import { replenishCategoryAction } from "./generator-actions";
import {
  cancelQuizAction,
  correctPublishedQuizAction,
  evaluateAlertsAction,
  resolveAlertAction,
  resolveQuestionReportAction,
  runAutomationAction,
  type OpsActionState,
} from "./ops-actions";

export function AutomationTriggerForm() {
  const [state, action, pending] = useActionState<OpsActionState, FormData>(runAutomationAction, {});
  return (
    <form action={action} style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
      <input type="hidden" name="days" value="30" />
      <button className="admin-button" type="submit" disabled={pending}>
        <Play size={16} aria-hidden />{pending ? "Running..." : "Prepare next 30 days"}
      </button>
      {state.message && <span className="admin-muted" role="status">{state.message}</span>}
      {state.error && <span className="admin-error" role="alert">{state.error}</span>}
    </form>
  );
}

export function CancelQuizButton({ quizId }: { quizId: string }) {
  const [state, action, pending] = useActionState<OpsActionState, FormData>(cancelQuizAction, {});
  return (
    <form action={action} onSubmit={(event) => {
      if (!window.confirm("Cancel this quiz and release its reservations?")) event.preventDefault();
    }} style={{ display: "inline-flex", gap: "0.35rem", alignItems: "center" }}>
      <input type="hidden" name="quizId" value={quizId} />
      <input type="hidden" name="reason" value="Cancelled from calendar" />
      <button className="admin-button secondary-action" type="submit" disabled={pending}>
        Cancel
      </button>
      {state.error && <span className="admin-error">{state.error}</span>}
    </form>
  );
}

export function ResolveQuestionReportButton({ reportId }: { reportId: string }) {
  const [state, action, pending] = useActionState<OpsActionState, FormData>(resolveQuestionReportAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="reportId" value={reportId} />
      <button className="admin-button secondary-action" disabled={pending} type="submit">Resolve report</button>
      {state.error && <p className="admin-error" role="alert">{state.error}</p>}
    </form>
  );
}

export function EvaluateAlertsButton() {
  const [state, action, pending] = useActionState<OpsActionState, FormData>(evaluateAlertsAction, {});
  return (
    <form action={action} style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
      <button className="admin-button secondary-action" type="submit" disabled={pending}>
        <RefreshCw size={16} aria-hidden />{pending ? "Checking..." : "Evaluate alerts"}
      </button>
      {state.message && <span className="admin-muted">{state.message}</span>}
    </form>
  );
}

export function ResolveAlertButton({ alertId }: { alertId: string }) {
  const [, action, pending] = useActionState<OpsActionState, FormData>(resolveAlertAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="alertId" value={alertId} />
      <button className="admin-button secondary-action" type="submit" disabled={pending}>Resolve</button>
    </form>
  );
}

export function ReplenishCategoryForm({ grade, category }: { grade: number; category: string }) {
  const [state, action, pending] = useActionState(replenishCategoryAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="grade" value={grade} />
      <input type="hidden" name="category" value={category} />
      <select name="difficulty" defaultValue="medium" aria-label="Replenishment difficulty">
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
      </select>
      <button className="admin-button secondary-action" type="submit" disabled={pending}>Generate for review</button>
      {state.error && <p className="admin-error" role="alert">{state.error}</p>}
      {state.message && <p role="status">{state.message}</p>}
    </form>
  );
}

export function PublishedCorrectionForm({ quizId }: { quizId: string }) {
  const [state, action, pending] = useActionState<OpsActionState, FormData>(correctPublishedQuizAction, {});
  return (
    <details className="admin-bank-details">
      <summary>Exceptional audited correction</summary>
      <form action={action} onSubmit={(event) => {
        if (!window.confirm("Apply this audited correction to the published quiz?")) event.preventDefault();
      }} className="admin-form" style={{ paddingTop: "0.5rem" }}>
        <input type="hidden" name="quizId" value={quizId} />
        <div className="admin-bank-fields">
          <label>Position (1-50)<input name="position" type="number" min={1} max={50} required /></label>
          <label>Replacement approved Bank ID<input name="newBankId" required placeholder="UUID" /></label>
          <label>Audit reason<input name="reason" required maxLength={500} /></label>
        </div>
        {state.error && <p className="admin-error" role="alert">{state.error}</p>}
        {state.message && <p className="admin-notice success" role="status">{state.message}</p>}
        <button className="admin-button secondary-action" type="submit" disabled={pending}>Apply audited correction</button>
      </form>
    </details>
  );
}
