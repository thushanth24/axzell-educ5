import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Modal, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ta } from '@/constants/tamil';
import { colors, elevation, motion, radius, space } from '@/constants/theme';
import { AppText, IconButton, ui } from './primitives';

export function Overlay({
  title,
  children,
  close,
  wide,
  sheet,
  dismissible = true,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  sheet?: boolean;
  dismissible?: boolean;
}) {
  const [reveal] = useState(() => new Animated.Value(0));
  const { width } = useWindowDimensions();
  const anchored = sheet && width < 640;

  useEffect(() => {
    let active = true;
    const useNativeDriver = Platform.OS !== 'web';
    const entrance = Animated.timing(reveal, { toValue: 1, duration: motion.transition, useNativeDriver });
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then((reduceMotion) => {
      if (!active) return;
      if (reduceMotion) reveal.setValue(1);
      else entrance.start();
    });
    return () => {
      active = false;
      entrance.stop();
    };
  }, [reveal]);

  const translateY = reveal.interpolate({ inputRange: [0, 1], outputRange: [anchored ? space.lg : space.sm, 0] });

  return (
    <Modal
      visible
      transparent
      animationType="none"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={dismissible ? close : () => {}}
    >
      <SafeAreaView style={[styles.backdrop, anchored && styles.sheetBackdrop]}>
        <Animated.View
          accessibilityViewIsModal
          style={[styles.dialog, wide && styles.wide, anchored && styles.sheet, { opacity: reveal, transform: [{ translateY }] }]}
        >
          <View style={[ui.row, styles.header]}>
            <AppText accessibilityRole="header" variant="heading" style={ui.grow}>
              {title}
            </AppText>
            {dismissible ? <IconButton label={ta.close} icon="close" onPress={close} /> : null}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} bounces={false}>
            {children}
          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
    backgroundColor: colors.backdrop,
  },
  dialog: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '100%',
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    overflow: 'hidden',
    boxShadow: elevation.dialog,
  },
  wide: { maxWidth: 720 },
  sheetBackdrop: { justifyContent: 'flex-end', paddingHorizontal: space.sm, paddingBottom: space.sm },
  sheet: { maxWidth: 560, borderRadius: radius.hero },
  header: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  content: { padding: space.lg, gap: space.md },
});
