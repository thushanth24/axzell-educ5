import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors, motion, radius } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-reduce-motion';

export function ProgressBar({
  value,
  total,
  label = ta.progress,
  gold = false,
}: {
  value: number;
  total: number;
  label?: string;
  gold?: boolean;
}) {
  const ratio = Math.max(0, Math.min(1, total ? value / total : 0));
  const segmented = total > 0 && total <= 24;
  const [anim] = useState(() => new Animated.Value(ratio));
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (reduceMotion || segmented) {
      anim.setValue(ratio);
      return;
    }
    const progress = Animated.timing(anim, {
      toValue: ratio,
      duration: motion.progress,
      useNativeDriver: false,
    });
    progress.start();
    return () => progress.stop();
  }, [anim, ratio, reduceMotion, segmented]);

  const width = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuenow={value}
      aria-valuemax={total}
      style={styles.segments}
    >
      {segmented ? Array.from({ length: total }, (_, index) => (
        <View key={index} style={[styles.segment, { backgroundColor: index < value
          ? gold ? colors.gold : colors.blue
          : gold ? colors.forestLine : colors.blueLine }]} />
      )) : <View style={[styles.track, gold && styles.goldTrack]}>
        <Animated.View style={[styles.fill, gold && styles.goldFill, { width }]} />
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', gap: 2 },
  segment: { height: 7, flex: 1, borderRadius: radius.pill },
  track: { flex: 1, height: 8, borderRadius: radius.pill, backgroundColor: colors.sage, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.blue },
  goldTrack: { backgroundColor: colors.forestLine },
  goldFill: { backgroundColor: colors.goldLight },
});
