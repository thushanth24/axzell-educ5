import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AppState, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScreenContainer, ScreenFrame, screenStyles } from '@/components/layout/screen-container';
import { AppText } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, contentWidth, radius, size, space } from '@/constants/theme';
import { answerStates, statuses } from '@/features/results/result-summary';
import type { SavedScreenProps } from '@/features/results/results-screen';
import { VideoModal } from '@/features/video/video-explanation';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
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
  const { wrapReviewFilters: wrapFilters, workspaceWidth, gutter } = useResponsiveLayout();
  const state = useSavedResult(grade, id, date);
  const back = useBack();
  const router = useRouter();
  const [filter, setFilter] = useState<ReviewFilter>(initialFilter);
  const [video, setVideo] = useState<string | null>(null);
  const [focusedFilter, setFocusedFilter] = useState<ReviewFilter | null>(null);
  const filterScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const filterPositions = useRef<Partial<Record<ReviewFilter, number>>>({});
  useEffect(() => {
    if (!wrapFilters && filterPositions.current[filter] !== undefined) {
      filterScroll.current?.scrollTo({ x: Math.max(0, filterPositions.current[filter] - gutter), animated: false });
    }
  }, [filter, gutter, wrapFilters]);
  const attempt = state.state === 'ready' ? state.attempt : null;
  const data = useMemo(() => {
    if (!attempt?.result) return [];
    const reviews = attempt.result.reviews;
    return attempt.quiz.questions
      .map((question, index) => ({ question, marked: reviews[index], number: index + 1 }))
      .filter(({ marked }) => filter === 'all' || (filter === 'needs-review' ? marked.status !== 'correct' : marked.status === filter));
  }, [attempt, filter]);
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
          <EmptyState message={ta.noLocalResult} label={ta.practiceTab} action={() => router.replace(quizRoute(grade, date))} />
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
  const filterControls = filters.map(({ key, label }) => {
    const active = key === filter;
    return (
      <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: active }}
        aria-pressed={active} onPress={() => setFilter(key)}
        onFocus={() => setFocusedFilter(key)} onBlur={() => setFocusedFilter(null)}
        onLayout={({ nativeEvent }) => {
          const x = nativeEvent.layout.x;
          filterPositions.current[key] = x;
          if (active && !wrapFilters) filterScroll.current?.scrollTo({ x: Math.max(0, x - gutter), animated: false });
        }}
        style={({ pressed }) => [styles.filter, active && styles.active, focusedFilter === key && styles.focus, pressed && styles.pressed]}>
        <AppText variant="label" color={active ? colors.white : colors.textStrong}>{label} ({counts[key]})</AppText>
      </Pressable>
    );
  });

  return (
    <>
      <ScreenFrame
        title={ta.review}
        subtitle={`${ta.grade(grade)} · ${formatQuizDate(quiz.quizDate)}`}
        back={back}
        topBar={
          <View style={[styles.filterSurface, wrapFilters && { maxWidth: workspaceWidth }]}>
            {wrapFilters ? (
              <View style={[styles.filterRow, styles.wrapFilters, { paddingHorizontal: gutter }]} accessibilityLabel={ta.filter}>
                {filterControls}
              </View>
            ) : (
              <ScrollView ref={filterScroll} horizontal persistentScrollbar showsHorizontalScrollIndicator contentContainerStyle={[styles.filterRow, { paddingHorizontal: gutter }]} accessibilityLabel={ta.filter}>
                {filterControls}
              </ScrollView>
            )}
          </View>
        }
      >
        <FlatList
          key={filter}
          data={data}
          keyExtractor={({ question }) => question.id}
          contentContainerStyle={[screenStyles.content, { paddingHorizontal: gutter }]}
          initialNumToRender={3}
          maxToRenderPerBatch={4}
          windowSize={5}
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
  },
  filterRow: { gap: space.sm, paddingVertical: space.sm, paddingHorizontal: space.xl },
  wrapFilters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  filter: {
    maxWidth: '100%',
    minHeight: size.touch,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: colors.lineStrong,
  },
  focus: { borderColor: colors.focus },
  active: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  pressed: { opacity: 0.78 },
});
