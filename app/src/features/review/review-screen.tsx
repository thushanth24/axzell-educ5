import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { ScreenContainer, ScreenFrame, screenStyles } from '@/components/layout/screen-container';
import { AppText, DemoNotice, ui } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import { answerStates, statuses } from '@/features/results/result-summary';
import type { SavedScreenProps } from '@/features/results/results-screen';
import { VideoModal } from '@/features/video/video-explanation';
import { useSavedResult } from '@/hooks/use-saved-result';
import type { AnswerStatus } from '@/types/education';
import { formatQuizDate } from '@/utils/date';
import { quizRoute, useBack } from '@/utils/routes';
import { AnswerReviewCard } from './answer-review-card';

const filters = [{ key: 'all', label: ta.all }, ...statuses.map((key) => ({ key, label: answerStates[key].label }))] as const;

export function ReviewScreen({ grade, id, date }: SavedScreenProps) {
  const state = useSavedResult(grade, id, date);
  const back = useBack();
  const router = useRouter();
  const [filter, setFilter] = useState<AnswerStatus | 'all'>('all');
  const [video, setVideo] = useState<string | null>(null);
  const watch = useCallback((key: string) => setVideo(key), []);

  useFocusEffect(useCallback(() => {
    const subscription = AppState.addEventListener('change', (value) => { if (value === 'background') setVideo(null); });
    return () => { subscription.remove(); setVideo(null); };
  }, []));

  if (state.state !== 'ready' || !state.attempt.result) {
    return <ScreenContainer title={ta.review} back={back}>
      {state.state === 'loading' ? <LoadingState /> : state.state === 'error'
        ? <ErrorState message={ta.localStorageError} />
        : <EmptyState message={ta.noLocalResult} label={ta.today} action={() => router.replace(quizRoute(grade))} />}
    </ScreenContainer>;
  }

  const { quiz, result } = state.attempt;
  const data = quiz.questions.map((question, index) => ({ question, marked: result.reviews[index], number: index + 1 }))
    .filter(({ marked }) => filter === 'all' || marked.status === filter);

  return <>
    <ScreenFrame title={ta.review} subtitle={ta.grade(grade)} back={back}>
      <FlatList
        data={data} keyExtractor={({ question }) => question.id}
        contentContainerStyle={screenStyles.content} initialNumToRender={3} maxToRenderPerBatch={4} windowSize={5}
        ListHeaderComponent={
          <View style={ui.stack}>
            <AppText variant="small" color={colors.muted}>{formatQuizDate(quiz.quizDate)}</AppText>
            {quiz.demo && <DemoNotice />}
            <View style={ui.wrap} accessibilityLabel={ta.filter}>
              {filters.map(({ key, label }) => <Pressable key={key} accessibilityRole="button"
                accessibilityState={{ selected: key === filter }} onPress={() => setFilter(key)}
                style={[styles.filter, key === filter && styles.active]}>
                <AppText variant="small" color={colors.primaryDark}>{label}</AppText>
              </Pressable>)}
            </View>
          </View>}
        renderItem={({ item }) => <AnswerReviewCard {...item} total={quiz.questions.length} watch={watch} />}
        ListEmptyComponent={<EmptyState message={ta.noMatches} />}
      />
    </ScreenFrame>
    {video && <VideoModal key={video} id={video} close={() => setVideo(null)} />}
  </>;
}

const styles = StyleSheet.create({
  filter: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: radius.control,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, maxWidth: '100%',
  },
  active: { backgroundColor: colors.sage, borderColor: colors.activeLine },
});
