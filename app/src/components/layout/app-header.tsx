import type { ReactNode } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { AppText, IconButton, ui } from '@/components/ui/primitives';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, contentWidth, font } from '@/constants/theme';

const mark: number = require('../../../assets/images/axzell-mark.webp');

export function AppHeader({
  title,
  subtitle,
  back,
  right,
}: {
  title?: string;
  subtitle?: string;
  back?: () => void;
  right?: ReactNode;
}) {
  const isHome = !title && !back;

  return (
    <View style={styles.background}>
      <View style={styles.inner}>
        {back ? (
          <IconButton label={ta.back} icon="chevron-back" tone="ghost" onPress={back} />
        ) : isHome ? (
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
            variant={isHome || !back ? 'title' : 'heading'}
            color={colors.textStrong}
            numberOfLines={2}
            accessibilityRole="header"
            style={[styles.title, isHome && styles.brandTitle]}
          >
            {title ?? academy.name}
          </AppText>
          {subtitle ? (
            <AppText variant="small" color={colors.muted} numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const headerShadow = Platform.select({
  ios: {
    shadowColor: '#0b1e16',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  android: { elevation: 2 },
  default: {},
});

const styles = StyleSheet.create({
  background: {
    backgroundColor: colors.paper,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.lineStrong,
    ...headerShadow,
  },
  inner: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 62,
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.white,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.yellowLine,
    borderWidth: 1,
    padding: 4,
  },
  logo: { width: '100%', height: '100%', backgroundColor: colors.white },
  title: { fontSize: 19, lineHeight: 26 },
  brandTitle: { fontFamily: font.bold, fontSize: 20, letterSpacing: -0.3 },
  subtitle: { fontSize: 12, lineHeight: 16 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
