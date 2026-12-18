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
import { StudentSessionProvider, useStudentSession } from '@/features/auth/student-session-provider';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = { anchor: '(tabs)', screenErrorBoundary: ErrorBoundary };

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <View style={styles.fallback}><ErrorState retry={() => { void retry(); }} /></View>;
}

export default function RootLayout() {
  return <StudentSessionProvider><AppNavigator /></StudentSessionProvider>;
}

function AppNavigator() {
  const session = useStudentSession();
  const [loaded, fontError] = useFonts({
    [font.regular]: require('../../assets/fonts/NotoSansTamil_400Regular.ttf'),
    [font.medium]: require('../../assets/fonts/NotoSansTamil_500Medium.ttf'),
    [font.bold]: require('../../assets/fonts/NotoSansTamil_700Bold.ttf'),
    ...Ionicons.font,
  });
  const [showLaunch, setShowLaunch] = useState(true);
  const ready = (loaded || Boolean(fontError)) && session.status !== 'loading';
  const finishLaunch = useCallback(() => setShowLaunch(false), []);

  return <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <View style={styles.root}>
      {ready && <View
        style={styles.root}
        accessibilityElementsHidden={showLaunch}
        importantForAccessibility={showLaunch ? 'no-hide-descendants' : 'auto'}
      >
        {session.status === 'error' ? (
          <View style={styles.fallback}><ErrorState message={ta.profileStorageError} retry={session.restore} /></View>
        ) : (
          <Stack screenOptions={{ headerShown: false, gestureEnabled: true, contentStyle: { backgroundColor: colors.page } }}>
            <Stack.Protected guard={session.profile === null}>
              <Stack.Screen name="login" options={{ title: ta.signIn }} />
            </Stack.Protected>
            <Stack.Protected guard={session.profile !== null}>
              <Stack.Screen name="(tabs)" options={{ title: ta.home }} />
              <Stack.Screen name="grade/[grade]" options={{ title: ta.practiceTab }} />
              <Stack.Screen name="recordings" options={{ title: ta.classRecordings }} />
              <Stack.Screen name="quiz/[grade]" options={{ title: ta.gradeFour }} />
              <Stack.Screen name="results/[grade]" options={{ title: ta.results }} />
              <Stack.Screen name="review/[grade]" options={{ title: ta.review }} />
              <Stack.Screen name="+not-found" options={{ title: ta.notFound }} />
            </Stack.Protected>
            <Stack.Screen name="privacy" options={{ title: ta.privacy }} />
            <Stack.Screen name="support" options={{ title: ta.support }} />
          </Stack>
        )}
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
