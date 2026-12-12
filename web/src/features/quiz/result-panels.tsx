import { ArrowRight, Check, CircleMinus, Trophy, X } from "lucide-react";
import { useActionState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ta } from "@/constants/tamil";
import { formatQuizDate } from "@/lib/quiz/date";
import type { AnswerStatus, Attempt, GradeLevel, Question, ReviewedQuestion } from "@/types/education";
import { resultPath } from "./daily-quiz-card";
import { QuestionImage } from "./quiz-controls";
import { VideoExplanation } from "./video-explanation";

export const answerStates = {
  correct: { icon: Check, label: ta.correct, feedback: ta.selectedCorrect },
  incorrect: { icon: X, label: ta.incorrect, feedback: ta.selectedIncorrect },
  unanswered: { icon: CircleMinus, label: ta.unanswered, feedback: ta.selectedNone },
};

export function ResultSummary({ attempt }: { attempt: Attempt }) {
  const { quiz, result } = attempt;
  if (!result) return null;
  const feedback = ta.feedback[result.percentage >= 80 ? 2 : result.percentage >= 50 ? 1 : 0];
  const needsReviewCount = result.incorrect + result.unanswered;

  return (
    <article className="panel result-panel" data-enter="">
      <div className="result-banner">
        <div className="heading-bg-media" aria-hidden="true">
          <Image src="/images/hero-guide.jpg" alt="" fill sizes="(max-width: 720px) 100vw, 850px" className="heading-bg-img" priority />
          <span className="heading-bg-scrim" />
        </div>
        <div className="result-heading">
          <span className="state-icon trophy">
            <Trophy aria-hidden="true" />
          </span>
          <h1>{ta.results}</h1>
          <p className="result-meta">
            {ta.grade(quiz.grade)} · <time dateTime={quiz.quizDate}>{formatQuizDate(quiz.quizDate)}</time>
          </p>
        </div>
        <div className="result-score">
          <div className="score-circle" style={{ "--score": `${result.percentage}%` } as CSSProperties}>
            <div>
              <strong>
                {result.correct} / {quiz.questions.length}
              </strong>
              <span>{ta.points}</span>
            </div>
          </div>
          <p className="result-percent">
            {ta.percentage} <strong>{result.percentage}%</strong>
          </p>
        </div>
      </div>
      <div className="result-actions">
        <Link className="button primary" href={resultPath(attempt, "review")}>
          {ta.showAnswers}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
        {needsReviewCount > 0 && (
          <Link className="button secondary" href={`${resultPath(attempt, "review")}&filter=needs-review`}>
            {ta.needsReviewAction} ({needsReviewCount})
          </Link>
        )}
        <Link className="button secondary" href="/">
          {ta.backHome}
        </Link>
      </div>
      <p className="result-feedback">{feedback}</p>
      <dl className="result-stats">
        {(Object.keys(answerStates) as AnswerStatus[]).map((status) => {
          const { icon: Icon, label } = answerStates[status];
          return (
            <div key={status} className={`answer-${status}`}>
              <dt>
                <Icon size={17} aria-hidden="true" />
                {label}
              </dt>
              <dd>{result[status]}</dd>
            </div>
          );
        })}
      </dl>
      {quiz.demo && <p className="demo-notice">{ta.demo}</p>}
    </article>
  );
}

export function AnswerReviewCard({
  question,
  review,
  number,
  total,
  reportFor,
}: {
  question: Question;
  review: ReviewedQuestion;
  number: number;
  total: number;
  reportFor?: { grade: GradeLevel; quizId: string };
}) {
  const StatusIcon = answerStates[review.status].icon;

  return (
    <article className="panel review-card">
      <div className="review-card-top">
        <p className="quiz-counter">{ta.question(number, total)}</p>
        <p className={`status-chip answer-${review.status}`}>
          <StatusIcon size={16} aria-hidden="true" />
          {answerStates[review.status].feedback}
        </p>
      </div>
      <h2 lang="ta">{question.text}</h2>
      <QuestionImage question={question} />
      <ol className="review-options">
        {question.options.map((option, index) => {
          const selected = option.id === review.selectedOptionId;
          const correct = option.id === review.correctOptionId;
          return (
            <li
              key={option.id}
              className={correct ? "answer-correct" : selected ? "answer-incorrect" : undefined}
            >
              <span className="option-letter" aria-hidden="true">
                {ta.optionLetters[index]}
              </span>
              <span lang="ta">{option.text}</span>
              {(selected || correct) && (
                <span className="review-option-labels">
                  {selected && <span>{ta.yourAnswer}</span>}
                  {correct && (
                    <span>
                      <Check size={14} aria-hidden="true" />
                      {ta.correctAnswer}
                    </span>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="explanation">
        <h3>{ta.explanation}</h3>
        <p lang="ta">{review.explanation}</p>
      </div>
      <VideoExplanation id={review.youtubeId} />
      {reportFor && <QuestionReportForm {...reportFor} questionId={question.id} />}
    </article>
  );
}

function QuestionReportForm({ grade, quizId, questionId }: { grade: GradeLevel; quizId: string; questionId: string }) {
  const [status, action, pending] = useActionState(async (_previous: "idle" | "sent" | "error", form: FormData) => {
    try {
      const response = await fetch(`/api/quiz/${grade}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report: true, quizId, questionId, reason: form.get("reason") }),
        signal: AbortSignal.timeout(18000),
      });
      return response.ok ? "sent" : "error";
    } catch {
      return "error";
    }
  }, "idle");
  return (
    <details>
      <summary>Report a problem with this question</summary>
      {status === "sent" ? <p role="status">Your report has been sent.</p> : (
        <form action={action}>
          <label>Describe the problem<textarea name="reason" required maxLength={500} /></label>
          {status === "error" && <p role="alert">{ta.error}</p>}
          <button type="submit" className="button secondary" disabled={pending}>{pending ? ta.sending : ta.submit}</button>
        </form>
      )}
    </details>
  );
}
