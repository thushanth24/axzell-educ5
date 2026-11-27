import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { LaunchAnimation } from '@/components/layout/launch-animation';
import { ErrorState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, font } from '@/constants/theme';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = { anchor: '(tabs)', screenErrorBoundary: ErrorBoundary };

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <View style={styles.fallback}><ErrorState retry={() => { void retry(); }} /></View>;
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    [font.regular]: require('../../assets/fonts/NotoSansTamil_400Regular.ttf'),
    [font.medium]: require('../../assets/fonts/NotoSansTamil_500Medium.ttf'),
    [font.bold]: require('../../assets/fonts/NotoSansTamil_700Bold.ttf'),
    ...Ionicons.font,
  });
  const [showLaunch, setShowLaunch] = useState(true);
  const ready = loaded || Boolean(fontError);
  const finishLaunch = useCallback(() => setShowLaunch(false), []);

  return <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <View style={styles.root}>
      {ready && <View
        style={styles.root}
        accessibilityElementsHidden={showLaunch}
        importantForAccessibility={showLaunch ? 'no-hide-descendants' : 'auto'}
      >
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: 240, gestureEnabled: true, contentStyle: { backgroundColor: colors.page } }}>
          <Stack.Screen name="(tabs)" options={{ title: ta.home }} />
          <Stack.Screen name="grade/[grade]" options={{ title: ta.practiceTab }} />
          <Stack.Screen name="quiz/[grade]" options={{ title: ta.gradeFour }} />
          <Stack.Screen name="results/[grade]" options={{ title: ta.results }} />
          <Stack.Screen name="review/[grade]" options={{ title: ta.review }} />
          <Stack.Screen name="+not-found" options={{ title: ta.notFound }} />
        </Stack>
      </View>}
      {showLaunch && <LaunchAnimation ready={ready} fontsLoaded={loaded} onFinish={finishLaunch} />}
      <StatusBar style={showLaunch ? 'light' : 'dark'} />
    </View>
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  fallback: { flex: 1, justifyContent: 'center', backgroundColor: colors.page, padding: 16 },
});
