import { colomboDate } from "@/lib/quiz/date";
import { saveQuiz } from "./actions";
import type { QuizEditorData } from "./data";
import { ActionForm } from "./form";
import { QuestionEditor } from "./question-editor";
import { Badge, dateLabel, GradeSelect, Header } from "./ui";

export function QuizEditor({ quiz, saved = false }: { quiz?: QuizEditorData; saved?: boolean }) {
  const locked = Boolean(quiz?.publishedAt);
  const today = colomboDate();
  const back = { href: "/admin/quizzes", label: "Scholarship quizzes" };

  return (
    <>
      <Header title={quiz ? `Grade ${quiz.grade} scholarship quiz` : "New scholarship quiz"} back={back}
        action={quiz && <Badge tone={locked ? "green" : "gold"}>{locked ? (quiz.date > today || new Date(quiz.publishedAt!) > new Date() ? "Scheduled" : "Published") : "Draft"}</Badge>} />
      {saved && <p className="admin-notice success" role="status">{locked ? "Quiz published for its Colombo date." : "Quiz draft saved."}</p>}
      {locked && quiz ? (
        <>
          <p className="admin-notice">Quiz date {dateLabel(quiz.date)}. Published questions are read-only.</p>
          <QuestionEditor questions={quiz.questions} limit={20} locked kind="quiz" />
        </>
      ) : (
        <ActionForm action={saveQuiz} className="admin-editor" key={quiz?.version ?? "new"}>
          <input type="hidden" name="id" value={quiz?.id ?? ""} />
          <input type="hidden" name="version" value={quiz?.version ?? ""} />
          <section className="admin-panel">
            <h2>Quiz details</h2>
            <div className="admin-question-options">
              {quiz ? <><input type="hidden" name="grade" value={quiz.grade} /><label>Grade<input value={`Grade ${quiz.grade}`} readOnly /></label></>
                : <label>Grade<GradeSelect /></label>}
              <label>Colombo quiz date<input name="date" type="date" defaultValue={quiz?.date ?? today} required /></label>
            </div>
          </section>
          <QuestionEditor questions={quiz?.questions ?? []} limit={20} locked={false} kind="quiz" />
          <section className="admin-panel admin-editor-actions">
            <p>Publishing locks all 20 questions and makes the quiz available on the selected Colombo date.</p>
            <button className="admin-button secondary-action" type="submit">Save draft</button>
            <button className="admin-button" type="submit" name="intent" value="publish">Publish quiz</button>
          </section>
        </ActionForm>
      )}
    </>
  );
}
