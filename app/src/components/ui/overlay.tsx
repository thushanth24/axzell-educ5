import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Modal, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ta } from '@/constants/tamil';
import { colors, elevation, motion, radius, space } from '@/constants/theme';
import { AppText, IconButton, ui } from './primitives';

export function Overlay({
  title,
  subtitle,
  children,
  close,
  wide,
  sheet,
  media,
  dismissible = true,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  sheet?: boolean;
  media?: boolean;
  dismissible?: boolean;
}) {
  const [reveal] = useState(() => new Animated.Value(0));
  const { width } = useWindowDimensions();
  const anchored = sheet && width < 640;
  const fullMedia = media && (Platform.OS !== 'web' || width < 640);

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
      <SafeAreaView style={[styles.backdrop, anchored && styles.sheetBackdrop, fullMedia && styles.mediaBackdrop]}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.dialog, wide && styles.wide, anchored && styles.sheet,
            media && styles.media, fullMedia && styles.fullMedia,
            { opacity: reveal, transform: [{ translateY }] },
          ]}
        >
          <View style={[ui.row, styles.header, media && styles.mediaHeader]}>
            <View style={ui.grow}>
              <AppText accessibilityRole="header" variant="heading" color={media ? colors.white : colors.text}>
                {title}
              </AppText>
              {subtitle && <AppText variant="small" color={media ? colors.onForest : colors.muted}>{subtitle}</AppText>}
            </View>
            {dismissible ? <IconButton label={ta.close} icon="close" onPress={close} /> : null}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false}
            contentContainerStyle={[styles.content, media && styles.mediaContent, fullMedia && styles.fullMediaContent]}>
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
  mediaBackdrop: { backgroundColor: colors.forest, padding: 0 },
  media: { maxWidth: 864, backgroundColor: colors.forest, borderColor: colors.forestLine },
  fullMedia: { flex: 1, maxWidth: '100%', borderRadius: 0, borderWidth: 0, boxShadow: 'none' },
  mediaHeader: { borderColor: colors.forestLine, paddingHorizontal: space.xl },
  mediaContent: { padding: space.sm, alignItems: 'center' },
  fullMediaContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 0, paddingVertical: space.sm },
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
