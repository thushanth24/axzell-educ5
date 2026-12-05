import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/constants/theme';

export function BrandSurface({ children, style, tone = 'forest' }: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  tone?: 'forest' | 'teal';
}>) {
  return (
    <View style={[styles.surface, tone === 'teal' && styles.teal, style]}>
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
});
