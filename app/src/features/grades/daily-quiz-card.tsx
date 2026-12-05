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
      <View style={styles.date}>
        <Icon name="calendar-outline" size={16} color={colors.primaryDark} />
        <AppText color={colors.muted} style={ui.grow}>{formatQuizDate(date)}</AppText>
      </View>
      <Panel style={[styles.card, !!attempt && !completed && styles.featured]}>
        <View style={styles.summary}>
          <View style={[ui.grow, ui.stack]}>
            <IconTile name={completed ? 'trophy-outline' : 'book-outline'} tone={completed ? 'yellow' : 'mint'} />
            <AppText accessibilityRole="header" variant="title" color={colors.textStrong}>{status}</AppText>
            {attempt && !completed && !inProgress ? <AppText color={colors.muted}>{total} {ta.total.toLowerCase()}</AppText> : null}
          </View>
          {showIllustration && <Image source={practiceArt} resizeMode="contain" accessible={false} style={styles.art} />}
        </View>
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
  date: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { gap: 20, padding: 18, borderRadius: radius.hero },
  featured: { backgroundColor: '#f2faf5', borderColor: '#d7e8dd' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  art: { width: '40%', maxWidth: 156, height: 112 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
});
