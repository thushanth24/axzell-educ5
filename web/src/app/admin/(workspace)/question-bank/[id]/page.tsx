import Link from "next/link";
import { Download } from "lucide-react";
import { bankDetail, bankTaxonomy } from "@/features/admin/bank-data";
import { bankPath, difficulties, questionSources, questionStatuses } from "@/features/admin/bank-model";
import { BankArchiveForm, BankQuestionEditor, BankQuestionPreview } from "@/features/admin/bank-question";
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
            <dt>Registered</dt><dd>{dateLabel(question.created_at)}</dd>
            <dt>Updated</dt><dd>{dateLabel(question.updated_at)}</dd>
          </dl>
          <BankArchiveForm key={question.updated_at} question={question} />
        </section>
      </div>
      {taxonomy && <section className="admin-panel">
        <h2>Edit question</h2>
        <BankQuestionEditor key={question.version_id} question={question} taxonomy={taxonomy} />
      </section>}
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
