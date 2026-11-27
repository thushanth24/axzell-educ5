import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/constants/theme';

export function BrandSurface({ children, style, tone = 'forest' }: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  tone?: 'forest' | 'teal';
}>) {
  return (
    <View style={[styles.surface, tone === 'teal' && styles.teal, style]}>
      <View pointerEvents="none" style={styles.orbit}>
        <View style={styles.orbitInner} />
        <View style={styles.spark} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.forest,
    borderColor: colors.forestLine,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.hero,
    overflow: 'hidden',
    padding: 20,
    gap: 12,
  },
  teal: { backgroundColor: colors.teal, borderColor: '#538080' },
  orbit: {
    position: 'absolute', end: -68, top: -104, width: 250, height: 250, borderRadius: 125,
    backgroundColor: '#ffffff08', borderWidth: 1, borderColor: '#f8dc9140',
    alignItems: 'center', justifyContent: 'center',
  },
  orbitInner: { width: 208, height: 208, borderRadius: 104, borderWidth: 1, borderColor: '#ffffff25' },
  spark: {
    position: 'absolute', bottom: 38, start: 26, width: 6, height: 6, borderRadius: 1,
    backgroundColor: colors.goldLight, transform: [{ rotate: '45deg' }],
  },
});
