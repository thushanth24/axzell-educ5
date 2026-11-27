import type { ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText, IconButton, ui } from '@/components/ui/primitives';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, contentWidth, radius } from '@/constants/theme';

const mark: number = require('../../../assets/images/axzell-mark.webp');

export function AppHeader({
  title,
  subtitle,
  back,
  right,
  tabTitle,
}: {
  title?: string;
  subtitle?: string;
  back?: () => void;
  right?: ReactNode;
  tabTitle: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const showBrand = !title && !back;
  const supportingText = subtitle ?? (showBrand ? ta.tagline : undefined);
  const stackedActions = !!right && fontScale > 1.25 && width / fontScale < 340;
  const narrowTabTitle = tabTitle && !!right && !stackedActions && width < 360;

  return (
    <View style={[styles.inner, narrowTabTitle && styles.narrow, stackedActions && styles.stacked]}>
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
            variant="heading"
            color={tabTitle ? colors.forest : colors.textStrong}
            accessibilityRole="header"
            style={[
              tabTitle && styles.tabTitle,
              narrowTabTitle && styles.narrowTabTitle,
              showBrand && styles.brandTitle,
            ]}
          >
            {title ?? academy.name}
          </AppText>
          {supportingText ? (
            <AppText variant="small" color={colors.muted} style={styles.subtitle}>
              {supportingText}
            </AppText>
          ) : null}
        </View>
      </View>
      {right ? <View style={[styles.right, stackedActions && styles.rightStacked]}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 5,
  },
  narrow: { paddingHorizontal: 12, gap: 6 },
  stacked: { alignItems: 'stretch', flexDirection: 'column', gap: 5 },
  leading: { flex: 1, minWidth: 0, flexDirection: 'row', gap: 9, alignItems: 'center' },
  leadingStacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: radius.icon,
    backgroundColor: colors.white,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.yellowLine,
    borderWidth: 1,
    padding: 4,
  },
  logo: { width: '100%', height: '100%', backgroundColor: colors.white },
  tabTitle: { fontSize: 21, lineHeight: 29 },
  narrowTabTitle: { fontSize: 18, lineHeight: 26 },
  brandTitle: { fontSize: 19, lineHeight: 25 },
  subtitle: { fontSize: 12, lineHeight: 17 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rightStacked: { alignSelf: 'flex-end' },
});
