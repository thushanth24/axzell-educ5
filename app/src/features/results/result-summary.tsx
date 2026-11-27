import { StyleSheet, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { AppText, Icon, ui, type IconName } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import type { AnswerStatus, Attempt } from '@/types/education';
import { formatQuizDate } from '@/utils/date';

export const answerStates = {
  correct: {
    label: ta.correct,
    status: ta.selectedCorrect,
    icon: 'checkmark-circle-outline',
    color: colors.green,
    tint: colors.mint,
    border: colors.greenLine,
  },
  incorrect: {
    label: ta.incorrect,
    status: ta.selectedIncorrect,
    icon: 'close-circle-outline',
    color: colors.red,
    tint: colors.rose,
    border: colors.redLine,
  },
  unanswered: {
    label: ta.unanswered,
    status: ta.selectedNone,
    icon: 'ellipse-outline',
    color: colors.primaryDark,
    tint: colors.sage,
    border: colors.line,
  },
} satisfies Record<AnswerStatus, { label: string; status: string; icon: IconName; color: string; tint: string; border: string }>;

export const statuses = ['correct', 'incorrect', 'unanswered'] as const;

export function ResultSummary({ attempt }: { attempt: Attempt }) {
  if (!attempt.result) return null;
  const { result, quiz } = attempt;
  const feedback = ta.feedback[result.percentage >= 80 ? 2 : result.percentage >= 50 ? 1 : 0];

  return (
    <View style={styles.summary}>
      <BrandSurface>
        <View style={ui.row}>
          <View style={styles.trophy}><Icon name="trophy-outline" size={23} color={colors.goldLight} /></View>
          <View style={ui.grow}>
            <AppText variant="heading" accessibilityRole="header" color={colors.white}>{ta.results}</AppText>
            <AppText variant="small" color={colors.onForest}>
              {ta.grade(quiz.grade)} · {formatQuizDate(quiz.quizDate)}
            </AppText>
          </View>
        </View>
        <View style={styles.scoreRow}>
          <AppText variant="hero" color={colors.white} style={styles.score}>
            {result.correct} / {quiz.questions.length}
          </AppText>
          <AppText variant="label" color={colors.goldLight} style={styles.percent}>
            {result.percentage}%
          </AppText>
        </View>
        <ProgressBar label={ta.percentage} value={result.percentage} total={100} gold />
        <AppText variant="small" color={colors.onForest}>
          {feedback}
        </AppText>
      </BrandSurface>

      <View style={styles.statsBar}>
        {statuses.map((status) => {
          const { icon, label, color, tint, border } = answerStates[status];
          return (
            <View key={status} style={[styles.statCell, { backgroundColor: tint, borderColor: border }]}>
              <View style={styles.statTop}>
                <Icon name={icon} color={color} size={15} />
                <AppText variant="heading" color={color}>
                  {result[status]}
                </AppText>
              </View>
              <AppText variant="small" color={colors.text} style={styles.statLabel}>
                {label}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 10 },
  trophy: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.icon,
    backgroundColor: colors.forestLight, borderWidth: 1, borderColor: colors.forestLine,
  },
  score: { fontSize: 34, lineHeight: 44, fontVariant: ['tabular-nums'] },
  scoreRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  percent: {
    borderColor: colors.forestLine, borderWidth: 1, backgroundColor: colors.forestLight,
    borderRadius: radius.pill, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 5,
  },
  statsBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  statCell: {
    flexGrow: 1, flexBasis: 87, paddingHorizontal: 5, paddingVertical: 10, gap: 3, alignItems: 'center',
    borderRadius: radius.control, borderWidth: StyleSheet.hairlineWidth,
  },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statLabel: { fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
