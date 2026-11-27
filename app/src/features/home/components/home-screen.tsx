import { useRouter } from 'expo-router';
import { Image, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Icon, IconTile, Panel, ui } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { ta } from '@/constants/tamil';
import { colors, contentWidth, radius } from '@/constants/theme';
import { GradeSelection } from '@/features/grades/grade-selection';

const hero: number = require('../../../../assets/images/axzell-study-room.webp');
const facts = [
  { title: ta.tamilMedium, icon: 'language-outline' },
  { title: ta.twenty, icon: 'list-outline' },
  { title: ta.free, icon: 'checkmark-circle-outline' },
] as const;
const benefits = [
  { title: ta.benefitItems[0], icon: 'gift-outline', tone: 'sage' },
  { title: ta.benefitItems[1], icon: 'checkmark-circle-outline', tone: 'mint' },
  { title: ta.review, icon: 'book-outline', tone: 'yellow' },
  { title: ta.benefitItems[3], icon: 'play-circle-outline', tone: 'rose' },
] as const;

export function HomeScreen() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const columns = width / fontScale >= 710;
  const photoWidth = columns ? (contentWidth - 32) * 0.44 : Math.min(width, contentWidth) - 32;
  const artHeight = Math.round((photoWidth - 7) / (columns ? 1.12 : 1.67));
  return <ScreenContainer tab>
    <View style={[styles.hero, columns && styles.heroColumns]}>
      <View style={styles.heroCopy}>
        <View style={styles.kicker}>
          <View style={styles.dot} />
          <AppText variant="small" color={colors.primaryDark} style={styles.kickerText}>{ta.heroLabel}</AppText>
        </View>
        <AppText accessibilityRole="header" variant="hero" style={[styles.headline, width < 355 && styles.headlineCompact]}>
          {ta.heroLead}{'\n'}<Text style={styles.headlineAccent}>{ta.heroEnd}</Text>
        </AppText>
        <AppText color={colors.muted}>{ta.homeIntro}</AppText>
        <Button style={styles.heroAction} label={ta.heroAction} icon="arrow-forward" onPress={() => router.navigate('/practice')} />
      </View>
      <View style={[styles.heroArt, columns && styles.heroArtWide]}>
        <View style={styles.photoOutline} />
        <Image source={hero} style={[styles.heroImage, { height: artHeight }]}
          accessible={Platform.OS !== 'web'} accessibilityRole={Platform.OS === 'web' ? undefined : 'image'}
          accessibilityLabel={ta.illustration} resizeMode="cover" />
      </View>
    </View>
    <View style={styles.facts}>
      {facts.map(({ icon, title }, index) => <View key={title} style={[styles.fact, index > 0 && styles.factDivider]}>
        <Icon name={icon} size={19} color={colors.gold} />
        <AppText variant="small" color={colors.white} style={ui.centerText}>{title}</AppText>
      </View>)}
    </View>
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
  hero: { gap: 17, paddingTop: 8 },
  heroColumns: { flexDirection: 'row', alignItems: 'center' },
  heroCopy: { flexShrink: 1, minWidth: 0, gap: 11 },
  kicker: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 7,
    paddingHorizontal: 11, paddingVertical: 4, backgroundColor: colors.sage, borderRadius: radius.pill,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
  kickerText: { flexShrink: 1 },
  headline: { fontSize: 31, lineHeight: 43 },
  headlineAccent: { color: colors.primary },
  headlineCompact: { fontSize: 25, lineHeight: 37 },
  heroAction: { alignSelf: 'flex-start' },
  heroArt: { position: 'relative', paddingEnd: 7, paddingBottom: 7 },
  heroArtWide: { width: '44%', flexShrink: 0 },
  photoOutline: {
    position: 'absolute', top: 7, left: 7, right: 0, bottom: 0,
    borderWidth: 1.5, borderColor: colors.goldLine, borderRadius: 21, borderTopRightRadius: 60,
  },
  heroImage: { width: '100%', borderRadius: 21, borderTopRightRadius: 60, backgroundColor: colors.sage },
  facts: { flexDirection: 'row', paddingVertical: 10, backgroundColor: colors.forest, borderRadius: 17 },
  fact: { flex: 1, minWidth: 0, paddingHorizontal: 4, gap: 3, alignItems: 'center', justifyContent: 'center' },
  factDivider: { borderStartWidth: 1, borderStartColor: '#ffffff40' },
});
