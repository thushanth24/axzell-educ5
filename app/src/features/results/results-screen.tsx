import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AdaptiveColumns } from '@/components/layout/adaptive-columns';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, IconTile, Panel, ui } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { colors } from '@/constants/theme';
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
    <ScreenContainer layout="workspace" title={ta.results} subtitle={ta.grade(grade)} back={back}>
      {state.state === 'loading' ? (
        <LoadingState />
      ) : state.state === 'error' ? (
        <ErrorState message={ta.localStorageError} />
      ) : state.state === 'empty' ? (
        <EmptyState message={ta.noLocalResult} label={ta.practiceTab} action={() => router.replace(quizRoute(grade, date))} />
      ) : (
        <AdaptiveColumns primary={<ResultSummary attempt={state.attempt} />} secondary={<Panel>
          <View style={ui.row}>
            <IconTile name="bulb-outline" tone="yellow" />
            <AppText style={ui.grow} variant="heading" accessibilityRole="header">{ta.reviewNext}</AppText>
          </View>
          <AppText color={colors.muted}>{needsReviewCount > 0 ? ta.reviewMissedLearning : ta.reviewLearning}</AppText>
          {needsReviewCount > 0 ? (
            <Button
              label={`${ta.needsReviewAction} (${needsReviewCount})`}
              icon="book-outline"
              onPress={() => router.push(resultRoute(state.attempt, 'review', 'needs-review'))}
            />
          ) : null}
          <Button label={ta.showAnswers} icon="book-outline" variant={needsReviewCount > 0 ? 'secondary' : 'primary'}
            onPress={() => router.push(resultRoute(state.attempt, 'review'))} />
          <Button label={ta.backHome} variant="plain" onPress={() => router.dismissTo('/')} />
        </Panel>} />
      )}
    </ScreenContainer>
  );
}
