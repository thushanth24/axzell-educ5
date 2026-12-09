"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatQuizDate } from "@/lib/quiz/date";
import { resultPath } from "./daily-quiz-card";
import { useLocalAttempts } from "./hooks";

export function StudentResults() {
  const gradeFour = useLocalAttempts(4);
  const gradeFive = useLocalAttempts(5);

  if (gradeFour.state === "error" || gradeFive.state === "error") {
    return <p className="panel student-panel" role="alert">We couldn’t read the results saved in this browser.</p>;
  }

  if (gradeFour.state !== "ready" || gradeFive.state !== "ready") {
    return <p role="status">Loading results…</p>;
  }

  const attempts = [...gradeFour.completed, ...gradeFive.completed]
    .sort((a, b) => b.quiz.quizDate.localeCompare(a.quiz.quizDate));

  if (attempts.length === 0) {
    return (
      <div className="panel student-panel">
        <h2>No results yet</h2>
        <p>Complete a quiz to see your score here.</p>
        <Link className="button primary" href="/dashboard">Choose a quiz</Link>
      </div>
    );
  }

  return (
    <ul className="student-results-list" aria-label="Completed quizzes">
      {attempts.map(attempt => (
        <li key={`${attempt.quiz.grade}-${attempt.quiz.id}`}>
          <Link className="panel student-result" href={resultPath(attempt)}>
            <span><strong>Grade {attempt.quiz.grade}</strong><time dateTime={attempt.quiz.quizDate}>{formatQuizDate(attempt.quiz.quizDate)}</time></span>
            <span className="student-result-score">{attempt.result?.correct} / {attempt.quiz.questions.length} correct</span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
