import { useRouter } from 'expo-router';
import { Image, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { MotivationalMessage } from '@/components/ui/motivational-message';
import { AppText, Button, IconTile, Panel, ui } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { ta } from '@/constants/tamil';
import { colors, contentWidth, radius } from '@/constants/theme';
import { GradeSelection } from '@/features/grades/grade-selection';

const hero: number = require('../../../../assets/images/study-together.jpg');
const benefits = [
  { title: ta.benefitItems[0], icon: 'gift-outline', tone: 'purple' },
  { title: ta.benefitItems[1], icon: 'checkmark-circle-outline', tone: 'mint' },
  { title: ta.review, icon: 'book-outline', tone: 'yellow' },
  { title: ta.benefitItems[3], icon: 'play-circle-outline', tone: 'rose' },
] as const;

export function HomeScreen() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const columns = width / fontScale >= 710;
  const innerWidth = Math.min(width, contentWidth) - 34;
  const artHeight = Math.round((columns ? innerWidth * 0.44 : innerWidth) / 1.5);
  return <ScreenContainer tab>
    <View style={[styles.hero, columns && styles.heroColumns]}>
      <View style={[styles.heroCopy, columns && ui.grow]}>
        <AppText variant="label" color={colors.primaryDark}>{ta.welcome}</AppText>
        <AppText accessibilityRole="header" variant="hero" style={styles.headline}>
          {ta.heroLead}{'\n'}<AppText variant="hero" color={colors.primaryDark} style={styles.headline}>{ta.heroEnd}</AppText>
        </AppText>
        <AppText color={colors.muted}>{ta.homeIntro}</AppText>
        <Button label={ta.heroAction} icon="play" onPress={() => router.navigate('/practice')} />
      </View>
      <Image source={hero} style={[styles.heroImage, columns && styles.heroImageWide, { height: artHeight }]}
        accessible={Platform.OS !== 'web'} accessibilityRole={Platform.OS === 'web' ? undefined : 'image'}
        accessibilityLabel={ta.illustration} resizeMode="contain" />
    </View>
    <MotivationalMessage />
    <GradeSelection />
    <Panel>
      <AppText accessibilityRole="header" variant="heading">{ta.benefits}</AppText>
      {benefits.map((benefit) => <View key={benefit.title} style={ui.row}>
        <IconTile name={benefit.icon} tone={benefit.tone} compact />
        <AppText variant="label" style={ui.grow}>{benefit.title}</AppText>
      </View>)}
    </Panel>
    <TeacherIntroduction />
  </ScreenContainer>;
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.card + 4, borderWidth: 1, borderColor: '#e5dcf8',
    overflow: 'hidden', backgroundColor: colors.hero,
  },
  heroColumns: { flexDirection: 'row', alignItems: 'center' },
  heroCopy: { gap: 10, padding: 16, paddingBottom: 10 },
  headline: { fontSize: 23, lineHeight: 35 },
  heroImage: { width: '100%' },
  heroImageWide: { width: '44%' },
});
