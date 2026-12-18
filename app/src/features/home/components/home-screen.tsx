import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, RefreshControl } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText } from '@/components/ui/primitives';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { useStudentSession } from '@/features/auth/student-session-provider';
import { DailyQuizCard } from '@/features/grades/daily-quiz-card';
import { errorMessage } from '@/features/grades/grade-screen';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
import type { GradeLevel } from '@/types/education';
import { quizRoute, resultRoute } from '@/utils/routes';
import { QuizError } from '@/utils/validation';

export function HomeScreen() {
  const { profile } = useStudentSession();

  if (!profile) return <ScreenContainer tab><LoadingState /></ScreenContainer>;
  return <TodayPractice key={`${profile.id}:${profile.grade}`} grade={profile.grade} />;
}

function TodayPractice({ grade }: { grade: GradeLevel }) {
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
      subtitle={ta.grade(grade)}
      refreshControl={Platform.OS !== 'web' ? (
        <RefreshControl refreshing={refreshing} onRefresh={() => void pullToRefresh()} tintColor={colors.primary} colors={[colors.primary]} />
      ) : undefined}
    >
      <AppText accessibilityRole="header" variant="hero" color={colors.textStrong}>{ta.today}</AppText>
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
