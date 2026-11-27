import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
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

  useEffect(() => {
    if ((loaded || fontError) && Platform.OS !== 'web') void SplashScreen.hideAsync().catch(() => {});
  }, [loaded, fontError]);

  if (!loaded && !fontError) return <View style={styles.startup}>
    <Image source={require('../../assets/images/splash-icon.png')} style={styles.logo} accessible={false} />
    <ActivityIndicator color={colors.primary} />
    <Text accessibilityLanguage="ta-LK" style={styles.wait}>{ta.wait}</Text>
  </View>;

  return <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
      <Stack.Screen name="(tabs)" options={{ title: ta.home }} />
      <Stack.Screen name="grade/[grade]" options={{ title: ta.practiceTab }} />
      <Stack.Screen name="quiz/[grade]" options={{ title: ta.gradeFour }} />
      <Stack.Screen name="results/[grade]" options={{ title: ta.results }} />
      <Stack.Screen name="review/[grade]" options={{ title: ta.review }} />
      <Stack.Screen name="+not-found" options={{ title: ta.notFound }} />
    </Stack>
    <StatusBar style="dark" />
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  startup: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, backgroundColor: colors.page },
  fallback: { flex: 1, justifyContent: 'center', backgroundColor: colors.page, padding: 16 },
  logo: { width: 100, height: 100 },
  wait: { color: colors.muted, padding: 10 },
});
