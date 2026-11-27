import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Icon, ui } from '@/components/ui/primitives';
import { colors, radius } from '@/constants/theme';
import { math } from '@math/tamil';

export function MathEntryCard() {
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${math.title} · ${math.schoolAccountRequired}`}
      onPress={() => router.navigate('/math')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.icon}><Icon name="calculator-outline" size={24} color={colors.goldLight} /></View>
      <View style={[ui.grow, styles.copy]}>
        <AppText variant="label" color={colors.textStrong}>{math.title}</AppText>
        <View style={styles.account}>
          <Icon name="key-outline" size={13} color={colors.yellowText} />
          <AppText variant="small" color={colors.yellowText} style={styles.accountLabel}>
            {math.schoolAccountRequired}
          </AppText>
        </View>
      </View>
      <Icon name="chevron-forward" size={18} color={colors.primaryDark} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 76,
    borderRadius: radius.card, borderWidth: 1, borderColor: colors.yellowLine, backgroundColor: colors.yellow,
  },
  icon: {
    width: 46, height: 46, borderRadius: radius.icon, backgroundColor: colors.teal,
    alignItems: 'center', justifyContent: 'center',
  },
  copy: { gap: 4 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  accountLabel: { flexShrink: 1 },
  pressed: { opacity: 0.8 },
});
