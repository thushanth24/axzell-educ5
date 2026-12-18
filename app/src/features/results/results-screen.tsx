import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/screen-container';
import { Button, DemoNotice } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { useSavedResult } from '@/hooks/use-saved-result';
import type { GradeLevel } from '@/types/education';
import { quizRoute, resultRoute, useBack } from '@/utils/routes';
import { ResultSummary } from './result-summary';

export type SavedScreenProps = {
  grade: GradeLevel;
  id?: string;
  date?: string;
  initialFilter?: 'all' | 'needs-review';
};

export function ResultsScreen({ grade, id, date }: SavedScreenProps) {
  const router = useRouter();
  const back = useBack();
  const state = useSavedResult(grade, id, date);
  const result = state.state === 'ready' ? state.attempt.result : null;
  const needsReviewCount = result ? result.incorrect + result.unanswered : 0;

  return (
    <ScreenContainer title={ta.results} subtitle={ta.grade(grade)} back={back}>
      {state.state === 'loading' ? (
        <LoadingState />
      ) : state.state === 'error' ? (
        <ErrorState message={ta.localStorageError} />
      ) : state.state === 'empty' ? (
        <EmptyState message={ta.noLocalResult} label={ta.today} action={() => router.replace(quizRoute(grade))} />
      ) : (
        <>
          <ResultSummary attempt={state.attempt} />
          <Button
            label={ta.showAnswers}
            icon="book-outline"
            onPress={() => router.push(resultRoute(state.attempt, 'review'))}
          />
          {needsReviewCount > 0 ? (
            <Button
              label={`${ta.needsReviewAction} (${needsReviewCount})`}
              variant="secondary"
              icon="alert-circle-outline"
              onPress={() => router.push(resultRoute(state.attempt, 'review', 'needs-review'))}
            />
          ) : null}
          {state.attempt.quiz.demo ? <DemoNotice /> : null}
          <Button label={ta.backHome} variant="plain" onPress={() => router.dismissTo('/')} />
        </>
      )}
    </ScreenContainer>
  );
}
