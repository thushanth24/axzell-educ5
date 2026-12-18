import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Notice, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import { Player } from './player';
import { isVideoId } from './player-config';

export function VideoExplanation({ id, watch }: { id: string | null; watch: (key: string) => void }) {
  if (Platform.OS === 'ios' || process.env.EXPO_PUBLIC_HIDE_EXTERNAL_VIDEO === 'true' || !isVideoId(id)) return null;
  return <View style={ui.stackSmall}>
    <AppText variant="label">{ta.video}</AppText>
    <Button label={ta.watch} icon="play-circle-outline" variant="secondary" onPress={() => watch(id)} />
  </View>;
}

export function VideoModal({ id, close, title = ta.video }: { id: string; close: () => void; title?: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    if (state !== 'loading') return;
    const timer = setTimeout(() => setState('failed'), 20000);
    return () => clearTimeout(timer);
  }, [state]);

  return <Overlay title={title} close={close} wide>
    {state === 'loading' && <View style={ui.row}>
      <ActivityIndicator color={colors.primary} /><AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite">{ta.loading}</AppText>
    </View>}
    {state === 'failed' || !isVideoId(id) ? <>
      <Notice alert>{ta.videoError}</Notice>
      {isVideoId(id) && <Button label={ta.retry} variant="secondary" icon="refresh-outline" onPress={() => setState('loading')} />}
    </> : <View style={styles.frame}><Player id={id} onReady={() => setState('ready')} onFailed={() => setState('failed')} /></View>}
  </Overlay>;
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 16 / 9, minHeight: 200, backgroundColor: colors.forest, borderRadius: radius.control, overflow: 'hidden' },
});
