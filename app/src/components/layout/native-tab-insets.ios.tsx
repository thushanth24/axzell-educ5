import type { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';
import { colors } from '@/constants/theme';

export function NativeTabInsets({ children }: PropsWithChildren) {
  return <SafeAreaView edges={{ bottom: true }} style={styles.safe}>{children}</SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { backgroundColor: colors.page } });
