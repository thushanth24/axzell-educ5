import { StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { SectionBanner } from '@/components/layout/section-banner';
import { AppText, IconTile, Panel, ui, type IconName } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { MathEntryCard } from '@/features/daily-math/math-entry-card';
import { GradeSelection } from '@/features/grades/grade-selection';

const stepIcons: readonly IconName[] = ['school-outline', 'create-outline', 'trophy-outline', 'bulb-outline'];

export default function PracticeScreen() {
  return (
    <ScreenContainer tab title={ta.practiceTab}>
      <SectionBanner title={ta.today} intro={ta.practiceIntro} icon="clipboard-outline" />
      <GradeSelection />
      <MathEntryCard />
      <View style={styles.section}>
        <AppText variant="heading" accessibilityRole="header">{ta.how}</AppText>
        <Panel style={styles.steps}>
          {ta.steps.map((step, index) => (
            <View key={step} style={[styles.step, index > 0 && styles.divider]}>
              <IconTile name={stepIcons[index]} compact tone={index === 2 ? 'yellow' : 'sage'} />
              <AppText style={ui.grow}>{step}</AppText>
            </View>
          ))}
        </Panel>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: 9 },
  steps: { gap: 0, paddingVertical: 4 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingVertical: 8 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
