import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { demoMode, quizProvider } from '@/services/quiz-provider';
import { useProfileAttempts } from '@/hooks/use-profile-attempts';
import type { Attempt, GradeLevel } from '@/types/education';
import { colomboDate, nextColomboMidnight } from '@/utils/date';
import { QuizError } from '@/utils/validation';

type State =
  | { state: 'loading' }
  | { state: 'ready'; date: string; attempt: Attempt | null }
  | { state: 'error'; date: string; error: unknown };

export function useDailyAttempt(grade: GradeLevel, requestedDate?: string) {
  const attempts = useProfileAttempts();
  const [state, setState] = useState<State>({ state: 'loading' });
  const reload = useRef<(() => Promise<void>) | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    let count = 0;
    let rollover: ReturnType<typeof setTimeout>;
    let pending: { date: string; request: Promise<void> } | undefined;
    function run() {
      clearTimeout(rollover);
      rollover = setTimeout(run, Math.max(nextColomboMidnight() - Date.now() + 300, 500));
      const date = requestedDate ?? colomboDate();
      if (pending?.date === date) return pending.request;
      const request = load(date);
      pending = { date, request };
      void request.then(() => { if (pending?.request === request) pending = undefined; });
      return request;
    }

    async function load(date: string) {
      if (!attempts) return;
      const current = ++count;
      const show = (value: State) => { if (active && current === count) setState(value); };
      try {
        const cached = await attempts.findDay(grade, date, demoMode);
        if (cached) {
          show({ state: 'ready', date, attempt: cached });
          return;
        }
        const provider = quizProvider();
        const quiz = date < colomboDate() ? await provider.getPastQuiz(grade, date) : await provider.getDailyQuiz(grade);
        if (quiz && (quiz.quizDate !== date || quiz.demo !== demoMode)) {
          // The RPC is authoritative. Guard against midnight crossing during a request.
          if (!requestedDate && quiz.quizDate === colomboDate() && quiz.demo === demoMode) {
            show({ state: 'ready', date: quiz.quizDate, attempt: await attempts.cache(quiz) });
            return;
          }
          throw new QuizError('unavailable');
        }
        show({ state: 'ready', date, attempt: quiz ? await attempts.cache(quiz) : null });
      } catch (error) {
        show({ state: 'error', date, error });
      }
    }

    reload.current = run;
    void run();
    const subscription = AppState.addEventListener('change', (value) => { if (value === 'active') void run(); });
    return () => { active = false; reload.current = null; clearTimeout(rollover); subscription.remove(); };
  }, [attempts, grade, requestedDate]));

  return {
    state,
    refresh: () => reload.current?.(),
    retry: () => { setState({ state: 'loading' }); void reload.current?.(); },
  };
}
