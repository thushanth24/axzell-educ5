import type { Answers, GradeLevel, QuizProvider, QuizResult } from '../types/education';
import { isQuiz, QuizError, uuidPattern } from '../utils/validation';

type QuizRpcCall =
  | [name: 'get_daily_quiz', args: { p_grade: GradeLevel }]
  | [name: 'submit_daily_quiz', args: { p_grade: GradeLevel; p_quiz_id: string; p_answers: Answers; p_attempt_key?: string }];
type QuizRpc = (...args: QuizRpcCall) => PromiseLike<{ data: unknown; error: { code?: string } | null; status: number }>;

export function createSupabaseProvider(rpc: QuizRpc): QuizProvider {
  return {
    async getDailyQuiz(grade) {
      const { data, error, status } = await rpc('get_daily_quiz', { p_grade: grade });
      if (error) throw new QuizError(status === 0 || status === 408 || status === 429 || status >= 500 ? 'network' : 'invalid');
      if (data === null) return null;
      if (!isQuiz(data) || data.grade !== grade || data.demo || !uuidPattern.test(data.id)) throw new QuizError('invalid');
      return data;
    },
    async submit({ grade, quizId, answers, attemptKey }) {
      if (!uuidPattern.test(quizId) ||
          Object.entries(answers).some(([question, option]) => !uuidPattern.test(question) || !uuidPattern.test(option))) {
        throw new QuizError('invalid');
      }
      const { data, error, status } = await rpc('submit_daily_quiz', {
        p_grade: grade, p_quiz_id: quizId, p_answers: answers, ...(attemptKey ? { p_attempt_key: attemptKey } : {}),
      });
      if (error?.code === 'P0002') throw new QuizError('unavailable');
      if (error?.code === '22023') throw new QuizError('invalid');
      if (error) throw new QuizError(status === 0 || status === 408 || status === 429 || status >= 500 ? 'network' : 'invalid');
      // The repository validates every review against the locally saved public question set.
      return data as QuizResult;
    },
  };
}
