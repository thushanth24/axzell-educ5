import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText, IconButton, ui } from '@/components/ui/primitives';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { colors, radius, space, typography } from '@/constants/theme';

const mark: number = require('../../../assets/images/axzell-mark.webp');

export function AppHeader({
  title,
  subtitle,
  back,
  right,
  tabTitle,
  maxWidth,
}: {
  title?: string;
  subtitle?: string;
  back?: () => void;
  right?: ReactNode;
  tabTitle: boolean;
  maxWidth: number;
}) {
  const { gutter, short, stackHeaderActions, compact } = useResponsiveLayout();
  const showBrand = !title && !back;
  const gradeBadge = showBrand && subtitle && !stackHeaderActions;
  const largeTitle = tabTitle && !showBrand;
  const stackedActions = !!right && stackHeaderActions && !short;
  const narrowTabTitle = tabTitle && !!right && !stackedActions && compact;

  return (
    <View style={[styles.inner, { maxWidth, paddingHorizontal: gutter }, narrowTabTitle && styles.narrow, stackedActions && styles.stacked]}>
      <View style={[styles.leading, stackedActions && styles.leadingStacked]}>
        {back ? (
          <IconButton label={ta.back} icon="chevron-back" tone="ghost" onPress={back} />
        ) : showBrand ? (
          <View style={styles.brandMark}>
            <Image
              source={academy.logo ? { uri: academy.logo } : mark}
              style={styles.logo}
              resizeMode="contain"
              accessible={false}
            />
          </View>
        ) : null}
        <View style={ui.grow}>
          <AppText
            variant={largeTitle ? 'title' : 'label'}
            color={colors.textStrong}
            accessibilityRole="header"
            style={[
              largeTitle && styles.tabTitle,
              narrowTabTitle && styles.narrowTabTitle,
              showBrand && styles.brandTitle,
            ]}
          >
            {title ?? academy.name}
          </AppText>
          {subtitle && !gradeBadge ? (
            <AppText variant="small" color={colors.muted}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>
      {gradeBadge && <View style={styles.pill}><AppText variant="small" color={colors.primaryDark}>{subtitle}</AppText></View>}
      {right ? <View style={[styles.right, stackedActions && styles.rightStacked]}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.xs,
  },
  narrow: { paddingHorizontal: space.md, gap: space.xs },
  stacked: { alignItems: 'stretch', flexDirection: 'column', gap: space.xs },
  leading: { flex: 1, minWidth: 0, flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  leadingStacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: radius.icon,
    backgroundColor: colors.white,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.line,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.xs,
  },
  logo: { width: '100%', height: '100%', backgroundColor: colors.white },
  tabTitle: { marginTop: space.sm },
  narrowTabTitle: { fontSize: typography.heading.size, lineHeight: typography.heading.line },
  pill: { maxWidth: '36%', borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs, backgroundColor: colors.sage },
  brandTitle: { fontWeight: '700' },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  rightStacked: { alignSelf: 'flex-end' },
});
