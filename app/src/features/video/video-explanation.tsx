import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Icon, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, space } from '@/constants/theme';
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
  const [presented, setPresented] = useState(false);
  const [closing, setClosing] = useState(false);
  const { compact, short, availableHeight } = useResponsiveLayout();
  const position = useRef(0);
  const [start, setStart] = useState(0);
  const onPosition = useCallback((seconds: number) => {
    if (Number.isFinite(seconds) && seconds >= 0) position.current = seconds;
  }, []);
  const onReady = useCallback(() => setState(current => current === 'failed' ? current : 'ready'), []);
  const onBuffer = useCallback(() => setState(current => current === 'failed' ? current : 'loading'), []);
  const onFailed = useCallback(() => setState('failed'), []);
  const valid = isVideoId(id);
  const { ready: orientationReady, restore } = useLandscapePlayback(valid, presented);
  const fullScreen = Platform.OS !== 'web' || compact || short;
  const stageLayout = fullScreen ? styles.fullScreenStage : { maxWidth: Math.max(356, (availableHeight - 120) * 16 / 9) };

  useEffect(() => {
    if (closing || state !== 'loading' || !valid || !orientationReady) return;
    const timer = setTimeout(() => setState('failed'), 20000);
    return () => clearTimeout(timer);
  }, [closing, state, valid, orientationReady]);

  useEffect(() => {
    if (!closing) return;
    let active = true;
    // Keep the overlay mounted until the app's previous orientation is restored.
    void restore().then(() => {
      if (active) close();
    });
    return () => { active = false; };
  }, [closing, restore, close]);

  return <Overlay title={title} subtitle={subtitle} close={() => setClosing(true)}
    onShow={() => setPresented(true)} dismissible={!closing} media={fullScreen ? 'fullscreen' : 'dialog'}>
    {fullScreen && <StatusBar style="light" hidden />}
    {closing ? <View style={[styles.stage, stageLayout]} /> : state === 'failed' || !valid ? (
      <View style={[styles.stage, stageLayout, styles.feedback]}>
        <Icon name="alert-circle-outline" color={colors.goldLight} size={24} />
        <AppText accessibilityRole="alert" color={colors.onForest} style={ui.centerText}>{ta.videoError}</AppText>
        {valid && <Button label={ta.retry} variant="inverse" icon="refresh-outline" onPress={() => { setStart(position.current); setState('loading'); }} />}
      </View>
    ) : (
      <View style={[styles.stage, stageLayout, styles.frame, !fullScreen && styles.dialogFrame]}>
        {orientationReady && <Player id={id} autoplay start={start} onPosition={onPosition} onBuffer={onBuffer} onReady={onReady} onFailed={onFailed} />}
        {state === 'loading' && <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator color={colors.goldLight} />
          <AppText variant="small" color={colors.white} accessibilityLiveRegion="polite">{ta.loading}</AppText>
        </View>}
      </View>
    )}
  </Overlay>;
}

const styles = StyleSheet.create({
  stage: { width: '100%', minHeight: 200, backgroundColor: colors.videoBackground },
  fullScreenStage: { flex: 1, minHeight: 0 },
  frame: { overflow: 'hidden' },
  dialogFrame: { aspectRatio: 16 / 9 },
  loading: {
    ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center',
    gap: space.sm, backgroundColor: colors.videoBackground,
  },
  feedback: { gap: space.md, padding: space.xl, alignItems: 'center', justifyContent: 'center' },
});
