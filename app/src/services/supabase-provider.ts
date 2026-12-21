import type { Answers, GradeLevel, QuizProvider, QuizResult, QuizSummary, Submission } from '../types/education';
import { isQuiz, MAX_COMPATIBLE_QUESTION_COUNT, MIN_COMPATIBLE_QUESTION_COUNT, QuizError, uuidPattern } from '../utils/validation';
import { isQuizDate } from '../utils/date';

type QuizRpcCall =
  | [name: 'get_daily_quiz', args: { p_grade: GradeLevel }]
  | [name: 'list_past_quizzes', args: { p_grade: GradeLevel; p_before_date?: string }]
  | [name: 'get_past_quiz', args: { p_grade: GradeLevel; p_date: string }]
  | [name: 'submit_daily_quiz', args: { p_grade: GradeLevel; p_quiz_id: string; p_answers: Answers; p_attempt_key?: string }];
type QuizRpc = (...args: QuizRpcCall) => PromiseLike<{ data: unknown; error: { code?: string } | null; status: number }>;

function requestError(status: number) {
  return new QuizError(status === 0 || status === 408 || status === 429 || status >= 500 ? 'network' : 'invalid');
}

function readQuiz(data: unknown, grade: GradeLevel, date?: string) {
  if (data === null) return null;
  if (!isQuiz(data) || data.grade !== grade || data.demo || !uuidPattern.test(data.id) || (date && data.quizDate !== date)) {
    throw new QuizError('invalid');
  }
  return data;
}

export function createSupabaseProvider(rpc: QuizRpc, archiveRpc: QuizRpc = rpc): QuizProvider {
  async function submit(call: QuizRpc, { grade, quizId, answers, attemptKey }: Submission) {
    if (!uuidPattern.test(quizId) ||
        Object.entries(answers).some(([question, option]) => !uuidPattern.test(question) || !uuidPattern.test(option))) {
      throw new QuizError('invalid');
    }
    const { data, error, status } = await call('submit_daily_quiz', {
      p_grade: grade, p_quiz_id: quizId, p_answers: answers, ...(attemptKey ? { p_attempt_key: attemptKey } : {}),
    });
    if (error?.code === 'P0002') throw new QuizError('unavailable');
    if (error?.code === '22023') throw new QuizError('invalid');
    if (error) throw requestError(status);
    return data as QuizResult;
  }

  return {
    async getDailyQuiz(grade) {
      const { data, error, status } = await rpc('get_daily_quiz', { p_grade: grade });
      if (error) throw requestError(status);
      return readQuiz(data, grade);
    },
    async listPastQuizzes(grade, before) {
      if (before && !isQuizDate(before)) throw new QuizError('invalid');
      const { data, error, status } = await archiveRpc('list_past_quizzes', {
        p_grade: grade, ...(before ? { p_before_date: before } : {}),
      });
      if (error) throw requestError(status);
      if (!Array.isArray(data) || data.length > 21) throw new QuizError('invalid');
      const seen = new Set<string>();
      for (const item of data) {
        if (!item || typeof item !== 'object' || !uuidPattern.test(item.id) || item.grade !== grade ||
            !isQuizDate(item.quizDate) || (before && item.quizDate >= before) || seen.has(item.id) ||
            !Number.isInteger(item.questionCount) || item.questionCount < MIN_COMPATIBLE_QUESTION_COUNT ||
            item.questionCount > MAX_COMPATIBLE_QUESTION_COUNT) throw new QuizError('invalid');
        seen.add(item.id);
      }
      return (data as QuizSummary[]).sort((a, b) => b.quizDate.localeCompare(a.quizDate));
    },
    async getPastQuiz(grade, date) {
      if (!isQuizDate(date)) throw new QuizError('invalid');
      const { data, error, status } = await archiveRpc('get_past_quiz', { p_grade: grade, p_date: date });
      if (error) throw requestError(status);
      return readQuiz(data, grade, date);
    },
    submit: submission => submit(rpc, submission),
    submitPast: submission => submit(archiveRpc, submission),
  };
}
