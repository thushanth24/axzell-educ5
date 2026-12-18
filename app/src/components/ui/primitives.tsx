import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps, type ReactNode } from 'react';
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
import { colors, radius, size, space, typography } from '@/constants/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type Tone = 'sky' | 'sage' | 'mint' | 'yellow' | 'rose' | 'neutral';
const tones = {
  sky: [colors.sky, colors.blue],
  sage: [colors.sage, colors.primaryDark],
  mint: [colors.mint, colors.green],
  yellow: [colors.yellow, colors.yellowText],
  rose: [colors.rose, colors.red],
  neutral: [colors.input, colors.muted],
} as const;

export function Icon({ name, size: iconSize = size.icon, color = colors.primaryDark }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons accessible={false} aria-hidden name={name} size={iconSize} color={color} />;
}

export function IconTile({ name, tone = 'sage', compact = false }: { name: IconName; tone?: Tone; compact?: boolean }) {
  const [backgroundColor, color] = tones[tone];
  return (
    <View style={[styles.iconTile, compact && styles.iconCompact, { backgroundColor }]}>
      <Icon name={name} color={color} size={compact ? 18 : 22} />
    </View>
  );
}

type Variant = keyof typeof typography;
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
  const type = typography[variant];
  return (
    <Text
      accessibilityLanguage={tamil ? 'ta-LK' : 'en-LK'}
      {...props}
      style={[
        { color, minWidth: 0, fontSize: type.size, lineHeight: tamil ? type.tamilLine : type.line },
        tamil ? { fontFamily: type.tamilFont } : { fontFamily: systemFont, fontWeight: type.weight },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'plain' | 'inverse' | 'danger';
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
  const [focused, setFocused] = useState(false);
  const inactive = disabled && !busy;
  const color = inactive ? colors.muted : variant === 'primary' || variant === 'danger' ? colors.white : colors.primaryDark;
  const graphic = icon && <Icon name={icon} size={18} color={color} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityLanguage={containsTamil(accessibilityLabel ?? label) ? 'ta-LK' : 'en-LK'}
      accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && styles.pressed,
        inactive && styles.disabledButton,
        inactive && variant === 'plain' && styles.plain,
        style,
        focused && !disabled && !busy && styles.focus,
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
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityLanguage={containsTamil(label) ? 'ta-LK' : 'en-LK'}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.iconButton,
        tone === 'tint' && styles.iconButtonTint,
        tone === 'ghost' && styles.iconButtonGhost,
        pressed && styles.pressed,
        disabled && styles.disabled,
        focused && !disabled && styles.focus,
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
    tone === 'yellow' ? colors.yellowLine : tone === 'rose' ? colors.redLine : tone === 'neutral' ? colors.line : colors.greenLine;
  return (
    <View style={[styles.badge, { backgroundColor, borderColor }]}>
      {icon ? <Icon name={icon} size={13} color={color} /> : null}
      <AppText variant="small" color={color} style={styles.badgeText}>
        {label}
      </AppText>
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Notice({ children, title, alert = false, tone = 'yellow' }: {
  children: ReactNode; title?: string; alert?: boolean; tone?: 'yellow' | 'mint' | 'neutral';
}) {
  const [backgroundColor, color] = tones[alert ? 'rose' : tone];
  const borderColor = alert ? colors.redLine : tone === 'mint' ? colors.greenLine : tone === 'neutral' ? colors.line : colors.yellowLine;
  return (
    <View accessibilityRole={alert ? 'alert' : undefined} accessibilityLiveRegion={alert ? 'assertive' : 'polite'}
      style={[styles.notice, { backgroundColor, borderColor }]}>
      <Icon
        name={alert ? 'alert-circle-outline' : tone === 'mint' ? 'checkmark-circle-outline' : 'information-circle-outline'}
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

export const ui = StyleSheet.create({
  stack: { gap: space.md },
  stackSmall: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  grow: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
});

const systemFont = Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined;

const styles = StyleSheet.create({
  iconTile: {
    width: size.tile,
    height: size.tile,
    borderRadius: radius.icon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCompact: { width: 32, height: 32, borderRadius: radius.small },
  button: {
    minWidth: size.touch,
    minHeight: size.button,
    borderRadius: radius.control,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.sage },
  plain: { backgroundColor: 'transparent' },
  inverse: { backgroundColor: colors.gold },
  danger: { backgroundColor: colors.red },
  focus: { borderWidth: 2, borderColor: colors.focus },
  buttonLabel: { textAlign: 'center', flexShrink: 1, maxWidth: '100%' },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.5 },
  disabledButton: { backgroundColor: colors.input, borderColor: colors.line },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeText: { flexShrink: 1 },
  iconButton: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.input,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconButtonTint: {
    backgroundColor: colors.sage,
  },
  iconButtonGhost: {
    backgroundColor: 'transparent',
  },
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.paper,
    padding: space.lg,
    gap: space.md,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.control,
    padding: space.md,
  },
});
