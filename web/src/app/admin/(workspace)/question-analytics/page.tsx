import Link from "next/link";
import { bankPath } from "@/features/admin/bank-model";
import { adminRead, readGrade } from "@/features/admin/data";
import { ResolveQuestionReportButton } from "@/features/admin/ops-triggers";
import { Badge, dateLabel, GradeSelect, Header, picked, Table, type Filters } from "@/features/admin/ui";

type AnalyticsData = {
  submissions: { total_attempts: number; average_percentage: number | null };
  by_grade: { grade_id: 4 | 5; attempts: number; average_percentage: number | null }[];
  by_category_topic: { grade_id: 4 | 5; category: string; topic: string | null; selections: number; correct_rate: number }[];
  daily_participation: { quiz_date: string; grade_id: 4 | 5; attempts: number; average_percentage: number }[];
  question_stats: {
    bank_id: string;
    question_id: string;
    version: number;
    grade_id: 4 | 5;
    official_difficulty: string | null;
    text: string;
    attempts: number;
    correct_selections: number;
    correct_rate: number;
    quiz_uses: number;
    options: { text: string; selections: number }[];
    flag_for_review: boolean;
  }[];
  open_reports: { id: string; quiz_id: string; question_id: string; version: number; reason: string; created_at: string; text: string }[];
  most_reported: { question_id: string; version: number; text: string; reports: number }[];
};

export default async function QuestionAnalyticsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const grade = readGrade(picked(params.grade));
  const requestedMinimum = Number(picked(params.sample));
  const sampleMinimum = Number.isInteger(requestedMinimum) && requestedMinimum >= 1 && requestedMinimum <= 10000 ? requestedMinimum : 20;
  const rawSort = picked(params.sort);
  const sort = rawSort === "easiest" || rawSort === "hardest" ? rawSort : "most_selected";
  const data = await adminRead<AnalyticsData>("admin_quiz_analytics", { p_grade: grade, p_sample_min: sampleMinimum, p_sort: sort });

  return (
    <>
      <Header
        title="Question Analytics"
        description="Aggregate Scholarship Quiz submitted-attempt metrics, empirical difficulty flags, and student question reports."
      />
      <section className="admin-panel">
        <h2>Submitted attempts by date</h2>
        <Table label="Submitted attempts in the last 30 days" headings={["Colombo date", "Grade", "Attempts", "Average score"]}>
          {data.daily_participation.map((day) => (
            <tr key={`${day.quiz_date}:${day.grade_id}`}>
              <td>{dateLabel(day.quiz_date)}</td><td>{day.grade_id}</td><td>{day.attempts}</td><td>{day.average_percentage}%</td>
            </tr>
          ))}
          {data.daily_participation.length === 0 && <tr><td colSpan={4} className="admin-empty">No submissions recorded in the last 30 days.</td></tr>}
        </Table>
      </section>

      <section className="admin-panel">
        <form className="admin-filters" action="/admin/question-analytics">
          <label>Grade<GradeSelect value={grade ?? ""} all /></label>
          <label>Minimum selections for review<input name="sample" type="number" min={1} max={10000} defaultValue={sampleMinimum} /></label>
          <label>Sort questions<select name="sort" defaultValue={sort}><option value="most_selected">Most selected</option><option value="easiest">Easiest</option><option value="hardest">Hardest</option></select></label>
          <button type="submit" className="admin-button secondary-action">Filter</button>
        </form>
        <div className="admin-bank-toolbar">
          <span className="admin-badge">Submitted attempts: {data.submissions.total_attempts}</span>
          <span className="admin-badge" data-tone="green">
            Average score: {data.submissions.average_percentage ?? "—"}%
          </span>
          {data.by_grade.map((g) => (
            <span key={g.grade_id} className="admin-badge">
              Grade {g.grade_id}: {g.attempts} attempts ({g.average_percentage ?? "—"}%)
            </span>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <h2>Category and topic performance</h2>
        <Table label="Category and topic performance" headings={["Grade", "Category", "Topic", "Selections", "Correct %"]}>
          {data.by_category_topic.map((row) => (
            <tr key={`${row.grade_id}:${row.category}:${row.topic}`}>
              <td>{row.grade_id}</td><td>{row.category}</td><td>{row.topic || "—"}</td>
              <td>{row.selections}</td><td>{row.correct_rate}%</td>
            </tr>
          ))}
          {data.by_category_topic.length === 0 && <tr><td colSpan={5} className="admin-empty">No selections recorded yet.</td></tr>}
        </Table>
      </section>

      <section className="admin-panel">
        <h2>Question performance</h2>
        <Table label="Question performance" headings={["Grade", "Question", "Official", "Selections", "Correct %", "Published quizzes", "Review"]}>
          {data.question_stats.map((qs) => (
            <tr key={qs.question_id}>
              <td>{qs.grade_id}</td>
              <td>
                <Link lang="ta-LK" href={`${bankPath}/${qs.bank_id}`}>{qs.text}</Link> (v{qs.version})
                <details>
                  <summary>Option selections</summary>
                  <ul>{qs.options.map((option, index) => <li key={index}><span lang="ta-LK">{option.text}</span> ({option.selections})</li>)}</ul>
                </details>
              </td>
              <td>{qs.official_difficulty ?? "—"}</td>
              <td>{qs.attempts}</td>
              <td>{qs.correct_rate}%</td>
              <td>{qs.quiz_uses}</td>
              <td>{qs.flag_for_review ? <Badge tone="gold">Flagged</Badge> : "—"}</td>
            </tr>
          ))}
          {data.question_stats.length === 0 && (
            <tr><td colSpan={7} className="admin-empty">No questions meet the selected criteria.</td></tr>
          )}
        </Table>
      </section>

      <section className="admin-panel">
        <h2>Open question reports</h2>
        <Table label="Open question reports" headings={["Date", "Version", "Question", "Reason", "Action"]}>
          {data.open_reports.map((r) => (
            <tr key={r.id}>
              <td>{dateLabel(r.created_at)}</td>
              <td>v{r.version}</td>
              <td lang="ta-LK">{r.text}</td>
              <td>{r.reason}</td>
              <td><ResolveQuestionReportButton reportId={r.id} /></td>
            </tr>
          ))}
          {data.open_reports.length === 0 && <tr><td colSpan={5} className="admin-empty">No open question reports.</td></tr>}
        </Table>
        {data.most_reported.length > 0 && <details>
          <summary>Most reported question versions</summary>
          <ul>{data.most_reported.map((row) => <li key={row.question_id}><span lang="ta-LK">{row.text}</span> (v{row.version}, {row.reports} reports)</li>)}</ul>
        </details>}
      </section>
    </>
  );
}
