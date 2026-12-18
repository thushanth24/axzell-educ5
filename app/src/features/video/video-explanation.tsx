import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Icon, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import { Player } from './player';
import { isVideoId } from './player-config';
import { useLandscapePlayback } from './use-landscape-playback';

export function VideoExplanation({ id, watch }: { id: string | null; watch: (key: string) => void }) {
  if (Platform.OS === 'ios' || process.env.EXPO_PUBLIC_HIDE_EXTERNAL_VIDEO === 'true' || !isVideoId(id)) return null;
  return <View style={ui.stackSmall}>
    <AppText variant="label">{ta.video}</AppText>
    <Button label={ta.watch} icon="play-circle-outline" variant="secondary" onPress={() => watch(id)} />
  </View>;
}

export function VideoModal({ id, close, title = ta.video, subtitle }: {
  id: string; close: () => void; title?: string; subtitle?: string;
}) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const { width, height } = useWindowDimensions();
  const valid = isVideoId(id);
  const orientationReady = useLandscapePlayback(valid);
  const maxWidth = Math.max(356, (height - 120) * 16 / 9);

  useEffect(() => {
    if (state !== 'loading' || !valid || !orientationReady) return;
    const timer = setTimeout(() => setState('failed'), 20000);
    return () => clearTimeout(timer);
  }, [state, valid, orientationReady]);

  return <Overlay title={title} subtitle={subtitle} close={close} media>
    {(Platform.OS !== 'web' || width < 640) && <StatusBar style="light" />}
    {state === 'failed' || !valid ? (
      <View style={[styles.stage, styles.feedback, { maxWidth }]}>
        <Icon name="alert-circle-outline" color={colors.goldLight} size={24} />
        <AppText accessibilityRole="alert" color={colors.onForest} style={ui.centerText}>{ta.videoError}</AppText>
        {valid && <Button label={ta.retry} variant="inverse" icon="refresh-outline" onPress={() => setState('loading')} />}
      </View>
    ) : (
      <View style={[styles.stage, styles.frame, { maxWidth }]}>
        {orientationReady && <Player id={id} autoplay onReady={() => setState('ready')} onFailed={() => setState('failed')} />}
        {state === 'loading' && <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator color={colors.goldLight} />
          <AppText variant="small" color={colors.white} accessibilityLiveRegion="polite">{ta.loading}</AppText>
        </View>}
      </View>
    )}
  </Overlay>;
}

const styles = StyleSheet.create({
  stage: { width: '100%', minHeight: 200, backgroundColor: colors.textStrong },
  frame: { aspectRatio: 16 / 9, overflow: 'hidden' },
  loading: {
    ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center',
    gap: space.sm, backgroundColor: colors.textStrong, borderRadius: radius.small,
  },
  feedback: { gap: space.md, padding: space.xl, alignItems: 'center', justifyContent: 'center' },
});
