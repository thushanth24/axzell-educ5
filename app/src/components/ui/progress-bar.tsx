import { StyleSheet, View, type DimensionValue } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';

export function ProgressBar({ value, total, label = ta.progress }: { value: number; total: number; label?: string }) {
  const width = `${Math.max(0, Math.min(100, total ? value * 100 / total : 0))}%` as DimensionValue;
  return <View accessibilityRole="progressbar" accessibilityLabel={label}
    aria-valuemin={0} aria-valuenow={value} aria-valuemax={total} style={styles.track}>
    <View style={[styles.fill, { width }]} />
  </View>;
}

const styles = StyleSheet.create({
  track: { height: 9, borderRadius: 5, backgroundColor: colors.sage, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5, backgroundColor: colors.primary },
});
