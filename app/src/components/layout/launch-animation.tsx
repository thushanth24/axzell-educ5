import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Platform, StyleSheet } from 'react-native';
import { academy } from '@/constants/academy';
import { colors, motion, radius, space } from '@/constants/theme';
import { AppText } from '@/components/ui/primitives';

const mark: number = require('../../../assets/images/axzell-mark.webp');

export function LaunchAnimation({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const [laidOut, setLaidOut] = useState(false);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!laidOut) return;
    if (Platform.OS !== 'web') void SplashScreen.hideAsync().catch(() => {});
    if (!ready) return;

    let active = true;
    const animation = Animated.timing(opacity, {
      toValue: 0, duration: motion.transition, useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then((reduceMotion) => {
      if (!active) return;
      if (reduceMotion) onFinish();
      else animation.start(({ finished }) => { if (finished) onFinish(); });
    });
    return () => {
      active = false;
      animation.stop();
    };
  }, [laidOut, ready, onFinish, opacity]);

  return (
    <Animated.View testID="launch-animation" onLayout={() => setLaidOut(true)}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.screen, { opacity }]}>
      <Image source={academy.logo ? { uri: academy.logo } : mark} style={styles.mark} resizeMode="contain" accessible={false} />
      <AppText variant="title" color={colors.primaryDark} style={styles.brand}>{academy.name}</AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill, zIndex: 1, alignItems: 'center', justifyContent: 'center',
    gap: space.lg, padding: space.xxl, backgroundColor: colors.paper,
  },
  mark: { width: 72, height: 72, borderRadius: radius.card, backgroundColor: colors.paper },
  brand: { textAlign: 'center' },
});
