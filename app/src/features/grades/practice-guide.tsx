import { StyleSheet, View } from 'react-native';
import { AppText, IconTile, Panel, ui, type IconName } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, space } from '@/constants/theme';

const stepIcons: readonly IconName[] = ['create-outline', 'trophy-outline', 'bulb-outline'];

export function PracticeGuide() {
  return <Panel style={styles.guide}>
    <AppText variant="heading" color={colors.textStrong} accessibilityRole="header">{ta.how}</AppText>
    {ta.steps.map((step, index) => (
      <View key={step} style={[styles.step, index > 0 && styles.divider]}>
        <IconTile name={stepIcons[index]} tone={index === 1 ? 'yellow' : index === 0 ? 'sky' : 'sage'} compact />
        <AppText style={ui.grow}>{step}</AppText>
      </View>
    ))}
  </Panel>;
}

const styles = StyleSheet.create({
  guide: { gap: space.sm },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: space.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
