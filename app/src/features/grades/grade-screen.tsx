import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/screen-container';
import { MotivationalMessage } from '@/components/ui/motivational-message';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
import type { GradeLevel } from '@/types/education';
import { quizRoute, resultRoute, useBack } from '@/utils/routes';
import { QuizError } from '@/utils/validation';
import { DailyQuizCard } from './daily-quiz-card';

export function errorMessage(error: unknown) {
  if (!(error instanceof QuizError)) return ta.error;
  if (error.code === 'configuration') return ta.configError;
  if (error.code === 'storage') return ta.localStorageError;
  if (error.code === 'unavailable') return ta.unavailable;
  return ta.error;
}

export function GradeScreen({ grade }: { grade: GradeLevel }) {
  const back = useBack();
  return <ScreenContainer title={ta.grade(grade)} back={back}>
    <GradePractice grade={grade} />
  </ScreenContainer>;
}

export function GradePractice({ grade }: { grade: GradeLevel }) {
  const router = useRouter();
  const { state, retry } = useDailyAttempt(grade);

  return <>
    {state.state === 'loading' ? <LoadingState /> : state.state === 'error'
      ? <ErrorState message={errorMessage(state.error)} retry={retry}
        offline={state.error instanceof QuizError && state.error.code === 'network'} />
      : <>
        <DailyQuizCard date={state.date} attempt={state.attempt} retry={retry}
          open={() => router.push(state.attempt?.result ? resultRoute(state.attempt) : quizRoute(grade))} />
        <MotivationalMessage date={state.date} />
      </>}
  </>;
}
