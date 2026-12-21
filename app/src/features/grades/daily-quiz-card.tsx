import { StyleSheet, View } from 'react-native';
import { AppText, Button, Icon, ui } from '@/components/ui/primitives';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import type { Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';

export function DailyQuizCard({ date, attempt, open, retry, featured = false }: {
  date: string;
  featured?: boolean;
  attempt: Attempt | null;
  open: () => void;
  retry?: () => void;
}) {
  const { short } = useResponsiveLayout();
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
    <View style={[styles.surface, styles.body, !featured && styles.paper, short && styles.short]}>
      <View style={ui.row}>
        <Icon name="book-outline" color={featured ? colors.gold : colors.blue} />
        <AppText style={ui.grow} variant="small" color={featured ? colors.gold : colors.blue}>{formatQuizDate(date)}</AppText>
      </View>
      <View style={styles.details}>
        <AppText variant={short ? 'label' : 'heading'} accessibilityRole="header" color={featured ? colors.white : colors.textStrong}>{status}</AppText>
        {!short && <AppText variant="small" color={featured ? colors.onForest : colors.muted}>
          {completed && attempt.result ? `${ta.points} · ${attempt.result.correct} / ${total}` : ta.quizDetails(total)}
        </AppText>}
      </View>
      {inProgress && <View style={styles.details}>
        <View style={styles.progressRow}>
          <AppText variant="small" color={featured ? colors.onForest : colors.blue}>{ta.answered}</AppText>
          <AppText variant="label" color={featured ? colors.white : colors.blue}>{answered} / {total}</AppText>
        </View>
        <ProgressBar value={answered} total={total} label={ta.answered} gold={featured} />
      </View>}
      <Button variant={featured ? 'inverse' : 'primary'} label={completed ? ta.viewResult : inProgress ? ta.resume : ta.start}
        icon="arrow-forward" iconPosition="end" onPress={open} />
    </View>
  );
}

const styles = StyleSheet.create({
  surface: { backgroundColor: colors.forest, overflow: 'hidden', borderRadius: radius.hero },
  body: { padding: space.xl, gap: space.lg },
  paper: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1 },
  short: { padding: space.md, gap: space.sm },
  details: { gap: space.xs },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
});
