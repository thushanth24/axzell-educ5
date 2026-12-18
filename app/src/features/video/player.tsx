import Constants from 'expo-constants';
import { useMemo } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { canNavigate, playerPage, type PlayerProps } from './player-config';

const appId = Platform.OS === 'ios' ? Constants.expoConfig?.ios?.bundleIdentifier : Constants.expoConfig?.android?.package;
const origin = `https://${appId ?? 'lk.arivuchittu.scholarship'}`;

export function Player({ id, autoplay = false, onReady, onFailed, onBuffer, start, onPosition }: PlayerProps) {
  const source = useMemo(() => ({ html: playerPage(id, origin, autoplay, start), baseUrl: `${origin}/` }), [id, autoplay, start]);

  return <WebView
    // Static HTML requires a wildcard here. The navigation callback below allows only the local page and its exact embed.
    originWhitelist={['*']}
    onShouldStartLoadWithRequest={({ url }) => canNavigate(url, origin, id, autoplay)}
    source={source}
    accessibilityLabel={ta.video}
    style={styles.player}
    allowsFullscreenVideo allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={!autoplay}
    allowFileAccess={false} mixedContentMode="never" sharedCookiesEnabled={false} thirdPartyCookiesEnabled={false}
    setSupportMultipleWindows={false} allowsLinkPreview={false}
    onMessage={({ nativeEvent }) => {
      if (nativeEvent.data === 'buffering') onBuffer();
      if (nativeEvent.data.startsWith('time:')) onPosition(Number(nativeEvent.data.slice(5)));
      if (nativeEvent.data === 'ready') onReady();
      if (nativeEvent.data === 'error') onFailed();
    }}
    onError={onFailed} onHttpError={onFailed} onContentProcessDidTerminate={onFailed}
  />;
}

const styles = StyleSheet.create({ player: { flex: 1, backgroundColor: colors.videoBackground } });
