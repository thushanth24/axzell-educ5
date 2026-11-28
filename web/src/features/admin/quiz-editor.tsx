import Link from "next/link";
import { colomboDate } from "@/lib/quiz/date";
import { reopenScheduledQuiz, saveQuiz, saveReviewedQuiz } from "./actions";
import { bankPath } from "./bank-model";
import type { QuizEditorData } from "./data";
import { ActionForm } from "./form";
import { QuestionEditor } from "./question-editor";
import { Badge, dateLabel, GradeSelect, Header } from "./ui";

function QuizIdentityFields({ quiz, today }: { quiz?: QuizEditorData; today: string }) {
  return (
    <>
      <input type="hidden" name="id" value={quiz?.id ?? ""} />
      <input type="hidden" name="version" value={quiz?.version ?? ""} />
      <div className="admin-question-options">
        {quiz ? <><input type="hidden" name="grade" value={quiz.grade} /><label>Grade<input value={`Grade ${quiz.grade}`} readOnly /></label></>
          : <label>Grade<GradeSelect /></label>}
        <label>Colombo quiz date<input name="date" type="date" defaultValue={quiz?.date ?? today} required /></label>
      </div>
    </>
  );
}

export function QuizEditor({ quiz, saved = false }: { quiz?: QuizEditorData; saved?: boolean }) {
  const locked = Boolean(quiz?.publishedAt);
  const today = colomboDate();
  const scheduled = Boolean(quiz?.publishedAt && (quiz.date > today || new Date(quiz.publishedAt) > new Date()));
  const back = { href: "/admin/quizzes", label: "Scholarship quizzes" };

  return (
    <>
      <Header title={quiz ? `Grade ${quiz.grade} scholarship quiz` : "New scholarship quiz"} back={back}
        action={quiz && <Badge tone={locked && !quiz.needsReplacement ? "green" : "gold"}>{quiz.needsReplacement ? "Needs replacement" : scheduled ? "Scheduled" : locked ? "Published" : "Draft"}</Badge>} />
      {saved && <p className="admin-notice success" role="status">{locked ? "Quiz published for its Colombo date." : "Quiz draft saved."}</p>}
      {locked && quiz ? (
        <>
          <p className="admin-notice">Quiz date {dateLabel(quiz.date)}.</p>
          {quiz.needsReplacement && <p className="admin-notice error">This quiz is held until its flagged questions are replaced or reapproved.</p>}
          {(scheduled || quiz.needsReplacement) && <section className="admin-panel">
            <ActionForm action={reopenScheduledQuiz}>
              <input type="hidden" name="id" value={quiz.id} />
              <label className="admin-check"><input type="checkbox" name="confirm" required />Return this quiz to draft so it can be edited.</label>
              <button className="admin-button secondary-action" type="submit">Reopen scheduled quiz</button>
            </ActionForm>
          </section>}
          <QuestionEditor questions={quiz.questions} limit={20} locked kind="quiz" />
        </>
      ) : (
        <>
          <section className="admin-panel">
            <h2>Approved questions</h2>
            <p className="admin-muted">Copy version IDs for approved questions from the <Link className="admin-back" href={`${bankPath}?status=approved`}>Question Bank</Link>. Saving this list replaces the quiz’s current questions in the order entered.</p>
            <ActionForm action={saveReviewedQuiz} key={quiz?.version ?? "new"}>
              <QuizIdentityFields quiz={quiz} today={today} />
              <label>Approved version IDs, one per line
                <textarea name="reviewedVersions" rows={8} maxLength={800} required defaultValue={quiz?.reviewedVersionIds?.join("\n")} />
              </label>
              <div className="admin-editor-actions">
                <button className="admin-button secondary-action" type="submit">Save approved draft</button>
                <button className="admin-button" type="submit" name="intent" value="publish">Publish approved quiz</button>
              </div>
            </ActionForm>
          </section>
          <details className="admin-bank-details">
            <summary>Legacy draft editor</summary>
            <div className="admin-bank-fields">
              <ActionForm action={saveQuiz} className="admin-editor" key={quiz?.version ?? "legacy"}>
                <section className="admin-panel"><QuizIdentityFields quiz={quiz} today={today} /></section>
                <QuestionEditor questions={quiz?.questions ?? []} limit={20} locked={false} kind="quiz" />
                <button className="admin-button secondary-action" type="submit">Save legacy draft</button>
              </ActionForm>
            </div>
          </details>
        </>
      )}
    </>
  );
}
