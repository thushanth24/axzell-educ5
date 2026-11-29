"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import {
  bulkReviewQuestions,
  transitionBankQuestion,
  type BulkReviewState,
  type TransitionResult,
} from "./bank-actions";
import {
  bankPath,
  difficulties,
  questionSources,
  questionStatuses,
  type ReviewQueueItem,
} from "./bank-model";
import { Badge, dateLabel } from "./ui";

function RowQuickActions({ item }: { item: ReviewQueueItem }) {
  const [state, formAction, pending] = useActionState<TransitionResult, FormData>(transitionBankQuestion, {});
  const [rejectOpen, setRejectOpen] = useState(false);

  return (
    <div style={{ marginTop: "0.75rem", display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
      {item.status === "pending_review" && (
        <>
          <form action={formAction} style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="version" value={item.version_id} />
            <input type="hidden" name="expected" value={item.updated_at} />
            <input type="hidden" name="action" value="approve" />
            <input type="hidden" name="returnTo" value="queue" />
            <label className="admin-check" style={{ fontSize: "0.9rem" }}>
              <input type="checkbox" name="factualVerified" required />
              Factually &amp; educationally verified
            </label>
            <button className="admin-button" type="submit" disabled={pending}>
              <ShieldCheck size={16} aria-hidden />Approve
            </button>
          </form>

          <button
            type="button"
            className="admin-button secondary-action"
            onClick={() => setRejectOpen((v) => !v)}
          >
            <XCircle size={16} aria-hidden />Reject
          </button>
        </>
      )}

      {(item.status === "draft" || item.status === "rejected") && (
        <form action={formAction} style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="version" value={item.version_id} />
          <input type="hidden" name="expected" value={item.updated_at} />
          <input type="hidden" name="action" value="submit_for_review" />
          <input type="hidden" name="returnTo" value="queue" />
          <button className="admin-button secondary-action" type="submit" disabled={pending}>
            Submit for review
          </button>
        </form>
      )}

      <Link href={`${bankPath}/${item.id}`} className="admin-back">
        Edit / full history
      </Link>

      {rejectOpen && item.status === "pending_review" && (
        <form action={formAction} style={{ width: "100%", display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="version" value={item.version_id} />
          <input type="hidden" name="expected" value={item.updated_at} />
          <input type="hidden" name="action" value="reject" />
          <input type="hidden" name="returnTo" value="queue" />
          <input
            name="reason"
            required
            maxLength={500}
            placeholder="Reason for rejection (factual error, unclear Tamil, wrong option, etc.)"
            style={{ flex: "1 1 260px" }}
          />
          <button className="admin-button secondary-action" type="submit" disabled={pending}>
            Confirm reject
          </button>
        </form>
      )}

      {state.error && <p className="admin-error" role="alert" style={{ width: "100%" }}>{state.error}</p>}
    </div>
  );
}

export function ReviewQueueWorkspace({ items }: { items: ReviewQueueItem[] }) {
  const [bulkState, bulkAction, bulkPending] = useActionState<BulkReviewState, FormData>(bulkReviewQuestions, {});
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [batchAction, setBatchAction] = useState<"approve" | "reject" | "submit_for_review" | "archive">("approve");

  const selectedCount = useMemo(
    () => items.filter((item) => selectedIds[item.id]).length,
    [items, selectedIds],
  );

  function selectAll(checked: boolean) {
    const next: Record<string, boolean> = {};
    for (const item of items) next[item.id] = checked;
    setSelectedIds(next);
  }

  return (
    <div className="admin-stack">
      <form action={bulkAction} className="admin-panel">
        <div className="admin-bank-toolbar">
          <button type="button" className="admin-button secondary-action" onClick={() => selectAll(true)}>
            Select all ({items.length})
          </button>
          <button type="button" className="admin-button secondary-action" onClick={() => selectAll(false)}>
            Deselect all
          </button>
          <span className="admin-muted">Selected: {selectedCount}</span>
        </div>

        <div className="admin-bank-fields" style={{ marginTop: "0.75rem" }}>
          <label>
            Batch action
            <select
              name="action"
              value={batchAction}
              onChange={(e) => setBatchAction(e.target.value as typeof batchAction)}
            >
              <option value="approve">Approve selected</option>
              <option value="reject">Reject selected</option>
              <option value="submit_for_review">Submit selected for review</option>
              <option value="archive">Archive selected</option>
            </select>
          </label>

          {batchAction === "approve" && (
            <label className="admin-check">
              <input type="checkbox" name="factualVerified" required />
              I confirm all selected questions are factually and educationally accurate.
            </label>
          )}

          {batchAction === "reject" && (
            <label>
              Rejection reason (applied to all selected)
              <input name="reason" required maxLength={500} placeholder="Enter rejection reason..." />
            </label>
          )}

          <button className="admin-button" type="submit" disabled={bulkPending || selectedCount === 0}>
            {bulkPending ? "Applying..." : `Apply to ${selectedCount} selected`}
          </button>
        </div>

        {items.map((item) =>
          selectedIds[item.id] ? (
            <input
              key={item.id}
              type="hidden"
              name="selectedItem"
              value={JSON.stringify({ id: item.id, version_id: item.version_id, updated_at: item.updated_at })}
            />
          ) : null,
        )}

        {bulkState.error && <p className="admin-error" role="alert">{bulkState.error}</p>}
        {bulkState.summary && (
          <div className="admin-bank-toolbar" style={{ marginTop: "0.75rem" }} role="status">
            <span className="admin-badge" data-tone="green">
              <CheckCircle2 size={14} aria-hidden /> Updated: {bulkState.summary.updated_count}
            </span>
            <span className="admin-badge" data-tone={bulkState.summary.conflict_count > 0 ? "gold" : "muted"}>
              Conflicts: {bulkState.summary.conflict_count}
            </span>
            <span className="admin-badge" data-tone={bulkState.summary.error_count > 0 ? "gold" : "muted"}>
              Errors: {bulkState.summary.error_count}
            </span>
          </div>
        )}
      </form>

      {items.map((item) => (
        <article key={`${item.id}-${item.version_id}`} className="admin-panel">
          <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <label className="admin-check">
              <input
                type="checkbox"
                checked={Boolean(selectedIds[item.id])}
                onChange={(e) => setSelectedIds((prev) => ({ ...prev, [item.id]: e.target.checked }))}
              />
              <strong>Grade {item.grade} · v{item.version}</strong>
            </label>
            <div className="admin-bank-toolbar">
              <Badge tone={item.status === "approved" ? "green" : item.status === "pending_review" ? "gold" : "muted"}>
                {questionStatuses[item.status]}
              </Badge>
              <span className="admin-badge">{questionSources[item.source]}</span>
              {item.difficulty && <span className="admin-badge">{difficulties[item.difficulty]}</span>}
              <span className="admin-muted">{dateLabel(item.updated_at)}</span>
            </div>
          </div>

          <p className="admin-muted" style={{ marginTop: "0.35rem" }}>
            {[item.category_name, item.topic_name, item.subtopic_name].filter(Boolean).join(" › ") || "Unclassified"}
            {item.import_batch_id && ` · Import batch ${item.import_batch_id.slice(0, 8)}`}
            {item.generation_batch_id && ` · Generation batch ${item.generation_batch_id.slice(0, 8)}`}
            {item.template_id && ` · Template ${item.template_id} v${item.template_version ?? 1}`}
          </p>

          <div className="admin-bank-preview" style={{ marginTop: "0.75rem" }}>
            <p lang="ta-LK" style={{ margin: 0, fontWeight: 600 }}>{item.text}</p>
            <details className="admin-bank-details">
              <summary>Preview choices &amp; explanation</summary>
              <div className="admin-bank-fields" style={{ gridTemplateColumns: "1fr" }}>
                {item.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="admin-bank-image" src={item.image_url} alt={item.image_alt ?? ""} loading="lazy" referrerPolicy="no-referrer" />
                )}
                <ol lang="ta-LK" className="admin-bank-options">
                  {item.options.map((opt, idx) => (
                    <li key={idx} data-correct={item.correct === idx + 1}>
                      {opt ?? <span lang="en">Missing option</span>} {item.correct === idx + 1 && <span lang="en">(Correct)</span>}
                    </li>
                  ))}
                </ol>
                {item.explanation && (
                  <p lang="ta-LK" style={{ margin: 0 }}><strong>Explanation:</strong> {item.explanation}</p>
                )}
                {(item.source_reference || item.source_permission) && (
                  <p className="admin-muted" style={{ margin: 0 }}>
                    Source: {item.source_reference ?? "—"} · Permission: {item.source_permission ?? "—"}
                  </p>
                )}
              </div>
            </details>
          </div>

          {item.rejection_reason && (
            <p className="admin-error" style={{ marginTop: "0.35rem" }}>
              Rejection reason: {item.rejection_reason}
            </p>
          )}

          {item.near_matches.length > 0 && (
            <div style={{ marginTop: "0.5rem" }}>
              <strong style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <AlertTriangle size={15} aria-hidden /> Possible near-duplicate(s):
              </strong>
              <ul style={{ margin: "0.25rem 0 0", paddingLeft: "1.1rem" }}>
                {item.near_matches.map((m) => (
                  <li key={m.bank_id} lang="ta-LK">
                    {Math.round(m.similarity * 100)}% similar:{" "}
                    <Link href={`${bankPath}/${m.bank_id}`}>{m.text}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <RowQuickActions item={item} />
        </article>
      ))}

      {items.length === 0 && (
        <section className="admin-panel">
          <p className="admin-empty">No questions match these review queue filters.</p>
        </section>
      )}
    </div>
  );
}
