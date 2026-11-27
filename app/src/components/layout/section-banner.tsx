import { StyleSheet, View } from 'react-native';
import { AppText, Icon, ui, type IconName } from '@/components/ui/primitives';
import { colors, radius } from '@/constants/theme';

export function SectionBanner({ title, intro, icon }: { title: string; intro: string; icon: IconName }) {
  return <View style={styles.banner}>
    <View style={styles.emblem}><Icon name={icon} color={colors.gold} size={26} /></View>
    <View style={[ui.grow, ui.stackSmall]}>
      <AppText accessibilityRole="header" variant="title" color={colors.white}>{title}</AppText>
      <AppText color={colors.onForest}>{intro}</AppText>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 18,
    backgroundColor: colors.forest, borderRadius: radius.card, borderBottomWidth: 3, borderBottomColor: colors.goldLine,
  },
  emblem: {
    width: 49, height: 57, alignItems: 'center', justifyContent: 'center',
    borderTopLeftRadius: 30, borderTopRightRadius: 30, borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
    borderWidth: 1, borderColor: '#d4b77588', backgroundColor: '#ffffff13',
  },
});
