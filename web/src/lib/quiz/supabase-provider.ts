import { createQuizSupabase } from "@/lib/supabase/client";
import type { Quiz, QuizProvider, QuizResult } from "@/types/education";
import { QuizError, validateQuiz } from "./model";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function createSupabaseProvider(): QuizProvider {
  const supabase = createQuizSupabase();
  return {
    async getDailyQuiz(grade) {
      const { data, error } = await supabase.rpc("get_daily_quiz", { p_grade: grade });
      if (error) throw error;
      if (data === null) return null;
      const quiz = data as Quiz;
      validateQuiz(quiz);
      return quiz;
    },
    async submit({ grade, quizId, answers, attemptKey }) {
      if (!uuid.test(quizId) || Object.entries(answers).some(([question, option]) => !uuid.test(question) || !uuid.test(option))) {
        throw new QuizError("invalid");
      }
      const { data, error } = await supabase.rpc("submit_daily_quiz", {
        p_grade: grade, p_quiz_id: quizId, p_answers: answers, ...(attemptKey ? { p_attempt_key: attemptKey } : {}),
      });
      if (error?.code === "P0002") throw new QuizError("unavailable");
      if (error?.code === "22023") throw new QuizError("invalid");
      if (error) throw error;
      return data as QuizResult;
    },
  };
}
