import { useState, type ComponentProps } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { colors, radius, size, space, typography } from '@/constants/theme';
import { AppText, Icon, type IconName } from './primitives';

type FieldProps = ComponentProps<typeof TextInput> & {
  label: string;
  icon?: IconName;
  invalid?: boolean;
};

export function FormField({ label, icon, invalid = false, style, editable, onFocus, onBlur, ...props }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <AppText variant="label" color={colors.textStrong}>{label}</AppText>
      <View style={[styles.control, editable === false && styles.disabled, focused && styles.focused, invalid && styles.invalid]}>
        {icon && <Icon name={icon} color={focused ? colors.primary : colors.muted} />}
        <TextInput
          {...props}
          accessibilityLabel={label}
          aria-invalid={invalid}
          editable={editable}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[styles.input, Platform.OS === 'web' && styles.webInput, style]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  control: {
    minHeight: size.button, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md,
    backgroundColor: colors.paper, borderColor: colors.lineStrong, borderWidth: 1, borderRadius: radius.control,
  },
  input: {
    flex: 1, minWidth: 0, alignSelf: 'stretch', color: colors.textStrong, fontSize: typography.body.size,
    paddingVertical: space.md,
  },
  webInput: { outlineWidth: 0 },
  focused: { borderColor: colors.primary, boxShadow: `0 0 0 1px ${colors.primary}` },
  invalid: { borderColor: colors.red, boxShadow: `0 0 0 1px ${colors.red}` },
  disabled: { backgroundColor: colors.input },
});
