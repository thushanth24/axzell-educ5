import { StyleSheet, View } from 'react-native';
import { MotivationalMessage } from '@/components/ui/motivational-message';
import { AppText, Button, DemoNotice, Icon, IconTile, Panel, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import type { Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';
import { QUESTION_COUNT } from '@/utils/validation';

export function DailyQuizCard({ date, attempt, open }: { date: string; attempt: Attempt | null; open: () => void }) {
  const completed = attempt?.status === 'completed';
  const inProgress = attempt?.status === 'in-progress';
  const status = !attempt ? ta.unavailable : completed ? ta.completed : inProgress ? ta.inProgress : ta.available;

  return <Panel>
    <View style={ui.row}>
      <IconTile name={completed ? 'checkmark-circle-outline' : 'calendar-outline'} tone={completed ? 'mint' : 'purple'} />
      <View style={ui.grow}>
        <AppText accessibilityRole="header" variant="heading">{ta.today}</AppText>
        <AppText color={colors.muted} variant="small">{status}</AppText>
      </View>
    </View>
    <View style={styles.details}>
      <Field icon="calendar-outline" label={ta.todayDate} value={formatQuizDate(date)} />
      <Field icon="list-outline" label={ta.total} value={String(QUESTION_COUNT)} />
    </View>
    <MotivationalMessage date={date} />
    {attempt?.quiz.demo && <DemoNotice />}
    {attempt && <Button onPress={open} icon={completed ? 'trophy-outline' : 'play'}
      label={completed ? ta.viewResult : inProgress ? ta.resume : ta.start} />}
  </Panel>;
}

function Field({ icon, label, value }: { icon: 'calendar-outline' | 'list-outline'; label: string; value: string }) {
  return <View style={ui.row}>
    <Icon name={icon} size={19} />
    <View style={ui.grow}>
      <AppText variant="small" color={colors.muted}>{label}</AppText>
      <AppText variant="label">{value}</AppText>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  details: { gap: 12, padding: 12, backgroundColor: colors.page, borderRadius: radius.control },
});
