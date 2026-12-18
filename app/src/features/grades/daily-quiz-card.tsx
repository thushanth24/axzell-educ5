import { StyleSheet, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { AppText, Button, DemoNotice, Icon, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, radius, size, space } from '@/constants/theme';
import type { Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';

export function DailyQuizCard({ date, attempt, open, retry }: {
  date: string;
  attempt: Attempt | null;
  open: () => void;
  retry?: () => void;
}) {
  if (!attempt) {
    return (
      <EmptyState icon="calendar-outline" message={ta.unavailable}
        detail={`${formatQuizDate(date)}\n${ta.unavailableHelp}`} label={ta.retry} action={retry} />
    );
  }

  const completed = attempt.status === 'completed';
  const inProgress = attempt.status === 'in-progress';
  const answered = Object.keys(attempt.answers).length;
  const total = attempt.quiz.questions.length;
  const status = completed ? ta.completed : inProgress ? ta.inProgress : ta.available;

  return (
    <>
      <BrandSurface>
        <View style={ui.row}>
          <View style={styles.symbol}>
            <Icon name={completed ? 'trophy-outline' : 'book-outline'} color={colors.goldLight} />
          </View>
          <View style={ui.grow}>
            <AppText variant="label" color={colors.onForest}>{formatQuizDate(date)}</AppText>
          </View>
        </View>

        <View style={styles.details}>
          <AppText variant="title" accessibilityRole="header" color={colors.white}>{status}</AppText>
          {completed && attempt.result ? (
            <AppText variant="label" color={colors.goldLight}>{ta.points} · {attempt.result.correct} / {total}</AppText>
          ) : (
            <AppText color={colors.onForest}>{ta.quizDetails(total)}</AppText>
          )}
        </View>

        {inProgress && (
          <View style={styles.details}>
            <View style={styles.progressRow}>
              <AppText variant="small" color={colors.onForest}>{ta.answered}</AppText>
              <AppText variant="label" color={colors.white}>{answered} / {total}</AppText>
            </View>
            <ProgressBar value={answered} total={total} label={ta.answered} gold />
          </View>
        )}

        <Button variant="inverse" label={completed ? ta.viewResult : inProgress ? ta.resume : ta.start}
          icon="arrow-forward" iconPosition="end" onPress={open} />
      </BrandSurface>
      {attempt.quiz.demo && <DemoNotice />}
    </>
  );
}

const styles = StyleSheet.create({
  symbol: {
    width: size.touch, height: size.touch, borderRadius: radius.icon, backgroundColor: colors.forestLight,
    alignItems: 'center', justifyContent: 'center',
  },
  details: { gap: space.xs },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
});
