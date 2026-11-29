"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Play, ShieldAlert, ShieldCheck } from "lucide-react";
import type { TemplateRecord } from "./bank-model";
import { updateTemplateAction, type TemplateActionState } from "./generator-actions";
import { Badge, dateLabel } from "./ui";

function TemplateCard({ template }: { template: TemplateRecord }) {
  const [state, formAction, pending] = useActionState<TemplateActionState, FormData>(updateTemplateAction, {});
  const [revokeOpen, setRevokeOpen] = useState(false);

  return (
    <article className="admin-panel">
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
        <div>
          <h3 style={{ margin: 0 }}>{template.name}</h3>
          <p className="admin-muted" style={{ margin: "0.25rem 0 0" }}>
            <code>{template.template_id}</code> · v{template.version} · {template.category_slug} / {template.topic_slug}
            {template.subtopic_slug ? ` / ${template.subtopic_slug}` : ""} · Grades {template.grades.join(", ")} ·{" "}
            {template.difficulties.join(", ")}
          </p>
        </div>
        <div className="admin-bank-toolbar">
          <Badge tone={template.approval_status === "approved" ? "green" : template.approval_status === "revoked" ? "gold" : "muted"}>
            {template.approval_status}
          </Badge>
          <Badge tone={template.enabled ? "green" : "muted"}>
            {template.enabled ? "Enabled" : "Disabled"}
          </Badge>
          <span className="admin-badge">Generated: {template.generated_count}</span>
          <span className="admin-badge">Published: {template.published_count}</span>
        </div>
      </div>

      {template.revocation_reason && (
        <p className="admin-error" style={{ marginTop: "0.5rem" }}>
          Revocation reason: {template.revocation_reason}
        </p>
      )}

      <details className="admin-bank-details" style={{ marginTop: "0.75rem" }}>
        <summary>Actions, sample preview, config &amp; history ({template.audit_history.length})</summary>
        <div className="admin-bank-fields" style={{ gridTemplateColumns: "1fr", padding: "0.9rem" }}>
          <div className="admin-bank-toolbar" style={{ marginBottom: 0 }}>
            <form action={formAction}>
              <input type="hidden" name="templateId" value={template.template_id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value="sample" />
              <button className="admin-button secondary-action" type="submit" disabled={pending}>
                <Play size={15} aria-hidden />Sample preview
              </button>
            </form>

            <form action={formAction}>
              <input type="hidden" name="templateId" value={template.template_id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value="multiseed" />
              <button className="admin-button secondary-action" type="submit" disabled={pending}>
                <CheckCircle2 size={15} aria-hidden />Multiseed test (5 seeds)
              </button>
            </form>

            <form action={formAction}>
              <input type="hidden" name="templateId" value={template.template_id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value={template.enabled ? "disable" : "enable"} />
              <button className="admin-button secondary-action" type="submit" disabled={pending}>
                {template.enabled ? "Disable" : "Enable"}
              </button>
            </form>

            {template.approval_status !== "approved" ? (
              <form action={formAction} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                <input type="hidden" name="templateId" value={template.template_id} />
                <input type="hidden" name="version" value={template.version} />
                <input type="hidden" name="action" value="approve" />
                <label className="admin-check">
                  <input type="checkbox" name="teacherReviewed" required />Teacher reviewed sample answers and syllabus fit
                </label>
                <button className="admin-button" type="submit" disabled={pending}>
                  <ShieldCheck size={15} aria-hidden />Approve v{template.version}
                </button>
              </form>
            ) : (
              <button type="button" className="admin-button secondary-action" onClick={() => setRevokeOpen((v) => !v)}>
                <ShieldAlert size={15} aria-hidden />Revoke approval
              </button>
            )}
          </div>

          {revokeOpen && template.approval_status === "approved" && (
            <form action={formAction} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input type="hidden" name="templateId" value={template.template_id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value="revoke" />
              <input name="reason" required maxLength={500} placeholder="Reason for revoking template approval" style={{ flex: "1 1 260px" }} />
              <button className="admin-button secondary-action" type="submit" disabled={pending}>Confirm revoke</button>
            </form>
          )}

          {template.template_id === "math-add-two-digit" && (
            <form action={formAction} className="admin-form">
              <input type="hidden" name="templateId" value={template.template_id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value="save_config" />
              <label>
                Scale configuration (minScale and maxScale, integers from 1 to 10)
                <textarea name="config" rows={2} defaultValue={JSON.stringify(template.config ?? {})} />
              </label>
              <button className="admin-button secondary-action" type="submit" disabled={pending}>Save configuration</button>
            </form>
          )}

          {template.audit_history.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: "1.1rem" }}>
              {template.audit_history.map((h) => (
                <li key={h.id}>
                  {dateLabel(h.created_at)} — <strong>{h.action}</strong>{h.reason ? `: ${h.reason}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      {state.error && <p className="admin-error" role="alert">{state.error}</p>}
      {state.message && <p className="admin-notice success" role="status">{state.message}</p>}

      {state.multiseedReport && (
        <p className="admin-muted" style={{ marginTop: "0.5rem" }}>
          Seeds tested: {state.multiseedReport.seedsTested} · Total variations: {state.multiseedReport.totalGenerated} ·
          Deterministic reproduction: {state.multiseedReport.deterministicMatch ? "Pass" : "Fail"} ·
          All valid: {state.multiseedReport.allValid ? "Pass" : "Fail"}
        </p>
      )}

      {state.samples && state.samples.length > 0 && (
        <div className="admin-bank-preview" style={{ marginTop: "0.75rem" }}>
          {state.samples.map((s) => (
            <div key={s.slotIndex} style={{ marginBottom: "0.75rem" }}>
              <p lang="ta-LK"><strong>Sample {s.slotIndex + 1}:</strong> {s.text}</p>
              <ol lang="ta-LK" className="admin-bank-options">
                {s.options.map((opt, idx) => (
                  <li key={idx} data-correct={s.correct === idx + 1}>{opt}</li>
                ))}
              </ol>
              <p lang="ta-LK" className="admin-muted">{s.explanation}</p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export function TemplatesWorkspace({
  templates,
  inventory,
}: {
  templates: TemplateRecord[];
  inventory: { totalTemplates: number; byGrade: Record<4 | 5, number>; byDifficulty: Record<string, number> };
}) {
  return (
    <div className="admin-stack">
      <section className="admin-panel">
        <div className="admin-bank-toolbar">
          <span className="admin-badge" data-tone="green">Registry templates: {inventory.totalTemplates}</span>
          <span className="admin-badge">Grade 4 coverage: {inventory.byGrade[4]}</span>
          <span className="admin-badge">Grade 5 coverage: {inventory.byGrade[5]}</span>
          <span className="admin-badge">Easy {inventory.byDifficulty.easy} · Medium {inventory.byDifficulty.medium} · Hard {inventory.byDifficulty.hard}</span>
          <span className="admin-badge">
            Generated questions enter pending review.
          </span>
        </div>
      </section>

      {templates.map((t) => (
        <TemplateCard key={`${t.template_id}-${t.version}`} template={t} />
      ))}
    </div>
  );
}
