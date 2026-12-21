import { useRouter } from 'expo-router';
import type { Attempt, GradeLevel } from '@/types/education';

export function useBack(fallback: '/practice' | '/' = '/practice') {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace(fallback);
  };
}

export const quizRoute = (grade: GradeLevel, date?: string) => ({
  pathname: '/quiz/[grade]' as const,
  params: { grade: String(grade), ...(date ? { date } : {}) },
});

export function resultRoute(
  attempt: Attempt,
  screen: 'results' | 'review' = 'results',
  filter?: 'needs-review'
) {
  return {
    pathname: screen === 'results' ? ('/results/[grade]' as const) : ('/review/[grade]' as const),
    params: {
      grade: String(attempt.quiz.grade),
      attempt: attempt.quiz.id,
      date: attempt.quiz.quizDate,
      ...(filter ? { filter } : {}),
    },
  };
}
