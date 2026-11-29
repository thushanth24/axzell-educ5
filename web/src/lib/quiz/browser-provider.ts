import type { GradeLevel, Quiz, QuizResult, Submission } from "@/types/education";
import { QuizError } from "./model";

export async function fetchDailyQuiz(grade: GradeLevel, signal: AbortSignal): Promise<{ date: string; quiz: Quiz | null }> {
  const response = await fetch(`/api/quiz/${grade}`, { cache: "no-store", signal });
  if (!response.ok) throw new Error("Quiz request failed");
  return response.json();
}

export async function submitDailyQuiz({ quizId, grade, answers, attemptKey }: Submission): Promise<QuizResult> {
  const response = await fetch(`/api/quiz/${grade}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quizId, answers, attemptKey }),
    signal: AbortSignal.timeout(18000),
  });
  if (response.status === 404) throw new QuizError("unavailable");
  if (!response.ok) throw new Error("Quiz submission failed");
  return response.json();
}
