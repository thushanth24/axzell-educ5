import { BookOpen, CalendarDays, CircleCheck, ClipboardList, Clock3, ListChecks, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { quizPath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { dayOfWeek, formatQuizDate } from "@/lib/quiz/date";
import { QUESTION_COUNT } from "@/lib/quiz/model";
import type { Attempt, GradeLevel, Quiz } from "@/types/education";
import { ProgressBar } from "./quiz-controls";

export function DailyQuizCard({
  grade,
  date,
  quiz,
  attempt,
}: {
  grade: GradeLevel;
  date: string;
  quiz: Quiz | null;
  attempt: Attempt | null;
}) {
  const status = !quiz ? ta.unavailable : attempt?.result ? ta.completed : attempt ? ta.inProgress : ta.available;
  const StatusIcon = !quiz ? CalendarDays : attempt?.result ? CircleCheck : attempt ? Clock3 : ClipboardList;
  const href = attempt?.result ? resultPath(attempt) : quizPath(grade);
  const lessonHref = `/resources/math#grade-${grade}`;

  return (
    <article className="panel daily-card" data-completed={!!attempt?.result}>
      <div className="daily-top">
        <span className="state-icon">
          <StatusIcon aria-hidden="true" />
        </span>
        <div>
          <h2>{ta.today}</h2>
          <p className="muted">{status}</p>
        </div>
      </div>
      <dl className="daily-details">
        <div>
          <dt>
            <CalendarDays size={18} aria-hidden="true" />
            {ta.todayDate}
          </dt>
          <dd>
            <time dateTime={date}>{formatQuizDate(date)}</time>
          </dd>
        </div>
        {quiz ? (
          <div>
            <dt>
              <ListChecks size={18} aria-hidden="true" />
              {ta.total}
            </dt>
            <dd>{QUESTION_COUNT}</dd>
          </div>
        ) : (
          <div>
            <dt>
              <BookOpen size={18} aria-hidden="true" />
              {ta.resources}
            </dt>
            <dd>
              <Link className="text-link" href={lessonHref}>
                {ta.practiceLessonAction}
              </Link>
            </dd>
          </div>
        )}
      </dl>
      {attempt && !attempt.result && (
        <div className="daily-progress">
          <p>
            <span>{ta.answered}</span>
            <strong>
              {Object.keys(attempt.answers).length} / {QUESTION_COUNT}
            </strong>
          </p>
          <ProgressBar value={Object.keys(attempt.answers).length} total={QUESTION_COUNT} />
        </div>
      )}
      <p className="encouragement">
        <Sparkles size={20} aria-hidden="true" />
        {ta.dailyMessages[dayOfWeek(date)]}
      </p>
      {quiz?.demo && <p className="demo-notice">{ta.demo}</p>}
      {quiz ? (
        <Link className="button primary" href={href}>
          {attempt?.result ? (
            <CircleCheck size={17} aria-hidden="true" />
          ) : (
            <Play size={15} aria-hidden="true" fill="currentColor" />
          )}
          {attempt?.result ? ta.viewResult : attempt ? ta.resume : ta.start}
        </Link>
      ) : (
        <Link className="button primary" href={lessonHref}>
          <BookOpen size={17} aria-hidden="true" />
          {ta.practiceLessonAction}
        </Link>
      )}
    </article>
  );
}

export function resultPath(attempt: Attempt, page: "results" | "review" = "results") {
  return `${quizPath(attempt.quiz.grade)}/${page}?attempt=${encodeURIComponent(attempt.quiz.id)}`;
}
