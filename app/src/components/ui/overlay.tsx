import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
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
  keyboardAvoiding = false,
  onShow,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  sheet?: boolean;
  media?: 'dialog' | 'fullscreen';
  dismissible?: boolean;
  keyboardAvoiding?: boolean;
  onShow?: () => void;
}) {
  const [reveal] = useState(() => new Animated.Value(0));
  const { compact, short } = useResponsiveLayout();
  const anchored = sheet && compact && !short;
  const fullMedia = media === 'fullscreen';
  // Keep the presenting iOS navigator attached while the fullscreen video rotates.
  const overFullScreen = !fullMedia || Platform.OS === 'ios';

  useEffect(() => {
    if (fullMedia) return;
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
  }, [fullMedia, reveal]);

  const translateY = reveal.interpolate({ inputRange: [0, 1], outputRange: [anchored ? space.lg : space.sm, 0] });

  return (
    <Modal
      visible
      transparent={overFullScreen}
      backdropColor={fullMedia ? colors.videoBackground : undefined}
      presentationStyle={overFullScreen ? 'overFullScreen' : 'fullScreen'}
      statusBarTranslucent={fullMedia}
      navigationBarTranslucent={fullMedia}
      animationType="none"
      supportedOrientations={['portrait', 'landscape']}
      onShow={onShow}
      onRequestClose={dismissible ? close : () => {}}
    >
      {fullMedia ? (
        <SafeAreaProvider style={styles.fullMedia}>
          <View style={styles.fullMedia} accessibilityViewIsModal>
            <SafeAreaView style={styles.fullMedia}>
              {children}
            </SafeAreaView>
            {dismissible && (
              <SafeAreaView edges={['top', 'left', 'right']} pointerEvents="box-none" style={styles.mediaControls}>
                <IconButton label={ta.close} icon="close" onPress={close} />
              </SafeAreaView>
            )}
          </View>
        </SafeAreaProvider>
      ) : <KeyboardAvoidingView style={styles.keyboardContainer} enabled={keyboardAvoiding && Platform.OS === 'ios'} behavior="padding">
      <SafeAreaView style={[styles.backdrop, anchored && styles.sheetBackdrop]}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.dialog, wide && styles.wide, anchored && styles.sheet,
            media && styles.media,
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
            contentContainerStyle={[styles.content, media && styles.mediaContent]}>
            {children}
          </ScrollView>
        </Animated.View>
      </SafeAreaView></KeyboardAvoidingView>}
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: { flex: 1 },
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
  media: { maxWidth: 864, backgroundColor: colors.forest, borderColor: colors.forestLine },
  fullMedia: { flex: 1, backgroundColor: colors.videoBackground },
  mediaControls: {
    position: 'absolute', top: 0, left: 0, right: 0,
    alignItems: 'flex-end', padding: space.sm,
  },
  mediaHeader: { borderColor: colors.forestLine, paddingHorizontal: space.xl },
  mediaContent: { padding: space.sm, alignItems: 'center' },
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
