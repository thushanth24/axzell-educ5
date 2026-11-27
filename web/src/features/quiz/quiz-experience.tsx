"use client";

import { ArrowLeft, BookOpen, Check, GraduationCap, Lightbulb } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { gradeDescription, gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { browserAttemptStore, newAttempt } from "@/lib/quiz/attempt-store";
import { submitDailyQuiz } from "@/lib/quiz/browser-provider";
import { formatQuizDate } from "@/lib/quiz/date";
import { QuizError } from "@/lib/quiz/model";
import type { Attempt, GradeLevel } from "@/types/education";
import { DailyQuizCard, resultPath } from "./daily-quiz-card";
import { useDailyQuiz, useLocalAttempts } from "./hooks";
import { ProgressBar, QuestionCard, QuestionNavigator, QuizNavigation, SubmitConfirmationDialog } from "./quiz-controls";

export function GradeDashboard({ grade }: { grade: GradeLevel }) {
  const { data, retry } = useDailyQuiz(grade);
  const quiz = data.state === "ready" ? data.quiz : null;
  const local = useLocalAttempts(grade, quiz?.id);
  const completed = local.state === "ready" ? local.completed.filter((attempt) => attempt.quiz.id !== quiz?.id) : [];

  return (
    <PageContainer className={`subpage dashboard-page dashboard-grade-${grade}`}>
      <PageHeading
        title={ta.grade(grade)}
        className="grade-banner"
        backgroundImage={grade === 4 ? "/images/hero-practice.jpg" : "/images/hero-guide.jpg"}
        leading={
          <span className="grade-banner-icon">
            {grade === 4 ? <BookOpen aria-hidden="true" /> : <GraduationCap aria-hidden="true" />}
          </span>
        }
      >
        <p>{gradeDescription(grade)}</p>
      </PageHeading>
      <div className="dashboard-grid" data-reveal-items="">
        <div>
          {data.state === "error" ? (
            <ErrorState retry={retry} />
          ) : local.state === "error" ? (
            <ErrorState message={ta.storageError} />
          ) : data.state === "ready" && local.state === "ready" ? (
            <DailyQuizCard grade={grade} date={data.date} quiz={data.quiz} attempt={local.current} />
          ) : (
            <LoadingState />
          )}
          {completed.length > 0 && (
            <section className="panel past-results">
              <h2>{ta.pastResults}</h2>
              <ul>
                {completed.map((attempt) => (
                  <li key={attempt.quiz.id}>
                    <Link href={resultPath(attempt)}>
                      <time dateTime={attempt.quiz.quizDate}>{formatQuizDate(attempt.quiz.quizDate)}</time>
                      <span>{ta.viewResult}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="panel dashboard-guide">
          <span className="step-icon tint-1">
            <Lightbulb size={23} aria-hidden="true" />
          </span>
          <h2>{ta.practiceGuide}</h2>
          <ul>
            {ta.practiceNotes.map((note) => (
              <li key={note}>
                <Check size={17} aria-hidden="true" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </PageContainer>
  );
}

export function QuizExperience({ grade }: { grade: GradeLevel }) {
  const { data, retry } = useDailyQuiz(grade);
  const quiz = data.state === "ready" ? data.quiz : null;
  const local = useLocalAttempts(grade, quiz?.id);

  return (
    <PageContainer className="subpage quiz-page">
      <header className="quiz-topbar" data-enter="">
        <Link className="section-link" href={gradePath(grade)}>
          <ArrowLeft size={14} aria-hidden="true" />
          {ta.grade(grade)}
        </Link>
        <h1>{ta.today}</h1>
      </header>
      {data.state === "error" ? (
        <ErrorState retry={retry} />
      ) : local.state === "error" ? (
        <ErrorState message={ta.storageError} />
      ) : data.state !== "ready" || local.state !== "ready" ? (
        <LoadingState />
      ) : !quiz ? (
        <EmptyState message={ta.unavailable}>
          <Link className="button secondary" href={gradePath(grade)}>
            {ta.dashboard}
          </Link>
        </EmptyState>
      ) : local.current?.result ? (
        <EmptyState message={ta.completed}>
          <Link className="button primary" href={resultPath(local.current)}>
            {ta.viewResult}
          </Link>
        </EmptyState>
      ) : (
        <QuizForm key={quiz.id} attempt={local.current ?? newAttempt(quiz)} />
      )}
    </PageContainer>
  );
}

function QuizForm({ attempt }: { attempt: Attempt }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  const { quiz, index, answers } = attempt;
  const question = quiz.questions[index];
  const answered = Object.keys(answers).length;
  const total = quiz.questions.length;

  async function update(changes: Partial<Pick<Attempt, "answers" | "index">>, announce = false) {
    if (busy.current) return;
    busy.current = true;
    setError("");
    try {
      const saved = await browserAttemptStore().saveProgress(quiz, changes);
      if (announce) setNotice(ta.saved);
      if (saved.result) router.replace(resultPath(saved));
    } catch {
      setError(ta.storageError);
    } finally {
      busy.current = false;
    }
  }

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    setWaiting(true);
    setError("");
    try {
      const completed = await browserAttemptStore().complete(attempt, submitDailyQuiz);
      router.replace(resultPath(completed));
    } catch (error) {
      if (error instanceof QuizError && error.code === "unavailable") setError(ta.unavailable);
      else if (error instanceof QuizError && error.code === "storage") setError(ta.storageError);
      else setError(`${ta.error} ${ta.connection}`);
      setWaiting(false);
    } finally {
      busy.current = false;
    }
  }

  return (
    <>
      {quiz.demo && <p className="demo-notice">{ta.demo}</p>}
      <div className="quiz-grid">
        <div className="panel quiz-panel" data-enter="">
          <div className="quiz-progress">
            <div>
              <span>{ta.answered}</span>
              <strong>
                {answered} / {total}
              </strong>
            </div>
            <ProgressBar value={answered} total={total} />
          </div>
          <QuestionCard
            question={question}
            selected={answers[question.id]}
            number={index + 1}
            total={total}
            onSelect={(id) => void update({ answers: { [question.id]: id } }, true)}
          />
          <QuizNavigation
            index={index}
            total={total}
            go={(next) => void update({ index: next })}
            finish={() => {
              setOpen(true);
              setError("");
            }}
            disabled={waiting}
          />
          <p className="sr-only" role="status">
            {notice}
          </p>
          {!open && error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <QuestionNavigator
          questions={quiz.questions}
          answers={answers}
          index={index}
          go={(next) => void update({ index: next })}
          disabled={waiting}
        />
      </div>
      <SubmitConfirmationDialog
        open={open}
        waiting={waiting}
        unanswered={total - answered}
        error={error}
        onCancel={() => {
          setOpen(false);
          setError("");
        }}
        onSubmit={() => void submit()}
      />
    </>
  );
}
