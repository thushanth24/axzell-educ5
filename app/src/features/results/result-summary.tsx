import { StyleSheet, View } from 'react-native';
import { AppText, Icon, IconTile, Panel, ui, type IconName } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import type { AnswerStatus, Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';

export const answerStates = {
  correct: { label: ta.correct, status: ta.selectedCorrect, icon: 'checkmark-circle-outline', color: colors.green, tint: colors.mint, border: colors.greenLine },
  incorrect: { label: ta.incorrect, status: ta.selectedIncorrect, icon: 'close-circle-outline', color: colors.red, tint: colors.rose, border: colors.redLine },
  unanswered: { label: ta.unanswered, status: ta.selectedNone, icon: 'ellipse-outline', color: colors.primaryDark, tint: colors.purple, border: colors.line },
} satisfies Record<AnswerStatus, { label: string; status: string; icon: IconName; color: string; tint: string; border: string }>;
export const statuses = ['correct', 'incorrect', 'unanswered'] as const;

export function ResultSummary({ attempt }: { attempt: Attempt }) {
  if (!attempt.result) return null;
  const { result, quiz } = attempt;
  const feedback = ta.feedback[result.percentage >= 80 ? 2 : result.percentage >= 50 ? 1 : 0];

  return <Panel>
    <View style={[ui.center, ui.stackSmall]}>
      <IconTile name="trophy-outline" tone="yellow" />
      <AppText variant="title" accessibilityRole="header" style={ui.centerText}>{ta.results}</AppText>
      <AppText variant="small" color={colors.muted} style={ui.centerText}>{ta.grade(quiz.grade)} · {formatQuizDate(quiz.quizDate)}</AppText>
    </View>
    <View style={styles.score}>
      <AppText variant="hero" color={colors.primaryDark} style={ui.centerText}>{result.correct} / {quiz.questions.length}</AppText>
      <AppText variant="label" color={colors.primaryDark} style={ui.centerText}>{ta.points}</AppText>
      <ProgressBar label={ta.percentage} value={result.percentage} total={100} />
      <AppText variant="label" color={colors.primaryDark} style={ui.centerText}>{ta.percentage} {result.percentage}%</AppText>
    </View>
    <AppText variant="label" style={ui.centerText}>{feedback}</AppText>
    <View style={ui.stackSmall}>
      {statuses.map((status) => {
        const { icon, label, color, tint, border } = answerStates[status];
        return <View key={status} style={[ui.row, styles.stat, { backgroundColor: tint, borderColor: border }]}>
          <Icon name={icon} color={color} size={19} />
          <AppText variant="label" color={color} style={ui.grow}>{label}</AppText>
          <AppText variant="heading" color={color}>{result[status]}</AppText>
        </View>;
      })}
    </View>
  </Panel>;
}

const styles = StyleSheet.create({
  score: { gap: 4, backgroundColor: colors.purple, borderRadius: radius.card, padding: 14 },
  stat: { padding: 8, borderRadius: radius.control, borderWidth: 1 },
});
