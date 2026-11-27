import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Icon, Notice, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import type { Attempt } from '@/types/education';

export function QuestionNavigator({ attempt, select, close }: {
  attempt: Attempt; select: (index: number) => void; close: () => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const { quiz, answers, index } = attempt;
  const numberWidth = width / fontScale > 300 ? '18%' : '23%';
  return <Overlay title={ta.questionList} close={close}>
    <View style={styles.grid}>
      {quiz.questions.map((question, position) => {
        const current = index === position;
        const answered = !!answers[question.id];
        return <Pressable key={question.id} accessibilityRole="button" accessibilityState={{ selected: current }}
          accessibilityLabel={`${ta.question(position + 1, quiz.questions.length)} · ${answered ? ta.answered : ta.unanswered}`}
          onPress={() => select(position)}
          style={[styles.number, { width: numberWidth }, answered && styles.answered, current && styles.current]}>
          <AppText variant="label" color={answered ? colors.green : colors.primaryDark}>{position + 1}</AppText>
          {answered && <Icon name="checkmark" size={13} color={colors.green} />}
        </Pressable>;
      })}
    </View>
    <View style={ui.wrap}>
      <View style={ui.row}><Icon name="checkmark-circle-outline" size={18} color={colors.green} />
        <AppText variant="small" color={colors.muted}>{ta.answered}</AppText></View>
      <View style={ui.row}><Icon name="ellipse-outline" size={16} color={colors.muted} />
        <AppText variant="small" color={colors.muted}>{ta.unanswered}</AppText></View>
    </View>
  </Overlay>;
}

export function QuizNavigation({ index, total, go, busy }: {
  index: number; total: number; go: (index: number) => void; busy: boolean;
}) {
  return <View style={styles.grid}>
    <Button style={styles.navigation} label={ta.previous} variant="secondary" disabled={index === 0 || busy}
      onPress={() => go(index - 1)} />
    <Button style={styles.navigation} label={ta.next} variant="secondary" disabled={index === total - 1 || busy}
      onPress={() => go(index + 1)} />
  </View>;
}

export function SubmitConfirmationModal({ unanswered, busy, error, close, submit }: {
  unanswered: number; busy: boolean; error?: string; close: () => void; submit: () => void;
}) {
  return <Overlay title={ta.finish} close={close} dismissible={!busy}>
    <AppText>{ta.confirm}</AppText>
    {unanswered > 0 && <Notice>{ta.remaining(unanswered)}</Notice>}
    {error && <Notice alert>{error}</Notice>}
    <Button label={busy ? ta.sending : error ? ta.retry : ta.submit} onPress={submit} busy={busy} />
    <Button label={ta.keepPracticing} onPress={close} variant="secondary" disabled={busy} />
  </Overlay>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: 7, flexWrap: 'wrap', justifyContent: 'space-between' },
  number: {
    minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2,
    backgroundColor: colors.page, borderRadius: radius.control, borderWidth: 1, borderColor: colors.line,
  },
  answered: { backgroundColor: colors.mint, borderColor: colors.greenLine },
  current: { borderColor: colors.primary, borderWidth: 2 },
  navigation: { flex: 1, minWidth: 0 },
});
