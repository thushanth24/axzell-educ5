import Link from "next/link";
import { builderPath, calendarPath, publishedPath } from "@/features/admin/bank-model";
import { adminRead, pageSize, readGrade, readPage } from "@/features/admin/data";
import { PublishedCorrectionForm } from "@/features/admin/ops-triggers";
import { Badge, dateLabel, GradeSelect, Header, Pagination, picked, Table, type Filters } from "@/features/admin/ui";

const colomboPublication = new Intl.DateTimeFormat("en-LK", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo",
});

type PublishedQuizRow = {
  id: string;
  grade_id: 4 | 5;
  quiz_date: string;
  status: string;
  published_at: string;
  question_count: number;
  correction_count: number;
};

export default async function PublishedQuizzesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const grade = readGrade(picked(params.grade));
  const page = readPage(params.page);
  const rawDate = picked(params.date);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";
  const quizzes = await adminRead<PublishedQuizRow[]>("admin_published_quizzes", {
    p_grade: grade,
    p_offset: (page - 1) * pageSize,
    p_date: date || null,
  });

  return (
    <>
      <Header
        title="Published Quizzes"
        description="Immutable published and scheduled Scholarship Quizzes with audited correction tracking."
        action={<Link href={calendarPath} className="admin-button secondary-action">Quiz Calendar</Link>}
      />
      <section className="admin-panel">
        <form className="admin-filters" action={publishedPath}>
          <label>Grade<GradeSelect value={grade ?? ""} all /></label>
          <label>Quiz date<input name="date" type="date" defaultValue={date} /></label>
          <button type="submit" className="admin-button secondary-action">Filter</button>
        </form>
        <Table label="Published quizzes" headings={["Quiz date", "Grade", "Questions", "Status", "Availability (Colombo)", "Corrections", "Actions"]}>
          {quizzes.slice(0, pageSize).map((q) => (
            <tr key={q.id}>
              <th scope="row">{dateLabel(q.quiz_date)}</th>
              <td>Grade {q.grade_id}</td>
              <td>{q.question_count}</td>
              <td><Badge tone="green">{q.status}</Badge></td>
              <td><time dateTime={q.published_at}>{colomboPublication.format(new Date(q.published_at))}</time></td>
              <td>{q.correction_count}</td>
              <td>
                <Link href={`${builderPath}?id=${q.id}`} className="admin-back">Inspect</Link>
                {q.status !== "scheduled" && <PublishedCorrectionForm quizId={q.id} />}
              </td>
            </tr>
          ))}
          {quizzes.length === 0 && <tr><td colSpan={7} className="admin-empty">No published quizzes found.</td></tr>}
        </Table>
        <Pagination path={publishedPath} page={page} next={quizzes.length > pageSize} filters={{ date, grade: grade?.toString() ?? "" }} />
      </section>
    </>
  );
}
