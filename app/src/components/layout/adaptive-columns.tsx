import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { contentWidth, space } from '@/constants/theme';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

/** Use measured parent space so a sidebar, safe area or dialog cannot crowd the columns. */
export function AdaptiveColumns({ primary, secondary, primaryMin = 360, secondaryMin = 280 }: {
  primary: ReactNode;
  secondary: ReactNode;
  primaryMin?: number;
  secondaryMin?: number;
}) {
  const [width, setWidth] = useState(0);
  const { fontScale, short } = useResponsiveLayout();
  const scale = Math.max(1, fontScale);
  const split = Boolean(primary) && Boolean(secondary) && !short && width >= (primaryMin + secondaryMin) * scale + space.xl;

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <View style={[styles.layout, split ? styles.horizontal : styles.single]}>
        {primary ? <View style={[styles.column, split && { flex: primaryMin, minWidth: primaryMin * scale }]}>{primary}</View> : null}
        {secondary ? <View style={[styles.column, split && { flex: secondaryMin, minWidth: secondaryMin * scale }]}>{secondary}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: { gap: space.lg },
  single: { width: '100%', maxWidth: contentWidth, alignSelf: 'center' },
  horizontal: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xl },
  column: { minWidth: 0, gap: space.lg },
});
