import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { demoMode } from '@/services/quiz-provider';
import { useProfileAttempts } from '@/hooks/use-profile-attempts';
import type { Attempt, GradeLevel } from '@/types/education';
import { colomboDate, isQuizDate } from '@/utils/date';
import { validId } from '@/utils/validation';

type State = { state: 'loading' } | { state: 'empty' } | { state: 'error' } | { state: 'ready'; attempt: Attempt };

export function useSavedResult(grade: GradeLevel, id?: string, date?: string) {
  const attempts = useProfileAttempts();
  const [state, setState] = useState<State>({ state: 'loading' });
  useFocusEffect(useCallback(() => {
    if (!attempts) return;
    let active = true;
    const request = id || date
      ? validId(id) && isQuizDate(date) ? attempts.read(grade, date, id) : Promise.resolve(null)
      : attempts.findDay(grade, colomboDate(), demoMode);
    void request.then((attempt) => {
      if (active) setState(attempt?.result ? { state: 'ready', attempt } : { state: 'empty' });
    }, () => { if (active) setState({ state: 'error' }); });
    return () => { active = false; };
  }, [attempts, grade, id, date]));
  return state;
}
