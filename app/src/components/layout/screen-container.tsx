import { useIsFocused } from 'expo-router';
import type { ComponentProps, ComponentRef, PropsWithChildren, ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, contentWidth, space } from '@/constants/theme';
import { AppHeader } from './app-header';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

type FrameProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  back?: () => void;
  headerRight?: ReactNode;
  topBar?: ReactNode;
  tab?: boolean;
  footer?: ReactNode;
  layout?: 'reading' | 'workspace';
}>;

export function ScreenFrame({ children, title, subtitle, back, headerRight, topBar, tab, footer, layout = 'reading' }: FrameProps) {
  const focused = useIsFocused();
  const { navigation, gutter, workspaceWidth } = useResponsiveLayout();
  const maxWidth = layout === 'workspace' ? workspaceWidth : contentWidth;
  const rootTab = Boolean(tab && !back);
  const screen = (
    <SafeAreaView
      style={[styles.safe, rootTab && styles.groupedBackground]}
      edges={tab ? navigation === 'bottom' ? ['top', 'left', 'right'] : ['top', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom']}
      aria-hidden={!focused}
      accessibilityElementsHidden={!focused}
      importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}
    >
      <View style={[styles.toolbar, rootTab && styles.groupedToolbar]}>
        <AppHeader title={title} subtitle={subtitle} back={back} right={headerRight} tabTitle={rootTab} maxWidth={maxWidth} />
        {topBar}
      </View>
      <View style={styles.main}>{children}</View>
      {footer ? (
        <View style={styles.footer}>
          <View style={[styles.footerInner, { paddingHorizontal: gutter }]}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
  return screen;
}

export function ScreenContainer({
  children,
  scrollRef,
  keyboardShouldPersistTaps,
  refreshControl,
  footer,
  centerContent,
  layout = 'reading',
  ...frame
}: FrameProps & {
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  keyboardShouldPersistTaps?: ComponentProps<typeof ScrollView>['keyboardShouldPersistTaps'];
  refreshControl?: ComponentProps<typeof ScrollView>['refreshControl'];
  centerContent?: boolean;
}) {
  const { scrollFooter, short, gutter, workspaceWidth } = useResponsiveLayout();
  return (
    <ScreenFrame {...frame} layout={layout} footer={scrollFooter ? undefined : footer}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.content, centerContent && styles.centerContent, short && styles.shortContent, { paddingHorizontal: gutter, maxWidth: layout === 'workspace' ? workspaceWidth : contentWidth }]}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        refreshControl={refreshControl}
      >
        {children}
        {scrollFooter ? footer : null}
      </ScrollView>
    </ScreenFrame>
  );
}

export const screenStyles = StyleSheet.create({
  content: { width: '100%', maxWidth: contentWidth, alignSelf: 'center', padding: space.xl, gap: space.lg },
  toolbarProgress: { width: '100%', maxWidth: contentWidth, alignSelf: 'center', paddingHorizontal: space.xl, paddingBottom: space.sm },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  toolbar: { backgroundColor: colors.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  groupedBackground: { backgroundColor: colors.page },
  groupedToolbar: { backgroundColor: colors.paper },
  main: { flex: 1, backgroundColor: colors.page },
  scroll: { flex: 1 },
  shortContent: { paddingTop: space.md },
  centerContent: { flexGrow: 1, justifyContent: 'center' },
  content: { ...screenStyles.content, paddingBottom: space.section },
  footer: {
    backgroundColor: colors.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  footerInner: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
  },
});
