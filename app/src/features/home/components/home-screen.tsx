import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Icon, IconTile, Notice } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, gradeColors, radius } from '@/constants/theme';
import { DailyQuizCard } from '@/features/grades/daily-quiz-card';
import { GradeSelection } from '@/features/grades/grade-selection';
import { errorMessage } from '@/features/grades/grade-screen';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
import { readPreferredGrade, savePreferredGrade } from '@/storage/preferred-grade';
import type { GradeLevel } from '@/types/education';
import { quizRoute, resultRoute } from '@/utils/routes';
import { showNativeGradePicker } from './native-grade-picker';

export function HomeScreen() {
  const [grade, setGrade] = useState<GradeLevel | null>();
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const writePending = useRef(false);

  useEffect(() => {
    let active = true;
    void readPreferredGrade().then((stored) => {
      if (active) setGrade(stored);
    }).catch(() => {
      if (!active) return;
      setGrade(null);
      setError(ta.gradeReadError);
    });
    return () => { active = false; };
  }, []);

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
      await savePreferredGrade(next);
      setGrade(next);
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
      {grade ? (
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
              style={({ pressed }) => [
                styles.gradeButton,
                { backgroundColor: gradeColors[grade].tint, borderColor: gradeColors[grade].accent },
                (pressed || saving) && styles.gradePressed,
              ]}
            >
              <AppText variant="label" color={gradeColors[grade].ink}>{ta.grade(grade)}</AppText>
              <Icon name="chevron-down" size={14} color={gradeColors[grade].ink} />
            </Pressable>
          )}
        />
      ) : (
        <ScreenContainer tab>
          {grade === undefined ? <LoadingState /> : (
            <View style={styles.setup}>
              <IconTile name="school-outline" tone="yellow" />
              <AppText variant="hero" accessibilityRole="header" color={colors.textStrong}>{ta.pickGrade}</AppText>
              <AppText color={colors.muted}>{ta.rememberGrade}</AppText>
              {error ? <Notice alert>{error}</Notice> : null}
              <GradeSelection selectGrade={(value) => void choose(value)} disabled={saving} showHeading={false} />
            </View>
          )}
        </ScreenContainer>
      )}
      {choosing && grade ? (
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
      title={ta.today}
      headerRight={gradeButton}
      refreshControl={Platform.OS !== 'web' ? (
        <RefreshControl refreshing={refreshing} onRefresh={() => void pullToRefresh()} tintColor={colors.primary} colors={[colors.primary]} />
      ) : undefined}
    >
      {error ? <Notice alert>{error}</Notice> : null}
      {state.state === 'loading' ? <LoadingState /> : state.state === 'error' ? (
        <ErrorState message={errorMessage(state.error)} retry={retry} />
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
  setup: { gap: 14, paddingHorizontal: 4, paddingTop: 20 },
  gradeButton: {
    minHeight: 44, paddingHorizontal: 12, paddingVertical: 7, flexDirection: 'row', alignItems: 'center',
    gap: 6, borderWidth: 1, borderRadius: radius.pill,
  },
  gradePressed: { opacity: 0.7 },
});
