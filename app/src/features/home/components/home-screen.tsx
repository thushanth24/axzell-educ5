import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, IconTile, Notice } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { DailyQuizCard } from '@/features/grades/daily-quiz-card';
import { GradeSelection } from '@/features/grades/grade-selection';
import { errorMessage } from '@/features/grades/grade-screen';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
import { readPreferredGrade, savePreferredGrade } from '@/storage/preferred-grade';
import type { GradeLevel } from '@/types/education';
import { quizRoute, resultRoute } from '@/utils/routes';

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

  return (
    <>
      <ScreenContainer
        tab
        title={grade ? ta.today : undefined}
        headerRight={grade ? (
          <Button
            label={ta.grade(grade)}
            accessibilityLabel={`${ta.changeGrade} · ${ta.grade(grade)}`}
            variant="secondary"
            icon="chevron-down"
            iconPosition="end"
            style={styles.gradeButton}
            onPress={() => { setError(undefined); setChoosing(true); }}
          />
        ) : undefined}
      >
        {grade === undefined ? <LoadingState /> : grade === null ? (
          <View style={styles.setup}>
            <IconTile name="school-outline" tone="yellow" />
            <AppText variant="hero" accessibilityRole="header" color={colors.textStrong}>{ta.pickGrade}</AppText>
            <AppText color={colors.muted}>{ta.rememberGrade}</AppText>
            {error ? <Notice alert>{error}</Notice> : null}
            <GradeSelection selectGrade={(value) => void choose(value)} disabled={saving} showHeading={false} />
          </View>
        ) : <TodayPractice key={grade} grade={grade} />}
      </ScreenContainer>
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

function TodayPractice({ grade }: { grade: GradeLevel }) {
  const router = useRouter();
  const { state, retry } = useDailyAttempt(grade);

  if (state.state === 'loading') return <LoadingState />;
  if (state.state === 'error') return <ErrorState message={errorMessage(state.error)} retry={retry} />;

  const { date, attempt } = state;
  return (
    <DailyQuizCard
      date={date}
      attempt={attempt}
      retry={retry}
      open={() => router.push(attempt?.result ? resultRoute(attempt) : quizRoute(grade))}
    />
  );
}

const styles = StyleSheet.create({
  setup: { gap: 14, paddingHorizontal: 4, paddingTop: 20 },
  gradeButton: { minHeight: 44, paddingHorizontal: 10 },
});
