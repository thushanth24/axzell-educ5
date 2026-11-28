"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Download, FileUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  bankPath,
  difficulties,
  topicLabel,
  type Taxonomy,
} from "./bank-model";
import {
  commitImportAction,
  dryRunImportAction,
  type CommitImportState,
  type DryRunRowPreview,
  type DryRunState,
} from "./import-actions";
import type { TaxonomyMappingEntry } from "@/lib/question-bank/validation";

function isDuplicate(row: DryRunRowPreview) {
  return row.duplicateInInputOfRow !== null || row.exactMatchBankId !== null || row.templateMatchBankId !== null;
}

function downloadValidationErrors(rows: DryRunRowPreview[], filename: string) {
  const issues = rows
    .filter((r) => !r.valid || isDuplicate(r) || r.nearMatches.length > 0)
    .map((r) => ({
      rowIndex: r.rowIndex,
      status: !r.valid
        ? "invalid"
        : isDuplicate(r)
          ? "duplicate"
          : "near_match_warning",
      errors: r.errors,
      duplicateInInputOfRow: r.duplicateInInputOfRow,
      exactMatchBankId: r.exactMatchBankId,
      templateMatchBankId: r.templateMatchBankId,
      nearMatches: r.nearMatches,
      question: r.text,
    }));

  const blob = new Blob([JSON.stringify({ filename, generatedAt: new Date().toISOString(), issues }, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "import-validation-report.json";
  link.click();
  URL.revokeObjectURL(url);
}

export function ImportWorkspace({
  taxonomy,
  limits,
}: {
  taxonomy: Taxonomy;
  limits: { maxBytes: number; maxRows: number; defaultThreshold: number };
}) {
  const source = useRef<File | string>("");
  const [jsonText, setJsonText] = useState("");
  const [filename, setFilename] = useState("");
  const [threshold, setThreshold] = useState(String(limits.defaultThreshold));
  const [mapping, setMapping] = useState<Record<string, TaxonomyMappingEntry>>({});
  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({});

  function attachSource(form: FormData) {
    if (typeof source.current === "string") form.set("jsonText", source.current);
    else form.set("jsonFile", source.current);
  }
  const [dryRunState, dryRunFormAction, dryRunPending] = useActionState<DryRunState, FormData>(async (_, form) => {
    if (!form.has("reuseSource")) {
      const file = form.get("jsonFile");
      const text = form.get("jsonText");
      source.current = file instanceof File && file.size ? file : typeof text === "string" ? text : "";
      // Send only the selected source when both fields have a value.
      form.delete("jsonFile");
      form.delete("jsonText");
      setSelectedRows({});
    }
    attachSource(form);
    return dryRunImportAction(form);
  }, {});
  const [commitState, commitFormAction, commitPending] = useActionState<CommitImportState, FormData>(async (_, form) => {
    attachSource(form);
    return commitImportAction(form);
  }, {});

  const rows = useMemo(() => dryRunState.rows ?? [], [dryRunState.rows]);
  const activeCategories = useMemo(() => taxonomy.categories.filter((c) => c.active), [taxonomy.categories]);

  const effectiveSelected = useMemo(() => {
    const map: Record<number, boolean> = {};
    for (const row of rows) {
      if (!row.selectable) {
        map[row.rowIndex] = false;
      } else if (Object.hasOwn(selectedRows, row.rowIndex)) {
        map[row.rowIndex] = selectedRows[row.rowIndex];
      } else {
        map[row.rowIndex] = true;
      }
    }
    return map;
  }, [rows, selectedRows]);

  const selectedCount = useMemo(
    () => Object.values(effectiveSelected).filter(Boolean).length,
    [effectiveSelected],
  );

  const hasIssuesToDownload = useMemo(
    () => rows.some((r) => !r.valid || isDuplicate(r) || r.nearMatches.length > 0),
    [rows],
  );

  function setAllSelectable(checked: boolean) {
    const next: Record<number, boolean> = {};
    for (const row of rows) {
      if (row.selectable) next[row.rowIndex] = checked;
    }
    setSelectedRows(next);
  }

  return (
    <div className="admin-stack">
      <section className="admin-panel">
        <div className="admin-bank-toolbar">
          <a className="admin-button secondary-action" href="/admin/question-import/sample">
            <Download size={17} aria-hidden />Download sample JSON
          </a>
          <a className="admin-button secondary-action" href="/admin/question-import/schema">
            <Download size={17} aria-hidden />Download JSON Schema v1
          </a>
        </div>

        <form action={dryRunFormAction} className="admin-form">
          <input type="hidden" name="taxonomyMapping" value={JSON.stringify(mapping)} />
          <div className="admin-bank-fields">
            <label>
              Upload JSON file (max {Math.round(limits.maxBytes / 1024)} KB, {limits.maxRows} rows)
              <input
                type="file"
                name="jsonFile"
                accept=".json,application/json"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) setFilename(file.name);
                }}
              />
            </label>
            <label>
              Batch label / filename
              <input
                name="filename"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="e.g. grade4-term1-import.json"
                maxLength={255}
              />
            </label>
            <label>
              Near-match similarity threshold (0.25 – 0.95)
              <input
                name="threshold"
                type="number"
                min={0.25}
                max={0.95}
                step={0.05}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
              />
            </label>
          </div>
          <label>
            Or paste JSON (schemaVersion: 1)
            <textarea
              name="jsonText"
              rows={8}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='{"schemaVersion": 1, "questions": [ ... ]}'
            />
          </label>
          {dryRunState.error && <p className="admin-error" role="alert">{dryRunState.error}</p>}
          <button className="admin-button" type="submit" disabled={dryRunPending || commitPending}>
            <FileUp size={18} aria-hidden />
            {dryRunPending ? "Validating..." : "Run dry-run validation"}
          </button>
        </form>
      </section>

      {dryRunState.summary && (
        <section className="admin-panel" aria-live="polite">
          <h2>Dry-run summary: {dryRunState.filename}</h2>
          <div className="admin-bank-toolbar">
            <span className="admin-badge">Total: {dryRunState.summary.total}</span>
            <span className="admin-badge" data-tone="green">Valid: {dryRunState.summary.valid}</span>
            <span className="admin-badge" data-tone={dryRunState.summary.invalid > 0 ? "gold" : "muted"}>
              Invalid: {dryRunState.summary.invalid}
            </span>
            <span className="admin-badge" data-tone={dryRunState.summary.exactDuplicates > 0 ? "gold" : "muted"}>
              Duplicates: {dryRunState.summary.exactDuplicates}
            </span>
            <span className="admin-badge" data-tone={dryRunState.summary.nearMatches > 0 ? "gold" : "muted"}>
              Near matches: {dryRunState.summary.nearMatches}
            </span>
          </div>

          {(dryRunState.unmappedGroups?.length ?? 0) > 0 && (
            <div className="admin-bank-details" style={{ marginTop: "1rem", padding: "1rem" }}>
              <h3>Taxonomy mapping required for {dryRunState.unmappedGroups!.length} group(s)</h3>
              <p className="admin-muted">
                Legacy exports or unclassified rows can be mapped to an active category and topic before re-validating.
              </p>
              <div className="admin-bank-fields">
                {dryRunState.unmappedGroups!.map((group) => {
                  const current = mapping[group.key] ?? { categoryId: "", topicId: "" };
                  const topicsForCategory = taxonomy.topics.filter(
                    (t) =>
                      t.category_id === current.categoryId
                      && t.active
                      && group.grades.every((g) => t.grades.includes(g)),
                  );
                  return (
                    <div key={group.key} className="admin-bank-fields" style={{ borderBottom: "1px solid var(--admin-border)", paddingBottom: "0.75rem" }}>
                      <strong>
                        {group.categorySlug || "Unclassified"} / {group.topicSlug || "—"}
                        {group.subtopicSlug ? ` / ${group.subtopicSlug}` : ""}
                      </strong>
                      <span className="admin-muted">
                        Rows: {group.rowIndices.map((idx) => idx + 1).join(", ")} (Grades: {group.grades.join(", ")})
                      </span>
                      <label>
                        Target category
                        <select
                          value={current.categoryId}
                          onChange={(e) =>
                            setMapping((prev) => ({
                              ...prev,
                              [group.key]: { categoryId: e.target.value, topicId: "" },
                            }))
                          }
                        >
                          <option value="">Choose category</option>
                          {activeCategories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name_ta}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Target topic
                        <select
                          value={current.topicId}
                          disabled={!current.categoryId}
                          onChange={(e) =>
                            setMapping((prev) => ({
                              ...prev,
                              [group.key]: { ...current, topicId: e.target.value },
                            }))
                          }
                        >
                          <option value="">Choose topic</option>
                          {topicsForCategory.map((t) => (
                            <option key={t.id} value={t.id}>{topicLabel(t, taxonomy.topics)}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  );
                })}
              </div>
              <form action={dryRunFormAction} style={{ marginTop: "0.75rem" }}>
                <input type="hidden" name="reuseSource" value="1" />
                <input type="hidden" name="filename" value={dryRunState.filename ?? ""} />
                <input type="hidden" name="threshold" value={String(dryRunState.threshold ?? limits.defaultThreshold)} />
                <input type="hidden" name="taxonomyMapping" value={JSON.stringify(mapping)} />
                <button className="admin-button secondary-action" type="submit" disabled={dryRunPending || commitPending}>
                  Apply mapping &amp; re-validate
                </button>
              </form>
            </div>
          )}

          <div className="admin-bank-toolbar" style={{ marginTop: "1rem" }}>
            <button type="button" className="admin-button secondary-action" onClick={() => setAllSelectable(true)}>
              Select all valid ({dryRunState.summary.selectable})
            </button>
            <button type="button" className="admin-button secondary-action" onClick={() => setAllSelectable(false)}>
              Deselect all
            </button>
            {hasIssuesToDownload && (
              <button
                type="button"
                className="admin-button secondary-action"
                onClick={() => downloadValidationErrors(rows, dryRunState.filename ?? "import.json")}
              >
                <Download size={17} aria-hidden />Download validation report
              </button>
            )}
          </div>

          <form action={commitFormAction} className="admin-form">
            <input type="hidden" name="confirmationToken" value={dryRunState.confirmationToken ?? ""} />
            <input type="hidden" name="filename" value={dryRunState.filename ?? ""} />
            <input type="hidden" name="threshold" value={String(dryRunState.threshold ?? limits.defaultThreshold)} />
            <input type="hidden" name="taxonomyMapping" value={JSON.stringify(dryRunState.taxonomyMapping ?? {})} />

            <div className="admin-table">
              <table aria-label="Import dry-run preview">
                <thead>
                  <tr>
                    <th scope="col">Import</th>
                    <th scope="col">#</th>
                    <th scope="col">Grade</th>
                    <th scope="col">Classification</th>
                    <th scope="col">Status</th>
                    <th scope="col">Question preview &amp; checks</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const duplicate = isDuplicate(row);
                    const checked = Boolean(effectiveSelected[row.rowIndex]);
                    return (
                      <tr key={row.rowIndex}>
                        <td>
                          <input
                            type="checkbox"
                            name="selectedRow"
                            value={row.rowIndex}
                            checked={checked}
                            disabled={!row.selectable}
                            aria-label={`Select row ${row.rowIndex + 1}`}
                            onChange={(e) =>
                              setSelectedRows((prev) => ({ ...prev, [row.rowIndex]: e.target.checked }))
                            }
                          />
                        </td>
                        <td>{row.rowIndex + 1}</td>
                        <td>{row.grade ?? "—"}</td>
                        <td>
                          {row.categoryName ? (
                            <span lang="ta-LK">
                              {[row.categoryName, row.topicName, row.subtopicName].filter(Boolean).join(" › ")}
                            </span>
                          ) : (
                            <span className="admin-muted">
                              {[row.rawCategory, row.rawTopic, row.rawSubtopic].filter(Boolean).join(" / ") || "Unclassified"}
                            </span>
                          )}
                        </td>
                        <td>
                          {!row.valid ? (
                            <span className="admin-badge" data-tone="gold">Invalid</span>
                          ) : duplicate ? (
                            <span className="admin-badge" data-tone="gold">Duplicate</span>
                          ) : row.nearMatches.length > 0 ? (
                            <span className="admin-badge" data-tone="gold">Near match</span>
                          ) : (
                            <span className="admin-badge" data-tone="green">Ready</span>
                          )}
                        </td>
                        <td>
                          {row.text && (
                            <details>
                              <summary lang="ta-LK">{row.text.slice(0, 140)}</summary>
                              <div className="admin-bank-preview" style={{ marginTop: "0.5rem" }}>
                                <p lang="ta-LK">{row.text}</p>
                                <p className="admin-muted">
                                  Difficulty: {row.difficulty ? difficulties[row.difficulty as keyof typeof difficulties] : "—"} ·
                                  JSON index: {row.correctZeroBased ?? "—"} (Option {row.correctOneBased ?? "—"})
                                </p>
                                <ol lang="ta-LK" className="admin-bank-options">
                                  {row.options.map((opt, idx) => (
                                    <li key={idx} data-correct={row.correctOneBased === idx + 1}>
                                      {opt} {row.correctOneBased === idx + 1 && <span lang="en">(Correct)</span>}
                                    </li>
                                  ))}
                                </ol>
                                {row.explanation && <p lang="ta-LK">{row.explanation}</p>}
                              </div>
                            </details>
                          )}
                          {row.errors.length > 0 && (
                            <ul className="admin-error" style={{ margin: "0.25rem 0 0", paddingLeft: "1.1rem" }}>
                              {row.errors.map((err, idx) => <li key={idx}>{err}</li>)}
                            </ul>
                          )}
                          {row.duplicateInInputOfRow !== null && (
                            <p className="admin-error">
                              Matches row #{row.duplicateInInputOfRow + 1} by content or template parameters.
                            </p>
                          )}
                          {row.exactMatchBankId && (
                            <p className="admin-error">
                              Exact match already in bank:{" "}
                              <Link href={`${bankPath}/${row.exactMatchBankId}`}>Open existing question</Link>
                            </p>
                          )}
                          {row.templateMatchBankId && (
                            <p className="admin-error">
                              These template parameters are already in the bank.{" "}
                              <Link href={`${bankPath}/${row.templateMatchBankId}`}>Open existing question</Link>
                            </p>
                          )}
                          {row.nearMatches.length > 0 && (
                            <div style={{ marginTop: "0.35rem" }}>
                              <strong style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                                <AlertTriangle size={14} aria-hidden /> Possible near matches:
                              </strong>
                              <ul style={{ margin: "0.2rem 0 0", paddingLeft: "1.1rem" }}>
                                {row.nearMatches.map((m, idx) => (
                                  <li key={idx} lang="ta-LK">
                                    {Math.round(m.similarity * 100)}% similar ({m.source === "input" ? `Row #${(m.matchRowIndex ?? 0) + 1}` : (
                                      <Link href={`${bankPath}/${m.bankId}`}>Bank question</Link>
                                    )}): {m.text}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {dryRunState.summary.selectable > 0 && (
              <div className="admin-bank-fields" style={{ marginTop: "1rem" }}>
                <label className="admin-check">
                  <input type="checkbox" name="confirm" required />
                  Confirm importing {selectedCount} selected question(s) as Pending review.
                </label>
                {commitState.error && <p className="admin-error" role="alert">{commitState.error}</p>}
                <button
                  className="admin-button"
                  type="submit"
                  disabled={commitPending || dryRunPending || selectedCount === 0}
                >
                  {commitPending ? "Importing..." : `Import ${selectedCount} selected questions`}
                </button>
              </div>
            )}
          </form>
        </section>
      )}

      {commitState.batch && (
        <section className="admin-panel" aria-live="polite">
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <CheckCircle2 size={20} aria-hidden />
            Import batch {commitState.batch.status}
          </h2>
          <div className="admin-bank-toolbar">
            <span className="admin-badge" data-tone="green">Imported: {commitState.batch.imported_count}</span>
            <span className="admin-badge" data-tone="gold">Duplicates skipped: {commitState.batch.duplicate_count}</span>
            <span className="admin-badge" data-tone="muted">Errors/Invalid skipped: {commitState.batch.error_count}</span>
          </div>
          <p style={{ marginTop: "0.75rem" }}>
            <Link href={`${bankPath}?status=pending_review`} className="admin-button secondary-action">
              View pending review questions in Question Bank
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}
