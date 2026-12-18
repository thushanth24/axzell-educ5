import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, space } from '@/constants/theme';

export function BrandSurface({ children, style }: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
}>) {
  return (
    <View style={[styles.surface, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.forest,
    borderRadius: radius.hero,
    overflow: 'hidden',
    padding: space.xl,
    gap: space.lg,
  },
});
