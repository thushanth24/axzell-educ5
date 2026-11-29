"use client";

import { useActionState } from "react";
import type { TaxonomyTopic } from "@/lib/question-bank/validation";
import { saveQuizSettingsAction, type OpsActionState } from "./ops-actions";

export type QuizSettingRow = {
  grade_id: 4 | 5;
  question_count: number;
  category_allocations: Record<string, number>;
  difficulty_allocations: Record<string, number>;
  topic_minimums: Record<string, number>;
  topic_cap: number;
  template_cap: number;
  template_cooldown_days: number;
  allow_reuse: boolean;
  advance_window_days: number;
  publication_time: string;
  timezone: string;
  automation_enabled: boolean;
  fallback_policy: "strict" | "allow_same_grade_approved";
  low_stock_threshold: number;
  replenishment_threshold: number;
  critical_threshold: number;
  revision: number;
};

export function QuizSettingsForm({ setting, topics }: { setting: QuizSettingRow; topics: TaxonomyTopic[] }) {
  const [state, action, pending] = useActionState<OpsActionState, FormData>(saveQuizSettingsAction, {});
  return (
    <section className="admin-panel">
      <h2>Grade {setting.grade_id} settings (Revision {setting.revision})</h2>
      <form action={action} className="admin-form">
        <input type="hidden" name="grade" value={setting.grade_id} />
        <div className="admin-bank-fields">
          <label>
            Questions per day
            <input name="questionCount" type="number" min={5} max={50} defaultValue={setting.question_count} required />
          </label>
          <label>
            Advance coverage window (days)
            <input name="advanceWindowDays" type="number" min={1} max={90} defaultValue={setting.advance_window_days} required />
          </label>
          <label>
            Publication time
            <input name="publicationTime" type="time" step={1} defaultValue={setting.publication_time} required />
          </label>
          <label>Publication time zone<input name="timezone" defaultValue={setting.timezone} maxLength={100} required /></label>
          <label>
            Fallback policy
            <select name="fallbackPolicy" defaultValue={setting.fallback_policy}>
              <option value="allow_same_grade_approved">Allow same-grade approved fallback</option>
              <option value="strict">Strict allocations only</option>
            </select>
          </label>
        </div>

        <details className="admin-bank-details">
          <summary>Category allocations (must sum to question count)</summary>
          <div className="admin-bank-fields">
            <label>Mathematics<input name="alloc_mathematics" type="number" min={0} max={50} defaultValue={setting.category_allocations.mathematics ?? 8} /></label>
            <label>IQ &amp; Logical Reasoning<input name="alloc_logical_reasoning" type="number" min={0} max={50} defaultValue={setting.category_allocations["logical-reasoning"] ?? 7} /></label>
            <label>Environment<input name="alloc_environment" type="number" min={0} max={50} defaultValue={setting.category_allocations.environment ?? 5} /></label>
            <label>Tamil Language<input name="alloc_tamil_language" type="number" min={0} max={50} defaultValue={setting.category_allocations["tamil-language"] ?? 3} /></label>
            <label>General Knowledge<input name="alloc_general_knowledge" type="number" min={0} max={50} defaultValue={setting.category_allocations["general-knowledge"] ?? 2} /></label>
          </div>
        </details>

        <details className="admin-bank-details">
          <summary>Difficulty allocations &amp; diversity caps</summary>
          <div className="admin-bank-fields">
            <label>Easy<input name="diff_easy" type="number" min={0} max={50} defaultValue={setting.difficulty_allocations.easy ?? 10} /></label>
            <label>Medium<input name="diff_medium" type="number" min={0} max={50} defaultValue={setting.difficulty_allocations.medium ?? 10} /></label>
            <label>Hard<input name="diff_hard" type="number" min={0} max={50} defaultValue={setting.difficulty_allocations.hard ?? 5} /></label>
            <label>Max per topic<input name="topicCap" type="number" min={1} max={50} defaultValue={setting.topic_cap} /></label>
            <label>Max per template<input name="templateCap" type="number" min={1} max={50} defaultValue={setting.template_cap} /></label>
            <label>Template cooldown (days)<input name="cooldownDays" type="number" min={0} max={90} defaultValue={setting.template_cooldown_days} /></label>
          </div>
        </details>

        <details className="admin-bank-details">
          <summary>Optional topic minimums</summary>
          <div className="admin-bank-fields">
            {topics.filter((topic) => topic.active && topic.grades.includes(setting.grade_id)).map((topic) => (
              <label key={topic.id}>
                <span lang="ta-LK">{topic.name_ta}</span>
                <input name={`topic_${topic.id}`} type="number" min={0} max={50} defaultValue={setting.topic_minimums[topic.id] || ""} />
              </label>
            ))}
          </div>
        </details>

        <h3>Availability thresholds</h3>
        <div className="admin-bank-fields">
          <label>Low stock (&lt;)<input name="lowStock" type="number" min={0} defaultValue={setting.low_stock_threshold} /></label>
          <label>Replenishment (&lt;)<input name="replenishment" type="number" min={0} defaultValue={setting.replenishment_threshold} /></label>
          <label>Critical (&lt;)<input name="critical" type="number" min={0} defaultValue={setting.critical_threshold} /></label>
        </div>

        <label className="admin-check">
          <input type="checkbox" name="automationEnabled" defaultChecked={setting.automation_enabled} />
          Enable automatic advance quiz preparation
        </label>
        <label className="admin-check">
          <input type="checkbox" name="allowReuse" defaultChecked={setting.allow_reuse} />
          Allow reusing previously published questions (off by default)
        </label>

        {state.error && <p className="admin-error" role="alert">{state.error}</p>}
        {state.message && <p className="admin-notice success" role="status">{state.message}</p>}
        <button className="admin-button" type="submit" disabled={pending}>
          {pending ? "Saving..." : `Save Grade ${setting.grade_id} settings`}
        </button>
      </form>
    </section>
  );
}
