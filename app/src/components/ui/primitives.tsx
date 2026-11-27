import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { ta } from '@/constants/tamil';
import { colors, font, radius } from '@/constants/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type Tone = 'sage' | 'mint' | 'yellow' | 'rose';
const tones = {
  sage: [colors.sage, colors.primaryDark],
  mint: [colors.mint, colors.green],
  yellow: [colors.yellow, colors.yellowText],
  rose: [colors.rose, colors.red],
} as const;

export function Icon({ name, size = 20, color = colors.primaryDark }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons accessible={false} aria-hidden name={name} size={size} color={color} />;
}

export function IconTile({ name, tone = 'sage', compact = false }: { name: IconName; tone?: Tone; compact?: boolean }) {
  const [backgroundColor, color] = tones[tone];
  return (
    <View style={[styles.iconTile, compact && styles.iconCompact, { backgroundColor }]}>
      <Icon name={name} color={color} size={compact ? 18 : 22} />
    </View>
  );
}

type Variant = 'body' | 'small' | 'label' | 'heading' | 'title' | 'hero';
export function AppText({
  variant = 'body',
  color = colors.text,
  style,
  ...props
}: TextProps & { variant?: Variant; color?: string }) {
  return <Text accessibilityLanguage="ta-LK" {...props} style={[styles[variant], { color }, style]} />;
}

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'plain';
  icon?: IconName;
  iconPosition?: 'start' | 'end';
  disabled?: boolean;
  busy?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconPosition = 'start',
  disabled,
  busy,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const color = variant === 'primary' ? colors.white : colors.primaryDark;
  const graphic = icon && <Icon name={icon} size={18} color={color} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? styles.primary : variant === 'secondary' ? styles.secondary : styles.plain,
        pressed && styles.pressed,
        (disabled || busy) && styles.disabled,
        style,
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={color} /> : iconPosition === 'start' && graphic}
      <AppText variant="label" color={color} style={styles.buttonLabel}>
        {label}
      </AppText>
      {!busy && iconPosition === 'end' && graphic}
    </Pressable>
  );
}

export function IconButton({
  label,
  icon,
  onPress,
  tone = 'neutral',
  disabled,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  tone?: 'neutral' | 'tint' | 'ghost';
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        tone === 'tint' && styles.iconButtonTint,
        tone === 'ghost' && styles.iconButtonGhost,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} size={tone === 'ghost' ? 22 : 19} color={tone === 'tint' ? colors.primaryDark : colors.textStrong} />
    </Pressable>
  );
}

export function Badge({
  label,
  icon,
  tone = 'sage',
}: {
  label: string;
  icon?: IconName;
  tone?: Tone;
}) {
  const [backgroundColor, color] = tones[tone];
  const borderColor =
    tone === 'mint' ? colors.greenLine : tone === 'yellow' ? colors.yellowLine : tone === 'rose' ? colors.redLine : colors.greenLine;
  return (
    <View style={[styles.badge, { backgroundColor, borderColor }]}>
      {icon ? <Icon name={icon} size={13} color={color} /> : null}
      <AppText variant="small" color={color} style={styles.badgeText} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Notice({ children, alert = false }: { children: ReactNode; alert?: boolean }) {
  return (
    <View accessibilityRole={alert ? 'alert' : undefined} style={[styles.notice, alert && styles.noticeAlert]}>
      <Icon
        name={alert ? 'alert-circle-outline' : 'information-circle-outline'}
        size={18}
        color={alert ? colors.red : colors.yellowText}
      />
      <AppText variant="small" color={alert ? colors.red : colors.yellowText} style={styles.noticeText}>
        {children}
      </AppText>
    </View>
  );
}

export function DemoNotice() {
  return (
    <Notice>
      <AppText variant="small" color={colors.yellowText} style={styles.boldInline}>
        {ta.demoTitle}:{' '}
      </AppText>
      {ta.demo}
    </Notice>
  );
}

export const ui = StyleSheet.create({
  stack: { gap: 10 },
  stackSmall: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
});

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#0b1e16',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  android: { elevation: 1 },
  default: { boxShadow: '0 2px 8px #0b1e160b' },
});

const styles = StyleSheet.create({
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 23 },
  small: { fontFamily: font.medium, fontSize: 12.5, lineHeight: 19 },
  label: { fontFamily: font.bold, fontSize: 14, lineHeight: 20 },
  heading: { fontFamily: font.bold, fontSize: 18, lineHeight: 27 },
  title: { fontFamily: font.bold, fontSize: 21, lineHeight: 31 },
  hero: { fontFamily: font.bold, fontSize: 24, lineHeight: 34 },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: radius.icon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCompact: { width: 34, height: 34, borderRadius: 10 },
  button: {
    minHeight: 50,
    borderRadius: radius.control,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primary: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  secondary: { backgroundColor: colors.paper, borderColor: colors.lineStrong },
  plain: { backgroundColor: 'transparent' },
  buttonLabel: { textAlign: 'center', flexShrink: 1 },
  pressed: { opacity: 0.84, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeText: { fontSize: 12, lineHeight: 16 },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.page,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  iconButtonTint: {
    backgroundColor: colors.sage,
    borderColor: colors.greenLine,
  },
  iconButtonGhost: {
    marginStart: -5,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
    borderRadius: radius.card,
    backgroundColor: colors.paper,
    padding: 16,
    gap: 12,
    ...cardShadow,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.yellow,
    borderColor: colors.yellowLine,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  noticeAlert: { backgroundColor: colors.rose, borderColor: colors.redLine },
  noticeText: { flex: 1 },
  boldInline: { fontFamily: font.bold },
});
