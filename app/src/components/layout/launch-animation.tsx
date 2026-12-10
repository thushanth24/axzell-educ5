import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, font } from '@/constants/theme';

const mark: number = require('../../../assets/images/axzell-mark.webp');
const useNativeDriver = Platform.OS !== 'web';

export function LaunchAnimation({ ready, fontsLoaded, onFinish }: {
  ready: boolean;
  fontsLoaded: boolean;
  onFinish: () => void;
}) {
  const [laidOut, setLaidOut] = useState(false);
  const [reveal] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!ready || !laidOut) return;

    let active = true;
    const animation = Animated.sequence([
      Animated.timing(reveal, {
        toValue: 1,
        duration: 1720,
        easing: Easing.linear,
        useNativeDriver,
        isInteraction: false,
      }),
      Animated.delay(1080),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 440,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver,
        isInteraction: false,
      }),
    ]);

    async function play() {
      const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled().catch(() => true);
      if (!active) return;

      if (Platform.OS !== 'web') await SplashScreen.hideAsync().catch(() => {});
      if (!active) return;

      if (reduceMotion) {
        onFinish();
        return;
      }

      animation.start(({ finished }) => {
        if (finished) onFinish();
      });
    }

    void play();
    return () => {
      active = false;
      animation.stop();
    };
  }, [laidOut, ready, onFinish, opacity, reveal]);

  const orbitScale = reveal.interpolate({ inputRange: [0, 0.25, 0.82, 1], outputRange: [0.52, 0.74, 1.02, 1] });
  const orbitOpacity = reveal.interpolate({ inputRange: [0, 0.82, 1], outputRange: [0.12, 1, 1] });
  const orbitRotation = reveal.interpolate({ inputRange: [0, 0.7, 1], outputRange: ['-116deg', '-12deg', '14deg'] });
  const innerRotation = reveal.interpolate({ inputRange: [0, 0.7, 1], outputRange: ['88deg', '-8deg', '-26deg'] });
  const pulseScale = reveal.interpolate({ inputRange: [0, 0.24, 1], outputRange: [0.45, 0.45, 1.34] });
  const pulseOpacity = reveal.interpolate({ inputRange: [0, 0.2, 0.44, 1], outputRange: [0, 0, 0.64, 0] });
  const crestScale = reveal.interpolate({ inputRange: [0, 0.18, 0.54, 0.74, 1], outputRange: [0.64, 0.64, 1.08, 0.99, 1] });
  const crestOpacity = reveal.interpolate({ inputRange: [0, 0.18, 0.48, 1], outputRange: [0, 0.24, 1, 1] });
  const sweepOffset = reveal.interpolate({ inputRange: [0, 0.51, 0.97, 1], outputRange: [-126, -126, 126, 126] });
  const copyOpacity = reveal.interpolate({ inputRange: [0, 0.46, 0.82, 1], outputRange: [0, 0, 1, 1] });
  const copyOffset = reveal.interpolate({ inputRange: [0, 0.46, 0.82, 1], outputRange: [24, 24, 0, 0] });
  const taglineOpacity = reveal.interpolate({ inputRange: [0, 0.62, 0.97, 1], outputRange: [0, 0, 1, 1] });
  const exitOffset = opacity.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] });

  return (
    <Animated.View
      testID="launch-animation"
      onLayout={() => setLaidOut(true)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.screen, { opacity }]}
    >
      <View style={styles.topLight}><View style={styles.cornerRing} /></View>
      <View style={styles.bottomLight}><View style={styles.cornerRing} /></View>
      <Animated.View style={[styles.composition, { transform: [{ translateY: exitOffset }] }]}>
        <View style={styles.stage}>
          <Animated.View style={[styles.pulse, { opacity: pulseOpacity, transform: [{ scale: pulseScale }] }]} />
          <Animated.View style={[styles.orbit, { opacity: orbitOpacity, transform: [{ scale: orbitScale }] }]}>
            <View style={styles.halo} />
            <Animated.View style={[styles.outerArc, { transform: [{ rotate: orbitRotation }] }]}>
              <View style={[styles.spark, styles.sparkTop]} />
              <View style={[styles.spark, styles.sparkBottom]} />
              <View style={styles.orbitDot} />
            </Animated.View>
            <Animated.View style={[styles.innerArc, { transform: [{ rotate: innerRotation }] }]} />
          </Animated.View>
          <Animated.View style={[styles.crest, { opacity: crestOpacity, transform: [{ scale: crestScale }] }]}>
            <View style={styles.crestFace}>
              <Image source={academy.logo ? { uri: academy.logo } : mark} style={styles.mark} resizeMode="contain" accessible={false} />
              <Animated.View style={[styles.sweep, { transform: [{ translateX: sweepOffset }, { rotate: '30deg' }] }]} />
            </View>
          </Animated.View>
        </View>
        <Animated.View style={[styles.wordmark, { opacity: copyOpacity, transform: [{ translateY: copyOffset }] }]}>
          <View style={styles.ornament}>
            <View style={styles.rule} />
            <View style={styles.diamond} />
            <View style={styles.rule} />
          </View>
          <Text style={[styles.name, fontsLoaded && styles.nameFont]}>{academy.name}</Text>
          <Animated.Text
            style={[styles.tagline, fontsLoaded && styles.taglineFont, { opacity: taglineOpacity }]}
            accessibilityLanguage="ta-LK"
          >
            {ta.tagline}
          </Animated.Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 24,
    backgroundColor: colors.forest,
    zIndex: 1,
  },
  topLight: {
    position: 'absolute', width: 490, height: 490, borderRadius: 245, top: -316, right: -150,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#305444', backgroundColor: '#15372b',
  },
  bottomLight: {
    position: 'absolute', width: 540, height: 540, borderRadius: 270, bottom: -366, left: -200,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#305444', backgroundColor: '#133529',
  },
  cornerRing: { width: '88%', height: '88%', borderRadius: 250, borderWidth: 1, borderColor: '#244739' },
  composition: { alignItems: 'center', width: '100%', maxWidth: 460 },
  stage: { width: 244, height: 244, alignItems: 'center', justifyContent: 'center' },
  pulse: { ...StyleSheet.absoluteFill, borderColor: colors.gold, borderWidth: 1, borderRadius: 122 },
  orbit: {
    ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', borderRadius: 122,
    borderWidth: 1, borderColor: '#527763', backgroundColor: '#173b2e',
  },
  halo: { width: 164, height: 164, borderRadius: 82, borderWidth: 1, borderColor: '#60816a', backgroundColor: '#234b3b' },
  outerArc: {
    ...StyleSheet.absoluteFill, borderRadius: 122, borderWidth: 2, borderColor: 'transparent',
    borderTopColor: '#efd58c', borderBottomColor: '#b59a56',
  },
  innerArc: {
    position: 'absolute', width: 204, height: 204, borderWidth: 1, borderRadius: 102,
    borderColor: '#6f7754', borderTopColor: '#d3b570', borderRightColor: '#d3b570',
  },
  spark: { position: 'absolute', backgroundColor: colors.gold, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  sparkTop: { width: 11, height: 11, top: 29, right: 31 },
  sparkBottom: { width: 7, height: 7, bottom: 29, left: 31 },
  orbitDot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, top: 45, left: 24, backgroundColor: colors.onForest },
  crest: {
    width: 124, height: 124, borderRadius: 35, padding: 3,
    borderWidth: 1, borderColor: '#efd58c', backgroundColor: '#ab8849', boxShadow: '0 12px 28px #091c15',
  },
  crestFace: {
    flex: 1, borderRadius: 31, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white,
  },
  mark: { width: 76, height: 76 },
  sweep: { position: 'absolute', width: 22, height: 180, backgroundColor: '#ffffffa8' },
  wordmark: { alignItems: 'center', marginTop: 22 },
  ornament: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14 },
  rule: { width: 30, height: 1, backgroundColor: '#b59a56' },
  diamond: { width: 6, height: 6, backgroundColor: colors.gold, transform: [{ rotate: '45deg' }] },
  name: { color: colors.white, textAlign: 'center', fontSize: 30, lineHeight: 40, fontWeight: '700' },
  nameFont: { fontFamily: font.bold, fontWeight: 'normal' },
  tagline: { color: colors.onForest, textAlign: 'center', fontSize: 15, lineHeight: 25, marginTop: 4 },
  taglineFont: { fontFamily: font.medium },
});
