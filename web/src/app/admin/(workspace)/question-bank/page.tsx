import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { bankSearch, bankTaxonomy } from "@/features/admin/bank-data";
import { bankPath, bankSorts, difficulties, questionSources, questionStatuses, usageFilters, type BankRow } from "@/features/admin/bank-model";
import { BankSelect } from "@/features/admin/bank-question";
import { BankTaxonomyFilters } from "@/features/admin/bank-taxonomy-fields";
import { adminRead, pageSize } from "@/features/admin/data";
import { Badge, dateLabel, GradeSelect, Header, Pagination, queryLink, Table, type Filters } from "@/features/admin/ui";

export default async function QuestionBankPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const { page, filters, args } = bankSearch(await searchParams);
  const [taxonomy, questions] = await Promise.all([
    bankTaxonomy(),
    adminRead<BankRow[]>("admin_bank_questions", args),
  ]);
  return (
    <>
      <Header title="Question Bank" description="Manage Tamil Scholarship Quiz questions for Grades 4 and 5." action={
        <Link href={`${bankPath}/new`} className="admin-button"><Plus size={18} aria-hidden />New question</Link>
      } />
      <section className="admin-panel">
        <form className="admin-form" action={bankPath} key={queryLink(bankPath, filters)}>
          <div className="admin-filters" style={{ marginBottom: 0 }}>
            <label className="admin-bank-search">Question text<input name="q" type="search" lang="ta-LK" defaultValue={filters.q} maxLength={160} /></label>
            <label>Grade<GradeSelect value={filters.grade} all /></label>
            <label>Status<BankSelect name="status" choices={questionStatuses} value={filters.status} placeholder="All statuses" /></label>
            <button type="submit" className="admin-button secondary-action">Filter</button>
            <Link href={bankPath} className="admin-back">Clear filters</Link>
          </div>
          <details
            className="admin-bank-details"
            open={Boolean(filters.category || filters.topic || filters.difficulty || filters.source || filters.usage || (filters.sort && filters.sort !== "newest"))}
          >
            <summary>More filters (taxonomy, difficulty, source, usage, sort)</summary>
            <div className="admin-bank-fields">
              <BankTaxonomyFilters taxonomy={taxonomy} category={filters.category} topic={filters.topic} />
              <label>Difficulty<BankSelect name="difficulty" choices={difficulties} value={filters.difficulty} placeholder="All difficulties" /></label>
              <label>Source<BankSelect name="source" choices={questionSources} value={filters.source} placeholder="All sources" /></label>
              <label>Usage<BankSelect name="usage" choices={usageFilters} value={filters.usage} placeholder="All usage" /></label>
              <label>Sort by<BankSelect name="sort" choices={bankSorts} value={filters.sort} /></label>
            </div>
          </details>
        </form>
        {questions.length > 0 && (
          <div className="admin-bank-toolbar">
            <a className="admin-button secondary-action" href={queryLink(`${bankPath}/export`, { ...filters, page })}>
              <Download size={17} aria-hidden />Export this page as JSON
            </a>
          </div>
        )}
        <Table label="Question Bank" headings={["Question", "Grade", "Category and topic", "Difficulty", "Status", "Source", "Updated", ""]}>
          {questions.slice(0, pageSize).map((question) => (
            <tr key={question.id}>
              <th scope="row" className="admin-bank-cell" lang="ta-LK">{question.text}</th>
              <td>{question.grade}</td>
              <td>{question.category_name
                ? <span lang="ta-LK">{[question.category_name, question.topic_name, question.subtopic_name].filter(Boolean).join(" › ")}</span>
                : <span className="admin-muted">Unclassified</span>}</td>
              <td>{question.difficulty ? difficulties[question.difficulty] : "—"}</td>
              <td><Badge tone={question.status === "approved" ? "green" : question.status === "pending_review" ? "gold" : "muted"}>{questionStatuses[question.status]}</Badge></td>
              <td>{questionSources[question.source]}</td>
              <td>{dateLabel(question.updated_at)}</td>
              <td><Link href={`${bankPath}/${question.id}`} className="admin-back" aria-label={`Open question: ${question.text}`}>Open</Link></td>
            </tr>
          ))}
          {questions.length === 0 && <tr><td colSpan={8} className="admin-empty">No questions match these filters.</td></tr>}
        </Table>
        <Pagination path={bankPath} page={page} next={questions.length > pageSize} filters={filters} />
      </section>
    </>
  );
}
