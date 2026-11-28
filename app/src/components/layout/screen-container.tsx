import { useIsFocused } from 'expo-router';
import type { ComponentProps, ComponentRef, PropsWithChildren, ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, contentWidth } from '@/constants/theme';
import { AppHeader } from './app-header';
import { MintWaves } from './mint-waves';
import { NativeTabInsets } from './native-tab-insets';

type FrameProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  back?: () => void;
  headerRight?: ReactNode;
  topBar?: ReactNode;
  tab?: boolean;
  footer?: ReactNode;
  decorated?: boolean;
}>;

export function ScreenFrame({ children, title, subtitle, back, headerRight, topBar, tab, footer, decorated }: FrameProps) {
  const focused = useIsFocused();
  const screen = (
    <SafeAreaView
      style={styles.safe}
      edges={tab ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      aria-hidden={!focused}
      accessibilityElementsHidden={!focused}
      importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}
    >
      <View style={[styles.toolbar, decorated && styles.decoratedToolbar]}>
        <AppHeader title={title} subtitle={subtitle} back={back} right={headerRight} tabTitle={Boolean(tab && !back)} />
        {topBar}
      </View>
      <View style={styles.main}>
        {decorated && <MintWaves edge={footer ? 'bottom' : 'top'} />}
        {children}
      </View>
      {footer ? (
        <View style={styles.footer}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
  return tab ? <NativeTabInsets>{screen}</NativeTabInsets> : screen;
}

export function ScreenContainer({
  children,
  scrollRef,
  keyboardShouldPersistTaps,
  refreshControl,
  ...frame
}: FrameProps & {
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  keyboardShouldPersistTaps?: ComponentProps<typeof ScrollView>['keyboardShouldPersistTaps'];
  refreshControl?: ComponentProps<typeof ScrollView>['refreshControl'];
}) {
  return (
    <ScreenFrame {...frame}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    </ScreenFrame>
  );
}

export const screenStyles = StyleSheet.create({
  content: { width: '100%', maxWidth: contentWidth, alignSelf: 'center', padding: 16, gap: 16 },
  toolbarProgress: { width: '100%', maxWidth: contentWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 2, paddingBottom: 7 },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  toolbar: { backgroundColor: colors.paper, borderBottomWidth: 1, borderBottomColor: colors.lineStrong },
  decoratedToolbar: { borderBottomWidth: 0 },
  main: { flex: 1, backgroundColor: colors.page },
  scroll: { flex: 1 },
  content: { ...screenStyles.content, paddingBottom: 24 },
  footer: {
    backgroundColor: colors.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  footerInner: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
