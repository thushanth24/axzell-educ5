import Link from "next/link";
import { Plus } from "lucide-react";
import { adminRead, pageSize, readGrade, readPage, type Quiz } from "@/features/admin/data";
import { Badge, dateLabel, GradeSelect, Header, Pagination, picked, Table, type Filters } from "@/features/admin/ui";
import { colomboDate } from "@/lib/quiz/date";

export default async function QuizzesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const filters = await searchParams;
  const grade = readGrade(picked(filters.grade));
  const state = filters.state === "draft" || filters.state === "published" ? filters.state : "";
  const page = readPage(filters.page);
  const quizzes = await adminRead<Quiz[]>("admin_quizzes", { p_grade: grade, p_state: state || null, p_offset: (page - 1) * pageSize });
  const today = colomboDate();
  return (
    <>
      <Header title="Scholarship quizzes" description="Prepare and publish daily 20-question practice quizzes." action={
        <Link href="/admin/quizzes/new" className="admin-button"><Plus size={18} aria-hidden />New quiz</Link>
      } />
      <section className="admin-panel">
        <form className="admin-filters" action="/admin/quizzes">
          <label>Grade<GradeSelect value={grade ?? ""} all /></label>
          <label>Status<select name="state" defaultValue={state}><option value="">All statuses</option><option value="draft">Draft</option><option value="published">Published or scheduled</option></select></label>
          <button className="admin-button secondary-action" type="submit">Filter</button>
          {(grade || state) && <Link href="/admin/quizzes" className="admin-back">Clear filters</Link>}
        </form>
        <Table label="Scholarship quizzes" headings={["Quiz date", "Grade", "Questions", "Status", ""]}>
          {quizzes.slice(0, pageSize).map((quiz) => (
            <tr key={quiz.id}><th scope="row">{dateLabel(quiz.date)}</th><td>Grade {quiz.grade}</td><td>{quiz.count} / 20</td>
              <td><Badge tone={quiz.publishedAt && !quiz.needsReplacement ? "green" : "gold"}>
                {quiz.needsReplacement ? "Needs replacement" : quiz.publishedAt ? (quiz.date > today || new Date(quiz.publishedAt) > new Date() ? "Scheduled" : "Published") : "Draft"}
              </Badge></td>
              <td><Link href={`/admin/quizzes/${quiz.id}`} className="admin-back">{quiz.publishedAt ? "View quiz" : "Edit draft"}</Link></td>
            </tr>
          ))}
          {quizzes.length === 0 && <tr><td colSpan={5} className="admin-empty">No quizzes found.</td></tr>}
        </Table>
        <Pagination path="/admin/quizzes" page={page} next={quizzes.length > pageSize} filters={{ state, grade: grade?.toString() ?? "" }} />
      </section>
    </>
  );
}
