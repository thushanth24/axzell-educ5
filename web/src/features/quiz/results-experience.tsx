"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { gradePath, quizPath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { formatQuizDate } from "@/lib/quiz/date";
import type { AnswerStatus, Attempt, GradeLevel } from "@/types/education";
import { resultPath } from "./daily-quiz-card";
import { useLocalAttempts } from "./hooks";
import { AnswerReviewCard, answerStates, ResultSummary } from "./result-panels";

export function ResultsExperience({ grade, review = false }: { grade: GradeLevel; review?: boolean }) {
  const attemptId = useSearchParams().get("attempt");
  const local = useLocalAttempts(grade);
  const attempt =
    local.state === "ready"
      ? attemptId
        ? local.completed.find((entry) => entry.quiz.id === attemptId)
        : local.completed[0]
      : undefined;

  return (
    <PageContainer className={`subpage ${review ? "review-page" : "narrow"}`}>
      {local.state === "loading" ? (
        <LoadingState />
      ) : local.state === "error" ? (
        <ErrorState message={ta.storageError} />
      ) : !attempt ? (
        <EmptyState message={ta.noResult}>
          <Link className="button primary" href={quizPath(grade)}>
            {ta.today}
          </Link>
        </EmptyState>
      ) : review ? (
        <Review key={attempt.quiz.id} attempt={attempt} />
      ) : (
        <ResultSummary attempt={attempt} />
      )}
    </PageContainer>
  );
}

function Review({ attempt }: { attempt: Attempt }) {
  const [filter, setFilter] = useState<AnswerStatus | "all">("all");
  const { quiz, result } = attempt;
  if (!result) return null;
  const reviews = new Map(result.reviews.map((review) => [review.questionId, review]));
  const shown = quiz.questions
    .map((question, index) => ({ question, number: index + 1, review: reviews.get(question.id) }))
    .filter(({ review }) => review && (filter === "all" || review.status === filter));

  return (
    <>
      <PageHeading
        title={ta.review}
        className="review-heading"
        leading={
          <Link className="section-link" href={resultPath(attempt)}>
            <ArrowLeft size={14} aria-hidden="true" />
            {ta.results}
          </Link>
        }
      >
        <p className="muted">
          {ta.grade(quiz.grade)} · <time dateTime={quiz.quizDate}>{formatQuizDate(quiz.quizDate)}</time>
        </p>
      </PageHeading>
      {quiz.demo && <p className="demo-notice">{ta.demo}</p>}
      <div className="review-filters" role="group" aria-label={ta.filter}>
        <button className="button secondary" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          {ta.all}
        </button>
        {(Object.keys(answerStates) as AnswerStatus[]).map((status) => (
          <button
            key={status}
            className="button secondary"
            aria-pressed={filter === status}
            onClick={() => setFilter(status)}
          >
            {answerStates[status].label}
          </button>
        ))}
      </div>
      <div className="review-list">
        {shown.length ? (
          shown.map(
            ({ question, review, number }) =>
              review && (
                <AnswerReviewCard
                  key={question.id}
                  question={question}
                  review={review}
                  number={number}
                  total={quiz.questions.length}
                />
              )
          )
        ) : (
          <EmptyState message={ta.noMatches} />
        )}
      </div>
      <Link className="button secondary" href={gradePath(quiz.grade)}>
        <ArrowLeft size={16} aria-hidden="true" />
        {ta.dashboard}
      </Link>
    </>
  );
}
