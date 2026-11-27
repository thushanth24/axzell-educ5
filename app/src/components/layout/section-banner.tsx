import { StyleSheet, View } from 'react-native';
import { AppText, Icon, ui, type IconName } from '@/components/ui/primitives';
import { colors, radius } from '@/constants/theme';
import { BrandSurface } from './brand-surface';

export function SectionBanner({ title, intro, icon, tone }: {
  title: string; intro: string; icon: IconName; tone?: 'forest' | 'teal';
}) {
  return <BrandSurface style={styles.banner} tone={tone}>
    <View style={styles.emblem}><Icon name={icon} color={colors.goldLight} size={24} /></View>
    <View style={[ui.grow, ui.stackSmall]}>
      <AppText accessibilityRole="header" variant="hero" color={colors.white}>{title}</AppText>
      <AppText color={colors.onForest}>{intro}</AppText>
    </View>
  </BrandSurface>;
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 14,
  },
  emblem: {
    width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: radius.icon,
    borderWidth: 1, borderColor: '#d4b77588', backgroundColor: '#ffffff13',
  },
});
