import { StyleSheet, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { AppText, Icon, ui, type IconName } from '@/components/ui/primitives';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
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
    color: colors.blue,
    tint: colors.sky,
    border: colors.blueLine,
  },
} satisfies Record<AnswerStatus, { label: string; status: string; icon: IconName; color: string; tint: string; border: string }>;

export const statuses = ['correct', 'incorrect', 'unanswered'] as const;

export function ResultSummary({ attempt }: { attempt: Attempt }) {
  const { readingWidth } = useResponsiveLayout();
  if (!attempt.result) return null;
  const { result, quiz } = attempt;
  const feedback = ta.feedback[result.percentage >= 80 ? 2 : result.percentage >= 50 ? 1 : 0];

  return (
    <View style={styles.summary}>
      <BrandSurface>
        <View style={readingWidth < 360 || readingWidth > 680 && readingWidth < 880 ? ui.stack : ui.row}>
          <View style={styles.ring}>
            {[0, 1].map(half => {
              const degrees = Math.max(0, Math.min(180, result.percentage * 3.6 - half * 180));
              return <View key={half} style={[styles.clip, { left: half ? 0 : 60 }]}>
                <View style={[styles.rotor, { left: half ? 0 : -60, transform: [{ rotate: `${degrees + half * 180}deg` }] }]}>
                  <View style={styles.arc} />
                </View>
              </View>;
            })}
            <View style={styles.center}>
              <AppText variant="title" maxFontSizeMultiplier={1.25} color={colors.white}>{result.percentage}%</AppText>
            </View>
          </View>
          <View style={styles.feedback}>
            <AppText variant="label" color={colors.gold}>{ta.points} · {result.correct} / {quiz.questions.length}</AppText>
            <AppText variant="label" color={colors.white}>{feedback}</AppText>
          </View>
        </View>
        <AppText variant="small" color={colors.onForest}>{ta.grade(quiz.grade)} · {formatQuizDate(quiz.quizDate)}</AppText>
      </BrandSurface>
      {statuses.map(status => {
        const { icon, label, color, tint } = answerStates[status];
        return <View key={status} style={[ui.row, styles.stat, { backgroundColor: tint }]}>
          <Icon name={icon} color={color} />
          <AppText style={ui.grow} variant="label" color={color}>{label}</AppText>
          <AppText variant="heading" color={color}>{result[status]}</AppText>
        </View>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: space.sm },
  feedback: { flexGrow: 1, flexShrink: 1, gap: space.sm },
  ring: { width: 120, height: 120, alignSelf: 'center', backgroundColor: colors.forestLine,
    borderRadius: 60, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  clip: { position: 'absolute', top: 0, width: 60, height: 120, overflow: 'hidden' },
  rotor: { position: 'absolute', width: 120, height: 120 },
  arc: { width: 60, height: 120, backgroundColor: colors.gold },
  center: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.forest, ...ui.center },
  stat: { paddingVertical: space.sm, paddingHorizontal: space.lg, borderRadius: radius.control },
});
