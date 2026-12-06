import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText, Button, DemoNotice, Icon, IconTile, Panel, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import type { Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';

const practiceArt: number = require('../../../assets/images/practice-art.webp');

export function DailyQuizCard({ date, attempt, open, retry }: {
  date: string;
  attempt: Attempt | null;
  open: () => void;
  retry?: () => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const completed = attempt?.status === 'completed';
  const inProgress = attempt?.status === 'in-progress';
  const answered = attempt ? Object.keys(attempt.answers).length : 0;
  const total = attempt?.quiz.questions.length ?? 0;
  const status = !attempt ? ta.unavailable : completed ? ta.completed : inProgress ? ta.inProgress : ta.available;
  const showIllustration = !!attempt && !completed && width / fontScale >= 350;

  return (
    <>
      <Panel style={styles.card}>
        <View style={[styles.overview, !!attempt && !completed && styles.featured]}>
          <View style={styles.date}>
            <Icon name="calendar-outline" size={16} color={colors.primaryDark} />
            <AppText variant="small" color={colors.primaryDark} style={ui.grow}>{formatQuizDate(date)}</AppText>
          </View>
          <View style={styles.summary}>
            <View style={[ui.grow, ui.stackSmall]}>
              {!showIllustration ? (
                <IconTile
                  name={completed ? 'trophy-outline' : attempt ? 'book-outline' : 'calendar-outline'}
                  tone={completed ? 'yellow' : 'sage'}
                />
              ) : null}
              <AppText accessibilityRole="header" variant="title" color={colors.textStrong}>{status}</AppText>
              {!attempt ? <AppText color={colors.muted}>{ta.unavailableHelp}</AppText> : null}
              {attempt && !completed && !inProgress ? (
                <AppText color={colors.muted}>{total} {ta.total.toLowerCase()} · Tamil medium</AppText>
              ) : null}
            </View>
            {showIllustration ? <Image source={practiceArt} resizeMode="contain" accessible={false} style={styles.art} /> : null}
          </View>
        </View>
        {attempt || retry ? (
          <View style={styles.actions}>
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
            ) : null}
            {attempt ? (
              <Button onPress={open} label={completed ? ta.viewResult : inProgress ? ta.resume : ta.start} />
            ) : retry ? (
              <Button variant="secondary" onPress={retry} icon="refresh-outline" label={ta.retry} />
            ) : null}
          </View>
        ) : null}
      </Panel>
      {attempt?.quiz.demo ? <DemoNotice /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  date: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { gap: 0, padding: 0, borderRadius: radius.hero, overflow: 'hidden' },
  overview: { gap: 16, padding: 20 },
  featured: { backgroundColor: colors.sage },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  art: { width: '38%', maxWidth: 158, height: 104 },
  actions: { gap: 14, padding: 16, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
});
