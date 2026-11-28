"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Download, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { bankPath, difficulties, reviewPath, type TemplateRecord } from "./bank-model";
import {
  generatePreviewAction,
  saveGeneratedBatchAction,
  type GeneratorPreviewItem,
  type GeneratorPreviewState,
  type SaveGeneratedState,
} from "./generator-actions";

function exportVariationsJson(items: GeneratorPreviewItem[]) {
  const payload = {
    schemaVersion: 1,
    questions: items.map((v) => ({
      grade: v.grade,
      language: "ta",
      category: v.categorySlug,
      topic: v.topicSlug,
      subtopic: v.subtopicSlug,
      difficulty: v.difficulty,
      question: v.text,
      options: v.options,
      correctAnswerIndex: v.correctAnswerIndex,
      explanation: v.explanation,
      sourceType: "generated",
      templateId: v.templateId,
      templateVersion: v.templateVersion,
      seed: v.seed,
      parameters: v.parameters,
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `generated-${items[0]?.templateId ?? "questions"}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function GeneratorWorkspace({
  templates,
  settings,
}: {
  templates: TemplateRecord[];
  settings: { auto_approve_generated: boolean; max_batch_size: number };
}) {
  const [previewState, previewAction, previewPending] = useActionState<GeneratorPreviewState, FormData>(generatePreviewAction, {});
  const [saveState, saveAction, savePending] = useActionState<SaveGeneratedState, FormData>(saveGeneratedBatchAction, {});
  const [removedIndices, setRemovedIndices] = useState<Record<number, boolean>>({});
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [grade, setGrade] = useState(4);
  const [difficulty, setDifficulty] = useState<keyof typeof difficulties>("easy");

  const enabledTemplates = useMemo(() => templates.filter((t) => t.enabled
    && t.grades.some((value) => value === grade) && t.difficulties.includes(difficulty)), [templates, grade, difficulty]);
  const categories = useMemo(
    () => Array.from(new Set(enabledTemplates.map((t) => t.category_slug))).sort(),
    [enabledTemplates],
  );
  const category = categories.includes(selectedCategory) ? selectedCategory : "";
  const inCategory = enabledTemplates.filter((t) => !category || t.category_slug === category);
  const topics = Array.from(new Set(inCategory.map((t) => t.topic_slug))).sort();
  const topic = topics.includes(selectedTopic) ? selectedTopic : "";
  const filteredTemplates = inCategory.filter((t) => !topic || t.topic_slug === topic);
  const template = filteredTemplates.some((t) => t.template_id === selectedTemplateId) ? selectedTemplateId : "";

  const visibleItems = useMemo(
    () => (previewState.items ?? []).filter((item) => !removedIndices[item.slotIndex]),
    [previewState.items, removedIndices],
  );
  const nonDuplicateItems = useMemo(
    () => visibleItems.filter((item) => !item.exactMatchBankId),
    [visibleItems],
  );

  return (
    <div className="admin-stack">
      <section className="admin-panel">
        <form action={previewAction} className="admin-form" onSubmit={() => setRemovedIndices({})}>
          <div className="admin-bank-fields">
            <label>
              Category filter
              <select
                name="category" value={category}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedTopic("");
                  setSelectedTemplateId("");
                }}
              >
                <option value="">All categories ({enabledTemplates.length} templates)</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </label>

            <label>Topic filter
              <select name="topic" value={topic} onChange={(event) => {
                setSelectedTopic(event.target.value);
                setSelectedTemplateId("");
              }}>
                <option value="">All topics</option>
                {topics.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>

            <label>
              Template
              <select
                name="templateId"
                value={template}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
              >
                <option value="">All matching templates ({filteredTemplates.length})</option>
                {filteredTemplates.map((t) => (
                  <option key={`${t.template_id}-${t.version}`} value={t.template_id}>
                    {t.name} (v{t.version} · {t.approval_status})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Grade
              <select name="grade" value={grade} onChange={(event) => setGrade(Number(event.target.value))} required>
                <option value="4">Grade 4</option>
                <option value="5">Grade 5</option>
              </select>
            </label>

            <label>
              Difficulty
              <select name="difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)} required>
                {Object.entries(difficulties).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </label>

            <label>
              Count
              <select name="count" defaultValue="25" required>
                {[25, 50, 100, 250, 500]
                  .filter((n) => n <= settings.max_batch_size)
                  .map((n) => (
                    <option key={n} value={n}>{n} variations</option>
                  ))}
              </select>
            </label>

            <label>
              Optional seed (for exact reproduction)
              <input name="seed" placeholder="e.g. term1-batch-01" maxLength={120} />
            </label>
          </div>

          {previewState.error && <p className="admin-error" role="alert">{previewState.error}</p>}
          <button className="admin-button" type="submit" disabled={previewPending || savePending || filteredTemplates.length === 0}>
            <Sparkles size={18} aria-hidden />
            {previewPending ? "Generating..." : "Generate & preview"}
          </button>
        </form>
      </section>

      {previewState.items && (
        <section className="admin-panel" aria-live="polite">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
            <div>
              <h2>Generated preview ({visibleItems.length} shown · Seed: {previewState.baseSeed})</h2>
              {previewState.shortfallReason && (
                <p className="admin-error">{previewState.shortfallReason}</p>
              )}
            </div>
            <div className="admin-bank-toolbar">
              <button
                type="button"
                className="admin-button secondary-action"
                disabled={visibleItems.length === 0}
                onClick={() => exportVariationsJson(visibleItems)}
              >
                <Download size={17} aria-hidden />Export JSON
              </button>
            </div>
          </div>

          <form action={saveAction} className="admin-form" style={{ marginTop: "1rem" }}>
            <input type="hidden" name="batchToken" value={previewState.batchToken ?? ""} />
            <input type="hidden" name="templateId" value={previewState.templateId ?? ""} />
            <input type="hidden" name="templateVersion" value={String(previewState.templateVersion ?? 1)} />
            <input type="hidden" name="grade" value={String(previewState.grade ?? 4)} />
            <input type="hidden" name="difficulty" value={previewState.difficulty ?? "medium"} />
            <input type="hidden" name="baseSeed" value={previewState.baseSeed ?? ""} />
            <input type="hidden" name="requestedCount" value={String(previewState.requestedCount ?? 25)} />

            {nonDuplicateItems.map((item) => (
              <input key={item.slotIndex} type="hidden" name="variationPayload" value={JSON.stringify({
                templateId: item.templateId, templateVersion: item.templateVersion, seed: item.seed, normalizedHash: item.normalizedHash,
              })} />
            ))}

            {saveState.error && <p className="admin-error" role="alert">{saveState.error}</p>}
            <button className="admin-button" type="submit" disabled={savePending || previewPending || nonDuplicateItems.length === 0}>
              {savePending
                ? "Saving..."
                : `Save ${nonDuplicateItems.length} unique variation(s) as pending review`}
            </button>
          </form>

          <div className="admin-stack" style={{ marginTop: "1rem" }}>
            {visibleItems.map((item) => (
              <article key={item.slotIndex} className="admin-bank-details" style={{ padding: "0.9rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <strong>#{item.slotIndex + 1} · Grade {item.grade} · {difficulties[item.difficulty]} · {item.templateId}</strong>
                  <div className="admin-bank-toolbar">
                    {item.exactMatchBankId ? (
                      <span className="admin-badge" data-tone="gold">
                        Duplicate in bank (<Link href={`${bankPath}/${item.exactMatchBankId}`}>Open</Link>)
                      </span>
                    ) : item.nearMatches.length > 0 ? (
                      <span className="admin-badge" data-tone="gold">
                        <AlertTriangle size={14} aria-hidden /> Near match warning
                      </span>
                    ) : (
                      <span className="admin-badge" data-tone="green">Unique</span>
                    )}
                    <form action={previewAction}>
                      <button type="submit" name="replaceSlot" value={item.slotIndex}
                        className="admin-button secondary-action" disabled={previewPending || savePending}
                        aria-label={`Regenerate variation ${item.slotIndex + 1}`}>
                        <RefreshCw size={15} aria-hidden />Regenerate
                      </button>
                    </form>
                    <button
                      type="button"
                      className="admin-button secondary-action"
                      onClick={() => setRemovedIndices((prev) => ({ ...prev, [item.slotIndex]: true }))}
                      aria-label={`Remove variation ${item.slotIndex + 1}`}
                    >
                      <Trash2 size={15} aria-hidden />Remove
                    </button>
                  </div>
                </div>
                <div className="admin-bank-preview" style={{ marginTop: "0.5rem" }}>
                  <p lang="ta-LK">{item.text}</p>
                  <ol lang="ta-LK" className="admin-bank-options">
                    {item.options.map((opt, idx) => (
                      <li key={idx} data-correct={item.correct === idx + 1}>
                        {opt} {item.correct === idx + 1 && <span lang="en">(Correct)</span>}
                      </li>
                    ))}
                  </ol>
                  <p lang="ta-LK"><strong>Explanation:</strong> {item.explanation}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {saveState.batch && (
        <section className="admin-panel" aria-live="polite">
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <CheckCircle2 size={20} aria-hidden />
            Generation batch {saveState.batch.status}
          </h2>
          <div className="admin-bank-toolbar">
            <span className="admin-badge" data-tone="green">Saved: {saveState.batch.saved_count}</span>
            <span className="admin-badge" data-tone="gold">Duplicates skipped: {saveState.batch.duplicate_count}</span>
            <span className="admin-badge">Errors: {saveState.batch.error_count}</span>
            <span className="admin-badge">
              Status: {saveState.batch.auto_approved ? "Approved" : "Pending review"}
            </span>
          </div>
          <p style={{ marginTop: "0.75rem" }}>
            <Link href={reviewPath} className="admin-button secondary-action">Open Review Queue</Link>
          </p>
        </section>
      )}
    </div>
  );
}
