import Link from "next/link";
import { Download } from "lucide-react";
import { bankDetail, bankTaxonomy } from "@/features/admin/bank-data";
import { bankPath, difficulties, questionSources, questionStatuses } from "@/features/admin/bank-model";
import { BankArchiveForm, BankQuestionEditor, BankQuestionPreview, BankReviewPanel } from "@/features/admin/bank-question";
import { pageSize, readPage } from "@/features/admin/data";
import { Badge, dateLabel, Header, Pagination, queryLink, Table, type Filters } from "@/features/admin/ui";

export default async function BankQuestionPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Filters>;
}) {
  const [{ id }, filters] = await Promise.all([params, searchParams]);
  const page = Math.min(readPage(filters.page), 40_001);
  const question = await bankDetail(id, page);
  const taxonomy = question.status === "archived" ? null : await bankTaxonomy();
  const classification = [question.category_name, question.topic_name, question.subtopic_name].filter(Boolean).join(" › ");

  return (
    <>
      <Header title="Question details" back={{ href: bankPath, label: "Question Bank" }} action={
        <a href={queryLink(`${bankPath}/export`, { id })} className="admin-button secondary-action"><Download size={17} aria-hidden />Export question</a>
      } />
      {filters.saved === "1" && <p className="admin-notice success" role="status">Question saved.</p>}
      <div className="admin-two-columns">
        <section className="admin-panel">
          <h2>Student preview</h2>
          <BankQuestionPreview question={question} />
        </section>
        <section className="admin-panel">
          <h2>Question details</h2>
          <dl className="admin-bank-meta">
            <dt>Status</dt><dd><Badge>{questionStatuses[question.status]}</Badge></dd>
            <dt>Grade</dt><dd>{question.grade}</dd>
            <dt>Category and topic</dt><dd>{classification ? <span lang="ta-LK">{classification}</span> : "Unclassified"}</dd>
            <dt>Difficulty</dt><dd>{question.difficulty ? difficulties[question.difficulty] : "Unclassified"}</dd>
            <dt>Source</dt><dd>{questionSources[question.source]}</dd>
            {question.source_reference && <><dt>Source reference</dt><dd>{question.source_reference}</dd></>}
            {question.source_permission && <><dt>Usage permissions</dt><dd>{question.source_permission}</dd></>}
            {question.template_id && <><dt>Template</dt><dd>{question.template_id} · Version {question.template_version}</dd></>}
            <dt>Version</dt><dd>{question.version}</dd>
            {question.status === "approved" && <><dt>Approved version ID</dt><dd><code>{question.version_id}</code></dd></>}
            {question.rejection_reason && <><dt>Rejection reason</dt><dd className="admin-error">{question.rejection_reason}</dd></>}
            <dt>Registered</dt><dd>{dateLabel(question.created_at)}</dd>
            <dt>Updated</dt><dd>{dateLabel(question.updated_at)}</dd>
          </dl>
          <BankReviewPanel key={`review-${question.updated_at}`} question={question} />
          <BankArchiveForm key={question.updated_at} question={question} />
        </section>
      </div>
      {(question.replacement_flags?.length ?? 0) > 0 && (
        <section className="admin-panel">
          <h2>Upcoming quizzes needing replacement</h2>
          <p className="admin-error">
            This question is linked to upcoming/draft quizzes while not approved. Replace it in those quizzes before publication:
          </p>
          <ul>
            {question.replacement_flags!.map((flag) => (
              <li key={flag.quiz_id}>
                <Link href={`/admin/quizzes/${flag.quiz_id}`}>
                  Grade {flag.grade_id} · {dateLabel(flag.quiz_date)}
                </Link> — {flag.reason}
              </li>
            ))}
          </ul>
        </section>
      )}
      {taxonomy && <section className="admin-panel">
        <details className="admin-bank-details" style={{ marginBottom: 0 }}>
          <summary>Edit question (creates new draft version)</summary>
          <div className="admin-bank-fields" style={{ gridTemplateColumns: "1fr" }}>
            {question.status === "approved" && (
              <p className="admin-muted" style={{ margin: 0 }}>
                Saving changes creates a new draft version (v{question.version + 1}) that requires re-review and re-approval. Existing published quizzes keep v{question.version}.
              </p>
            )}
            <BankQuestionEditor key={question.version_id} question={question} taxonomy={taxonomy} />
          </div>
        </details>
      </section>}
      <section className="admin-panel">
        <details className="admin-bank-details" style={{ marginBottom: 0 }}>
          <summary>Review audit history ({question.review_history?.length ?? 0})</summary>
          <div className="admin-bank-fields" style={{ gridTemplateColumns: "1fr" }}>
            <Table label="Review audit history" headings={["Date", "Version", "Action", "Transition", "Verified", "Reason"]}>
              {(question.review_history ?? []).map((entry) => (
                <tr key={entry.id}>
                  <td>{dateLabel(entry.created_at)}</td>
                  <td>v{entry.version}</td>
                  <td>{entry.action}</td>
                  <td>{entry.from_status ? `${questionStatuses[entry.from_status]} → ` : ""}{questionStatuses[entry.to_status]}</td>
                  <td>{entry.factual_verified ? "Yes" : "No"}</td>
                  <td>{entry.reason ?? "—"}</td>
                </tr>
              ))}
              {(question.review_history?.length ?? 0) === 0 && (
                <tr><td className="admin-empty" colSpan={6}>No review audit entries recorded yet.</td></tr>
              )}
            </Table>
          </div>
        </details>
      </section>
      <section className="admin-panel">
        <h2>Quiz usage history</h2>
        <p className="admin-muted">
          {question.published_count} published · {question.scheduled_count} scheduled
          {question.last_published_date && ` · Last published ${dateLabel(question.last_published_date)}`}
        </p>
        <Table label="Quiz usage history" headings={["Quiz date", "Grade", "Position", "Status", ""]}>
          {question.usage.slice(0, pageSize).map((usage) => (
            <tr key={usage.quiz_id}>
              <th scope="row">{dateLabel(usage.quiz_date)}</th><td>{usage.grade_id}</td><td>{usage.position}</td>
              <td><Badge>{usage.state === "published" ? "Published" : usage.state === "scheduled" ? "Scheduled" : "Draft"}</Badge></td>
              <td><Link href={`/admin/quizzes/${usage.quiz_id}`} className="admin-back">Open quiz</Link></td>
            </tr>
          ))}
          {question.usage.length === 0 && <tr><td className="admin-empty" colSpan={5}>No quiz usage on this page.</td></tr>}
        </Table>
        <Pagination path={`${bankPath}/${id}`} page={page} next={question.usage.length > pageSize} filters={{}} />
      </section>
    </>
  );
}
