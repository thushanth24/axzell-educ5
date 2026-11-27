import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScreenContainer, ScreenFrame, screenStyles } from '@/components/layout/screen-container';
import { AppText, DemoNotice } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, contentWidth, radius } from '@/constants/theme';
import { answerStates, statuses } from '@/features/results/result-summary';
import type { SavedScreenProps } from '@/features/results/results-screen';
import { VideoModal } from '@/features/video/video-explanation';
import { useSavedResult } from '@/hooks/use-saved-result';
import type { AnswerStatus } from '@/types/education';
import { formatQuizDate } from '@/utils/date';
import { quizRoute, useBack } from '@/utils/routes';
import { AnswerReviewCard } from './answer-review-card';

type ReviewFilter = AnswerStatus | 'needs-review' | 'all';

const filters: readonly { key: ReviewFilter; label: string }[] = [
  { key: 'all', label: ta.all },
  { key: 'needs-review', label: ta.needsReviewFilter },
  ...statuses.map((key) => ({ key, label: answerStates[key].label })),
];

export function ReviewScreen({ grade, id, date, initialFilter = 'all' }: SavedScreenProps) {
  const state = useSavedResult(grade, id, date);
  const back = useBack();
  const router = useRouter();
  const [filter, setFilter] = useState<ReviewFilter>(initialFilter);
  const [video, setVideo] = useState<string | null>(null);
  const watch = useCallback((key: string) => setVideo(key), []);

  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener('change', (value) => {
        if (value === 'background') setVideo(null);
      });
      return () => {
        subscription.remove();
        setVideo(null);
      };
    }, [])
  );

  if (state.state !== 'ready' || !state.attempt.result) {
    return (
      <ScreenContainer title={ta.review} back={back}>
        {state.state === 'loading' ? (
          <LoadingState />
        ) : state.state === 'error' ? (
          <ErrorState message={ta.localStorageError} />
        ) : (
          <EmptyState message={ta.noLocalResult} label={ta.today} action={() => router.replace(quizRoute(grade))} />
        )}
      </ScreenContainer>
    );
  }

  const { quiz, result } = state.attempt;
  const counts: Record<ReviewFilter, number> = {
    all: quiz.questions.length,
    'needs-review': result.incorrect + result.unanswered,
    correct: result.correct,
    incorrect: result.incorrect,
    unanswered: result.unanswered,
  };
  const data = quiz.questions
    .map((question, index) => ({ question, marked: result.reviews[index], number: index + 1 }))
    .filter(({ marked }) => {
      if (filter === 'all') return true;
      if (filter === 'needs-review') return marked.status !== 'correct';
      return marked.status === filter;
    });

  return (
    <>
      <ScreenFrame
        title={ta.review}
        subtitle={`${ta.grade(grade)} · ${formatQuizDate(quiz.quizDate)}`}
        back={back}
        topBar={
          <View style={styles.filterSurface}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow} accessibilityLabel={ta.filter}>
              {filters.map(({ key, label }) => {
                const active = key === filter;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    aria-pressed={active}
                    onPress={() => setFilter(key)}
                    style={({ pressed }) => [styles.filter, active && styles.active, pressed && styles.pressed]}
                  >
                    <AppText variant="small" color={active ? colors.white : colors.textStrong}>
                      {label} ({counts[key]})
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
      >
        <FlatList
          key={filter}
          data={data}
          keyExtractor={({ question }) => question.id}
          contentContainerStyle={screenStyles.content}
          initialNumToRender={3}
          maxToRenderPerBatch={4}
          windowSize={5}
          ListHeaderComponent={quiz.demo ? <DemoNotice /> : undefined}
          renderItem={({ item }) => <AnswerReviewCard {...item} total={quiz.questions.length} watch={watch} />}
          ListEmptyComponent={<EmptyState message={ta.noMatches} />}
        />
      </ScreenFrame>
      {video ? <VideoModal key={video} id={video} close={() => setVideo(null)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  filterSurface: {
    width: '100%', maxWidth: contentWidth, alignSelf: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.lineStrong,
  },
  filterRow: { gap: 7, paddingVertical: 8, paddingHorizontal: 16 },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  active: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  pressed: { opacity: 0.78 },
});
