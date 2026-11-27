import { StyleSheet, View } from 'react-native';
import { SectionBanner } from '@/components/layout/section-banner';
import { MotivationalMessage } from '@/components/ui/motivational-message';
import { AppText, Button, DemoNotice, Icon, Panel, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import type { Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';
import { QUESTION_COUNT } from '@/utils/validation';

export function DailyQuizCard({
  date,
  attempt,
  open,
  retry,
}: {
  date: string;
  attempt: Attempt | null;
  open: () => void;
  retry?: () => void;
}) {
  const completed = attempt?.status === 'completed';
  const inProgress = attempt?.status === 'in-progress';
  const answered = attempt ? Object.keys(attempt.answers).length : 0;
  const status = !attempt ? ta.unavailable : completed ? ta.completed : inProgress ? ta.inProgress : ta.available;

  return (
    <>
      <SectionBanner title={ta.today} intro={status} icon={completed ? 'trophy-outline' : 'calendar-outline'} />
      <Panel>
        <View style={styles.details}>
          <Field icon="calendar-outline" label={ta.todayDate} value={formatQuizDate(date)} />
          {attempt ? <Field icon="list-outline" label={ta.total} value={String(QUESTION_COUNT)} /> : null}
        </View>

        {inProgress ? (
          <View style={ui.stackSmall}>
            <View style={styles.progressRow}>
              <AppText variant="small" color={colors.primaryDark}>
                {ta.answered}
              </AppText>
              <AppText variant="label" color={colors.primaryDark}>
                {answered} / {QUESTION_COUNT}
              </AppText>
            </View>
            <ProgressBar value={answered} total={QUESTION_COUNT} />
          </View>
        ) : null}

        {attempt?.quiz.demo ? <DemoNotice /> : null}

        {attempt ? (
          <Button
            onPress={open}
            icon={completed ? 'trophy-outline' : 'play'}
            label={completed ? ta.viewResult : inProgress ? ta.resume : ta.start}
          />
        ) : retry ? (
          <Button variant="secondary" onPress={retry} icon="refresh-outline" label={ta.retry} />
        ) : null}
      </Panel>
      <MotivationalMessage date={date} />
    </>
  );
}

function Field({ icon, label, value }: { icon: 'calendar-outline' | 'list-outline'; label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Icon name={icon} size={17} color={colors.primary} />
      <View style={ui.grow}>
        <AppText variant="small" color={colors.muted}>
          {label}
        </AppText>
        <AppText variant="label" color={colors.textStrong}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.page,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  field: { flex: 1, minWidth: 130, flexDirection: 'row', alignItems: 'center', gap: 9 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
