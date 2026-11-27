import { useIsFocused } from 'expo-router';
import type { ComponentProps, ComponentRef, PropsWithChildren, ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, contentWidth } from '@/constants/theme';
import { AppHeader } from './app-header';

type FrameProps = PropsWithChildren<{
  title?: string; subtitle?: string; back?: () => void; tab?: boolean; footer?: ReactNode;
}>;

export function ScreenFrame({ children, title, subtitle, back, tab, footer }: FrameProps) {
  const focused = useIsFocused();
  return <SafeAreaView style={styles.safe} edges={tab ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
    aria-hidden={!focused} accessibilityElementsHidden={!focused} importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
    <AppHeader title={title} subtitle={subtitle} back={back} />
    <View style={styles.main}>{children}</View>
    {footer && <View style={styles.footer}><View style={styles.footerInner}>{footer}</View></View>}
  </SafeAreaView>;
}

export function ScreenContainer({ children, scrollRef, keyboardShouldPersistTaps, ...frame }: FrameProps & {
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  keyboardShouldPersistTaps?: ComponentProps<typeof ScrollView>['keyboardShouldPersistTaps'];
}) {
  return <ScreenFrame {...frame}>
    <ScrollView ref={scrollRef} style={styles.main} contentContainerStyle={styles.content}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}>
      {children}
    </ScrollView>
  </ScreenFrame>;
}

export const screenStyles = StyleSheet.create({
  content: { width: '100%', maxWidth: contentWidth, alignSelf: 'center', padding: 16, gap: 14 },
});
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  main: { flex: 1, backgroundColor: colors.page },
  content: { ...screenStyles.content, paddingBottom: 24 },
  footer: { backgroundColor: colors.paper, borderTopWidth: 1, borderColor: colors.line },
  footerInner: { width: '100%', maxWidth: contentWidth, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8 },
});
