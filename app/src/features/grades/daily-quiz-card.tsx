import { StyleSheet, View } from 'react-native';
import { AppText, Button, DemoNotice, Icon, IconTile, Panel, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import type { Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';

export function DailyQuizCard({ date, attempt, open, retry }: {
  date: string;
  attempt: Attempt | null;
  open: () => void;
  retry?: () => void;
}) {
  const completed = attempt?.status === 'completed';
  const inProgress = attempt?.status === 'in-progress';
  const answered = attempt ? Object.keys(attempt.answers).length : 0;
  const total = attempt?.quiz.questions.length ?? 0;
  const status = !attempt ? ta.unavailable : completed ? ta.completed : inProgress ? ta.inProgress : ta.available;

  return (
    <>
      <View style={styles.date}>
        <Icon name="calendar-outline" size={16} color={colors.primaryDark} />
        <AppText variant="small" color={colors.muted} style={ui.grow}>{formatQuizDate(date)}</AppText>
      </View>
      <Panel style={styles.card}>
        <IconTile name={completed ? 'trophy-outline' : 'book-outline'} tone={completed ? 'yellow' : 'mint'} />
        <AppText accessibilityRole="header" variant="title" color={colors.textStrong}>{status}</AppText>
        {inProgress ? (
          <View style={ui.stackSmall}>
            <View style={styles.progressRow}>
              <AppText variant="small" color={colors.muted}>{ta.answered}</AppText>
              <AppText variant="label" color={colors.primaryDark}>{answered} / {total}</AppText>
            </View>
            <ProgressBar value={answered} total={total} label={ta.answered} />
          </View>
        ) : completed && attempt.result ? (
          <AppText variant="heading" color={colors.primaryDark}>{ta.points} · {attempt.result.correct} / {total}</AppText>
        ) : attempt ? (
          <AppText color={colors.muted}>{ta.total} · {total}</AppText>
        ) : null}

        {attempt ? (
          <Button
            onPress={open}
            icon={completed ? 'arrow-forward' : 'play'}
            iconPosition={completed ? 'end' : 'start'}
            label={completed ? ta.viewResult : inProgress ? ta.resume : ta.start}
          />
        ) : retry ? (
          <Button variant="secondary" onPress={retry} icon="refresh-outline" label={ta.retry} />
        ) : null}
      </Panel>
      {attempt?.quiz.demo ? <DemoNotice /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  date: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 3 },
  card: { gap: 14, padding: 18 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
});
