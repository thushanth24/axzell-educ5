import { Image, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { AppText, Button, Icon, ui } from '@/components/ui/primitives';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import type { Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';

export function DailyQuizCard({ date, attempt, open, retry, dashboard = false }: {
  date: string;
  dashboard?: boolean;
  attempt: Attempt | null;
  open: () => void;
  retry?: () => void;
}) {
  const { short, fontScale } = useResponsiveLayout();
  const [width, setWidth] = useState(0);
  const wide = dashboard && (width >= 660 * Math.max(1, fontScale) || (short && width >= 540 && fontScale <= 1.1));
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
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[styles.surface, wide && styles.horizontal, !dashboard && styles.paper]}>
      {dashboard && (!short || wide) && (
        <View style={wide ? styles.side : styles.banner} accessible={false}>
          <Image source={require('../../../assets/images/flight.webp')} accessible={false}
            resizeMode="contain" style={[styles.art, wide && { height: width / 4.5 }]} />
        </View>
      )}
      <View style={[styles.body, wide && ui.grow, wide && !short && styles.largeBody, short && styles.short]}>
        {(!dashboard || (wide && !short)) && <View style={ui.row}>
          <Icon name="book-outline" color={dashboard ? colors.gold : colors.blue} />
          <AppText style={ui.grow} variant="small" color={dashboard ? colors.gold : colors.blue}>{dashboard ? ta.gradeFour : formatQuizDate(date)}</AppText>
        </View>}
        <View style={styles.details}>
          <AppText variant={short ? 'label' : 'heading'} accessibilityRole="header" color={dashboard ? colors.white : colors.textStrong}>{status}</AppText>
          {!short && <AppText variant="small" color={dashboard ? colors.onForest : colors.muted}>
            {completed && attempt.result ? `${ta.points} · ${attempt.result.correct} / ${total}` : ta.quizDetails(total)}
          </AppText>}
        </View>
        {inProgress && <View style={styles.details}>
          <View style={styles.progressRow}>
            <AppText variant="small" color={dashboard ? colors.onForest : colors.blue}>{ta.answered}</AppText>
            <AppText variant="label" color={dashboard ? colors.white : colors.blue}>{answered} / {total}</AppText>
          </View>
          <ProgressBar value={answered} total={total} label={ta.answered} gold={dashboard} />
        </View>}
        <Button variant={dashboard ? 'inverse' : 'primary'} label={completed ? ta.viewResult : inProgress ? ta.resume : ta.start}
          icon="arrow-forward" iconPosition="end" onPress={open} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: { backgroundColor: colors.forest, overflow: 'hidden', borderRadius: radius.hero },
  horizontal: { flexDirection: 'row-reverse' },
  art: { width: '100%', height: '100%' },
  side: { width: '50%', justifyContent: 'flex-end' },
  banner: { width: '100%', aspectRatio: 2.25 },
  body: { padding: space.xl, gap: space.lg },
  largeBody: { padding: space.section, gap: space.xl },
  paper: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1 },
  short: { padding: space.md, gap: space.sm },
  details: { gap: space.xs },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
});
