import Link from "next/link";
import Form from "next/form";
import { builderPath, calendarPath, type BankRow } from "@/features/admin/bank-model";
import { adminRead, pageSize, readGrade, readPage } from "@/features/admin/data";
import { QuizBuilderWorkspace, type ManagedQuiz } from "@/features/admin/quiz-builder-workspace";
import { Header, Pagination, picked, type Filters } from "@/features/admin/ui";
import { colomboDate } from "@/lib/quiz/date";

export default async function QuizBuilderPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const id = picked(params.id);
  const quiz = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
    ? await adminRead<ManagedQuiz | null>("admin_managed_quiz", { p_id: id }) : null;
  const grade = quiz?.grade ?? readGrade(picked(params.grade)) ?? 4;
  const date = quiz?.date ?? (/^\d{4}-\d{2}-\d{2}$/.test(picked(params.date)) ? picked(params.date) : colomboDate());
  const search = picked(params.search).slice(0, 160);
  const difficulty = picked(params.difficulty);
  const page = readPage(params.page);
  const approvedQuestions = await adminRead<BankRow[]>("admin_bank_questions", {
    p_grade: grade,
    p_search: search || null,
    p_category: null,
    p_topic: null,
    p_difficulty: ["easy", "medium", "hard"].includes(difficulty) ? difficulty : null,
    p_status: "approved",
    p_source: null,
    p_usage: "unused",
    p_sort: "newest",
    p_offset: (page - 1) * pageSize,
    p_export: false,
  });

  return (
    <>
      <Header
        title="Daily Quiz Builder"
        description="Build, validate, and reserve Grade 4 and Grade 5 Scholarship Quizzes from approved questions."
        action={<Link href={calendarPath} className="admin-button secondary-action">Quiz Calendar</Link>}
      />
      <Form className="admin-filters" action={builderPath}>
        <input type="hidden" name="id" value={quiz?.id ?? ""} />
        <input type="hidden" name="date" value={date} />
        <label>Grade<select name="grade" defaultValue={grade}><option value={4}>Grade 4</option><option value={5}>Grade 5</option></select></label>
        <label>Approved question search<input name="search" defaultValue={search} maxLength={160} /></label>
        <label>Difficulty<select name="difficulty" defaultValue={difficulty}>
          <option value="">All</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
        </select></label>
        <button className="admin-button secondary-action" type="submit">Search</button>
      </Form>
      <QuizBuilderWorkspace key={quiz?.id ?? grade} quiz={quiz} grade={grade} approvedQuestions={approvedQuestions.slice(0, pageSize)} defaultDate={date} />
      <Pagination path={builderPath} page={page} next={approvedQuestions.length > pageSize} filters={{ id, date, search, difficulty, grade: String(grade) }} />
    </>
  );
}
