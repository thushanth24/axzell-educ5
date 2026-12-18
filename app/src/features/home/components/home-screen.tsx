import { useRouter } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Icon, Notice } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, radius, size, space } from '@/constants/theme';
import { useStudentSession } from '@/features/auth/student-session-provider';
import { DailyQuizCard } from '@/features/grades/daily-quiz-card';
import { GradeSelection } from '@/features/grades/grade-selection';
import { errorMessage } from '@/features/grades/grade-screen';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
import type { GradeLevel } from '@/types/education';
import { quizRoute, resultRoute } from '@/utils/routes';
import { QuizError } from '@/utils/validation';
import { showNativeGradePicker } from './native-grade-picker';

export function HomeScreen() {
  const { profile, changeGrade } = useStudentSession();
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const writePending = useRef(false);

  if (!profile) return <ScreenContainer tab><LoadingState /></ScreenContainer>;
  const { grade } = profile;

  async function choose(next: GradeLevel) {
    if (writePending.current) return;
    if (grade === next) {
      setChoosing(false);
      return;
    }

    writePending.current = true;
    setSaving(true);
    setError(undefined);
    try {
      await changeGrade(next);
      setChoosing(false);
    } catch {
      setError(ta.gradeSaveError);
    } finally {
      writePending.current = false;
      setSaving(false);
    }
  }

  function openGradePicker(current: GradeLevel) {
    setError(undefined);
    if (!showNativeGradePicker(current, (next) => void choose(next))) setChoosing(true);
  }

  return (
    <>
      <TodayPractice
        key={grade}
        grade={grade}
        error={choosing ? undefined : error}
        gradeButton={(
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${ta.changeGrade} · ${ta.grade(grade)}`}
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={() => openGradePicker(grade)}
            style={({ pressed }) => [styles.gradeButton, (pressed || saving) && styles.gradePressed]}
          >
            <AppText variant="label" color={colors.primaryDark} style={styles.gradeLabel}>{ta.grade(grade)}</AppText>
            <Icon name="chevron-down" size={13} color={colors.primaryDark} />
          </Pressable>
        )}
      />
      {choosing ? (
        <Overlay title={ta.changeGrade} close={() => setChoosing(false)} dismissible={!saving} sheet>
          {error ? <Notice alert>{error}</Notice> : null}
          <GradeSelection
            selectedGrade={grade}
            selectGrade={(value) => void choose(value)}
            disabled={saving}
            showHeading={false}
          />
        </Overlay>
      ) : null}
    </>
  );
}

function TodayPractice({ grade, gradeButton, error }: { grade: GradeLevel; gradeButton: ReactNode; error?: string }) {
  const router = useRouter();
  const { state, retry, refresh } = useDailyAttempt(grade);
  const [refreshing, setRefreshing] = useState(false);

  async function pullToRefresh() {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <ScreenContainer
      tab
      headerRight={gradeButton}
      refreshControl={Platform.OS !== 'web' ? (
        <RefreshControl refreshing={refreshing} onRefresh={() => void pullToRefresh()} tintColor={colors.primary} colors={[colors.primary]} />
      ) : undefined}
    >
      <AppText accessibilityRole="header" variant="hero" color={colors.textStrong}>{ta.today}</AppText>
      {error ? <Notice alert>{error}</Notice> : null}
      {state.state === 'loading' ? <LoadingState /> : state.state === 'error' ? (
        <ErrorState message={errorMessage(state.error)} retry={retry}
          offline={state.error instanceof QuizError && state.error.code === 'network'} />
      ) : (
        <DailyQuizCard
          date={state.date}
          attempt={state.attempt}
          retry={retry}
          open={() => router.push(state.attempt?.result ? resultRoute(state.attempt) : quizRoute(grade))}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  gradeButton: {
    minHeight: size.touch, minWidth: size.touch, paddingHorizontal: space.md, paddingVertical: space.sm,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
    backgroundColor: colors.sage, borderRadius: radius.control,
  },
  gradeLabel: { flexShrink: 1 },
  gradePressed: { opacity: 0.7 },
});
