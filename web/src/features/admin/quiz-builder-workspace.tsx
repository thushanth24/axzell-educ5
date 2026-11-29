"use client";

import { useActionState, useState } from "react";
import { Sparkles, Wrench } from "lucide-react";
import Link from "next/link";
import { bankPath, builderPath, type BankRow } from "./bank-model";
import { autoBuildQuizAction, saveManagedQuizAction, type OpsActionState } from "./ops-actions";

type BuilderQuestion = Pick<BankRow, "id" | "text" | "category_name" | "topic_name" | "difficulty"> & { version?: number };
export type ManagedQuiz = { id: string; grade: 4 | 5; date: string; status: string; questions: BuilderQuestion[] };

export function QuizBuilderWorkspace({
  approvedQuestions,
  defaultDate,
  quiz,
  grade,
}: {
  approvedQuestions: BankRow[];
  defaultDate: string;
  quiz: ManagedQuiz | null;
  grade: 4 | 5;
}) {
  const [autoState, autoAction, autoPending] = useActionState<OpsActionState, FormData>(autoBuildQuizAction, {});
  const [manualState, manualAction, manualPending] = useActionState<OpsActionState, FormData>(saveManagedQuizAction, {});
  const [selected, setSelected] = useState<BuilderQuestion[]>(quiz?.questions ?? []);
  const selectedIds = selected.map((row) => row.id);
  const locked = quiz?.status === "published" || quiz?.status === "cancelled";
  const savedId = manualState.data?.quiz_id ?? autoState.data?.quiz_id;
  const categoryCounts = new Map<string, number>();
  const difficultyCounts = new Map<string, number>();
  for (const question of selected) {
    const category = question.category_name ?? "Uncategorized";
    const difficulty = question.difficulty ?? "Unspecified";
    categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
    difficultyCounts.set(difficulty, (difficultyCounts.get(difficulty) ?? 0) + 1);
  }

  function toggleQuestion(question: BuilderQuestion) {
    setSelected((prev) => prev.some((row) => row.id === question.id) ? prev.filter((row) => row.id !== question.id) : [...prev, question]);
  }

  function move(index: number, step: number) {
    setSelected((previous) => {
      const reordered = previous.slice();
      const [question] = reordered.splice(index, 1);
      reordered.splice(index + step, 0, question);
      return reordered;
    });
  }

  return (
    <div className="admin-stack">
      {!quiz && <section className="admin-panel">
        <h2>Automatic quiz builder</h2>
        <p className="admin-muted">
          Deterministically selects approved, unreserved questions matching your Grade 4 / Grade 5 allocations and reserves them atomically.
        </p>
        <form action={autoAction} className="admin-form">
          <div className="admin-bank-fields">
            <label>
              Grade
              <select name="grade" defaultValue={grade}>
                <option value="4">Grade 4</option>
                <option value="5">Grade 5</option>
              </select>
            </label>
            <label>
              Colombo quiz date
              <input name="quizDate" type="date" defaultValue={defaultDate} required />
            </label>
          </div>
          <label className="admin-check">
            <input type="checkbox" name="allowFallback" />
            Allow same-grade approved fallback if a category is short
          </label>
          {autoState.error && <p className="admin-error" role="alert">{autoState.error}</p>}
          {autoState.message && <p className="admin-notice success" role="status">{autoState.message}</p>}
          <button className="admin-button" type="submit" disabled={autoPending}>
            <Sparkles size={17} aria-hidden />{autoPending ? "Building..." : "Auto-build & reserve quiz"}
          </button>
        </form>
      </section>}

      <section className="admin-panel">
        <details className="admin-bank-details" style={{ marginBottom: 0 }}>
          <summary>Manual quiz builder (select approved questions)</summary>
          <div className="admin-bank-fields" style={{ gridTemplateColumns: "1fr" }}>
            <form action={manualAction} className="admin-form">
          <input type="hidden" name="quizId" value={quiz?.id ?? ""} />
          <input type="hidden" name="bankIds" value={selectedIds.join(",")} />
          <div className="admin-bank-fields">
            <input type="hidden" name="grade" value={grade} />
            <label>
              Colombo quiz date
              <input name="quizDate" type="date" defaultValue={defaultDate} readOnly={Boolean(quiz)} required />
            </label>
            <label>
              Action
              <select name="action" defaultValue="save_draft" disabled={locked}>
                <option value="save_draft">Save draft</option>
                <option value="mark_ready">Mark ready</option>
                <option value="schedule">Schedule for publication</option>
                <option value="publish">Publish immediately</option>
              </select>
            </label>
          </div>

          <p className="admin-muted">Selected: {selectedIds.length} approved question(s) for Grade {grade}</p>
          {selected.length > 0 && <>
            <p>Categories. {[...categoryCounts].map(([category, count]) => `${category} (${count})`).join(" · ")}</p>
            <p>Difficulty. {[...difficultyCounts].map(([difficulty, count]) => `${difficulty} (${count})`).join(" · ")}</p>
          </>}
          <ol>
            {selected.map((question, index) => (
              <li key={question.id}>
                <span lang="ta-LK">{question.text}</span>
                {question.version && <span> (v{question.version})</span>}
                {" "}<Link href={`${bankPath}/${question.id}`} target="_blank">Preview</Link>
                {!locked && <>
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0}>Move up</button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === selected.length - 1}>Move down</button>
                  <button type="button" onClick={() => toggleQuestion(question)}>Remove</button>
                </>}
              </li>
            ))}
          </ol>
          {!locked && <div className="admin-table">
            <table aria-label="Approved questions for manual selection">
              <thead>
                <tr>
                  <th scope="col">Select</th>
                  <th scope="col">Category &amp; topic</th>
                  <th scope="col">Question</th>
                </tr>
              </thead>
              <tbody>
                {approvedQuestions.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(q.id)}
                        onChange={() => toggleQuestion(q)}
                        aria-label={`Select question ${q.id}`}
                      />
                    </td>
                    <td lang="ta-LK">{[q.category_name, q.topic_name].filter(Boolean).join(" › ") || "—"}</td>
                    <td lang="ta-LK">{q.text}</td>
                  </tr>
                ))}
                {approvedQuestions.length === 0 && (
                  <tr><td colSpan={3} className="admin-empty">No approved Grade {grade} questions available.</td></tr>
                )}
              </tbody>
            </table>
          </div>}

          {manualState.error && <p className="admin-error" role="alert">{manualState.error}</p>}
          {manualState.message && <p className="admin-notice success" role="status">{manualState.message}</p>}
          {typeof savedId === "string" && <Link href={`${builderPath}?id=${savedId}`}>Open saved quiz</Link>}
          {!locked && <button className="admin-button" type="submit" disabled={manualPending || selectedIds.length === 0}>
            <Wrench size={17} aria-hidden />{manualPending ? "Saving..." : "Save managed quiz"}
          </button>}
        </form>
          </div>
        </details>
      </section>
    </div>
  );
}
