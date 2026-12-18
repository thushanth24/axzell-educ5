import { StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, IconTile, Panel, ui, type IconName } from '@/components/ui/primitives';
import { LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, space } from '@/constants/theme';
import { useStudentSession } from '@/features/auth/student-session-provider';
import { GradePractice } from '@/features/grades/grade-screen';

const stepIcons: readonly IconName[] = ['create-outline', 'trophy-outline', 'bulb-outline'];

export default function PracticeScreen() {
  const { profile } = useStudentSession();
  if (!profile) return <ScreenContainer tab title={ta.practiceTab}><LoadingState /></ScreenContainer>;

  return (
    <ScreenContainer tab title={ta.practiceTab} subtitle={ta.grade(profile.grade)}>
      <GradePractice key={`${profile.id}:${profile.grade}`} grade={profile.grade} />
      <View style={styles.section}>
        <AppText variant="heading" color={colors.textStrong} accessibilityRole="header">{ta.how}</AppText>
        <Panel style={styles.steps}>
          {ta.steps.map((step, index) => (
            <View key={step} style={[styles.step, index > 0 && styles.divider]}>
              <IconTile name={stepIcons[index]} tone={index === 1 ? 'yellow' : 'sage'} />
              <AppText style={ui.grow}>{step}</AppText>
            </View>
          ))}
        </Panel>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm, marginTop: space.sm },
  steps: { gap: 0, paddingVertical: 4 },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
