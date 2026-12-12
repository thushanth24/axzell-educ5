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
const textSize: Record<Variant, number> = {
  body: 17,
  small: 13,
  label: 16,
  heading: 20,
  title: 24,
  hero: 34,
};
const tamilCharacters = /[\u0b80-\u0bff]/u;

function containsTamil(children: ReactNode): boolean {
  if (typeof children === 'string') return tamilCharacters.test(children);
  return Array.isArray(children) && children.some(containsTamil);
}

export function AppText({
  variant = 'body',
  color = colors.text,
  style,
  children,
  ...props
}: TextProps & { variant?: Variant; color?: string }) {
  const tamil = containsTamil(children);
  return (
    <Text
      accessibilityLanguage={tamil ? 'ta-LK' : 'en-LK'}
      {...props}
      style={[(tamil ? tamilText : systemText)[variant], { color, fontSize: textSize[variant] }, style]}
    >
      {children}
    </Text>
  );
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
      accessibilityLanguage={containsTamil(accessibilityLabel ?? label) ? 'ta-LK' : 'en-LK'}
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
      accessibilityLanguage={containsTamil(label) ? 'ta-LK' : 'en-LK'}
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
      <Icon name={icon} size={tone === 'ghost' ? 22 : 19} color={tone === 'neutral' ? colors.textStrong : colors.primaryDark} />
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

export function Notice({ children, title, alert = false }: { children: ReactNode; title?: string; alert?: boolean }) {
  const color = alert ? colors.red : colors.yellowText;
  return (
    <View accessibilityRole={alert ? 'alert' : undefined} style={[styles.notice, alert && styles.noticeAlert]}>
      <Icon
        name={alert ? 'alert-circle-outline' : 'information-circle-outline'}
        size={18}
        color={color}
      />
      <View style={ui.grow}>
        {title ? <AppText variant="label" color={color}>{title}</AppText> : null}
        <AppText variant="small" color={color}>{children}</AppText>
      </View>
    </View>
  );
}

export function DemoNotice() {
  return (
    <Notice title={ta.demoTitle}>{ta.demo}</Notice>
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

// Use the shared sizes with extra line spacing for Tamil vowel signs.
const tamilText = StyleSheet.create({
  body: { fontFamily: font.regular, lineHeight: 26 },
  small: { fontFamily: font.regular, lineHeight: 20 },
  label: { fontFamily: font.medium, lineHeight: 24 },
  heading: { fontFamily: font.bold, lineHeight: 29 },
  title: { fontFamily: font.bold, lineHeight: 34 },
  hero: { fontFamily: font.bold, lineHeight: 46 },
});

const systemFont = Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined;
const systemText = StyleSheet.create({
  body: { fontFamily: systemFont, lineHeight: 24 },
  small: { fontFamily: systemFont, lineHeight: 18 },
  label: { fontFamily: systemFont, lineHeight: 21, fontWeight: '600' },
  heading: { fontFamily: systemFont, lineHeight: 25, fontWeight: '600' },
  title: { fontFamily: systemFont, lineHeight: 30, fontWeight: '700', letterSpacing: -0.45 },
  hero: { fontFamily: systemFont, lineHeight: 41, fontWeight: '700', letterSpacing: -0.8 },
});

const styles = StyleSheet.create({
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: radius.icon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCompact: { width: 34, height: 34, borderRadius: 10 },
  button: {
    minWidth: 44,
    minHeight: 48,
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
  primary: { backgroundColor: colors.primary, borderColor: colors.primary, minHeight: 50 },
  secondary: { backgroundColor: colors.sage },
  plain: { backgroundColor: 'transparent' },
  buttonLabel: { textAlign: 'center', flexShrink: 1 },
  pressed: { opacity: 0.78 },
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
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.paper,
    padding: 16,
    gap: 12,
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
});
